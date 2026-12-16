"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { db } from "@/lib/db";
import { NATIONAL, requireUserAction, assertCityAccess } from "@/lib/auth";
import { fail, AppError, type ActionState } from "@/lib/errors";
import { orderSchema, type OrderInput } from "@/lib/validators";
import { createOrderCore, updateOrderCore, cancelOrderCore, presidentValidateCore, nationalValidateCore, nationalRejectCore, deliverCore, DuplicateError } from "@/lib/orders";
import { getSettings, ordersAreOpen, depositOf } from "@/lib/settings";
import { rateLimit } from "@/lib/ratelimit";
import { finance } from "@/lib/finance";
import { notifyOrderCreated, notifyPresidentValidated, notifyOrderValidated, notifyOrderRejected, notifyOrderDelivered } from "@/lib/notify";

export type OrderSuccess = {
  orderNumber: string; cityName: string; customerName: string; total: number; toPay: number; deposit: number;
  presidents: { name: string; phone: string | null }[];
};
type OrderResult = { error?: string; duplicate?: boolean; redirectTo?: string; success?: OrderSuccess };

const toResult = (e: unknown): OrderResult => (e instanceof DuplicateError ? { error: e.message, duplicate: true } : fail(e));
const refresh = () => revalidatePath("/", "layout");

async function successInfo(orderId: string): Promise<OrderSuccess> {
  const [o, s] = await Promise.all([db.order.findUniqueOrThrow({ where: { id: orderId }, include: { city: true, items: true, payments: true } }), getSettings()]);
  const presidents = await db.user.findMany({ where: { role: "CITY_PRESIDENT", cityId: o.cityId, active: true }, select: { name: true, phone: true } });
  const deposit = depositOf(s);
  const f = finance(o, deposit);
  return { orderNumber: o.orderNumber, cityName: o.city.name, customerName: o.customerName, total: f.total, toPay: f.toPay, deposit, presidents };
}

/** Commande publique (jeunes) — formulaire /commander */
export async function submitPublicOrder(input: OrderInput): Promise<OrderResult> {
  try {
    const data = orderSchema.parse(input);
    if (data.website) return { redirectTo: "/confirmation" }; // robot : on fait semblant
    if (!data.cityId) throw new AppError("Choisissez votre ville.");
    const state = ordersAreOpen(await getSettings());
    if (!state.open) throw new AppError(state.reason);

    const h = await headers();
    const ip = (h.get("x-forwarded-for") ?? "unknown").split(",")[0].trim();
    if (!(await rateLimit(`order:${ip}`, 10, 3600))) throw new AppError("Trop de commandes envoyées depuis cet appareil. Réessayez plus tard.");

    const order = await createOrderCore({ data, cityId: data.cityId, origin: "PUBLIC" });
    after(() => notifyOrderCreated(order.id));
    return { success: await successInfo(order.id) };
  } catch (e) {
    return toResult(e);
  }
}

/** Commande saisie par un président — la ville vient TOUJOURS du compte. */
export async function createPresidentOrder(input: OrderInput): Promise<OrderResult> {
  try {
    const u = await requireUserAction(["CITY_PRESIDENT"]);
    const data = orderSchema.parse(input);
    const state = ordersAreOpen(await getSettings());
    if (!state.open) throw new AppError(state.reason);
    const order = await createOrderCore({ data, cityId: u.cityId!, origin: "PRESIDENT", createdById: u.id });
    after(() => notifyOrderCreated(order.id));
    refresh();
    return { redirectTo: `/president/commandes/${order.id}` };
  } catch (e) {
    return toResult(e);
  }
}

export async function updateOrder(orderId: string, input: OrderInput): Promise<OrderResult> {
  try {
    const u = await requireUserAction();
    const data = orderSchema.parse(input);
    await updateOrderCore({ orderId, data, actor: { id: u.id, role: u.role, cityId: u.cityId } });
    refresh();
    const base = u.role === "SUPER_ADMIN" ? "/super-admin" : u.role === "NATIONAL_MANAGER" ? "/admin" : "/president";
    return { redirectTo: `${base}/commandes/${orderId}` };
  } catch (e) {
    return toResult(e);
  }
}

export async function cancelOrder(_: ActionState, fd: FormData): Promise<ActionState> {
  try {
    const u = await requireUserAction();
    const orderId = String(fd.get("orderId") ?? "");
    const order = await db.order.findUnique({ where: { id: orderId }, select: { cityId: true } });
    if (!order) throw new AppError("Commande introuvable.");
    assertCityAccess(u, order.cityId);
    await cancelOrderCore({ orderId, reason: String(fd.get("reason") ?? ""), actor: { id: u.id, role: u.role, cityId: u.cityId } });
    refresh();
    return { ok: "Commande annulée." };
  } catch (e) {
    return fail(e);
  }
}

/** Étape 1 : le président, après encaissement, valide la commande de son jeune. */
export async function presidentValidateOrder(_: ActionState, fd: FormData): Promise<ActionState> {
  try {
    const u = await requireUserAction(["CITY_PRESIDENT"]);
    const orderId = String(fd.get("orderId") ?? "");
    await presidentValidateCore(orderId, { id: u.id, role: u.role, cityId: u.cityId });
    after(() => notifyPresidentValidated(orderId));
    refresh();
    return { ok: "Commande validée. Le responsable national a été prévenu pour la validation définitive." };
  } catch (e) {
    return fail(e);
  }
}

/** Étape 2 : validation définitive par le responsable national → le jeune est prévenu. */
export async function nationalValidateOrder(_: ActionState, fd: FormData): Promise<ActionState> {
  try {
    const u = await requireUserAction(NATIONAL);
    const orderId = String(fd.get("orderId") ?? "");
    await nationalValidateCore(orderId, { id: u.id, role: u.role, cityId: null });
    after(() => notifyOrderValidated(orderId));
    refresh();
    return { ok: "Commande validée définitivement. Le jeune et son président sont notifiés." };
  } catch (e) {
    return fail(e);
  }
}

export async function nationalRejectOrder(_: ActionState, fd: FormData): Promise<ActionState> {
  try {
    const u = await requireUserAction(NATIONAL);
    const orderId = String(fd.get("orderId") ?? "");
    const preset = String(fd.get("preset") ?? "").trim();
    const detail = String(fd.get("reason") ?? "").trim();
    const reason = [preset && preset !== "Autre" ? preset : "", detail].filter(Boolean).join(" – ");
    await nationalRejectCore(orderId, reason, { id: u.id, role: u.role, cityId: null });
    after(() => notifyOrderRejected(orderId));
    refresh();
    return { ok: "Commande rejetée. Le jeune et son président reçoivent le motif." };
  } catch (e) {
    return fail(e);
  }
}

export async function markDelivered(_: ActionState, fd: FormData): Promise<ActionState> {
  try {
    const u = await requireUserAction(NATIONAL);
    const orderId = String(fd.get("orderId") ?? "");
    await deliverCore(orderId, { id: u.id, role: u.role, cityId: null });
    after(() => notifyOrderDelivered(orderId));
    refresh();
    return { ok: "Commande marquée comme livrée. Le jeune est notifié." };
  } catch (e) {
    return fail(e);
  }
}

/** Livraison groupée : toutes les commandes validées d'une ville. */
export async function markCityDelivered(_: ActionState, fd: FormData): Promise<ActionState> {
  try {
    const u = await requireUserAction(NATIONAL);
    const cityId = String(fd.get("cityId") ?? "");
    if (!cityId) throw new AppError("Choisissez une ville.");
    const orders = await db.order.findMany({ where: { cityId, status: "VALIDATED" }, select: { id: true } });
    if (!orders.length) throw new AppError("Aucune commande validée en attente de livraison pour cette ville.");
    for (const o of orders) await deliverCore(o.id, { id: u.id, role: u.role, cityId: null });
    after(async () => { for (const o of orders) await notifyOrderDelivered(o.id); });
    refresh();
    return { ok: `${orders.length} commande(s) marquée(s) livrée(s). Les jeunes sont notifiés.` };
  } catch (e) {
    return fail(e);
  }
}
