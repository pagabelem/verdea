"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { db } from "@/lib/db";
import { requireUserAction, assertCityAccess, isNational } from "@/lib/auth";
import { fail, AppError, type ActionState } from "@/lib/errors";
import { orderSchema, type OrderInput } from "@/lib/validators";
import { createOrderCore, updateOrderCore, cancelOrderCore, DuplicateError } from "@/lib/orders";
import { getSettings, ordersAreOpen } from "@/lib/settings";
import { rateLimit } from "@/lib/ratelimit";
import { notifyOrderCreated } from "@/lib/notify";

type OrderResult = { error?: string; duplicate?: boolean; redirectTo?: string };

function toResult(e: unknown): OrderResult {
  if (e instanceof DuplicateError) return { error: e.message, duplicate: true };
  return fail(e);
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
    const q = new URLSearchParams({ n: order.orderNumber, c: order.city.name });
    return { redirectTo: `/confirmation?${q}` };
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
    revalidatePath("/president", "layout");
    return { redirectTo: `/president/commandes/${order.id}` };
  } catch (e) {
    return toResult(e);
  }
}

export async function updateOrder(orderId: string, input: OrderInput): Promise<OrderResult> {
  try {
    const u = await requireUserAction();
    const data = orderSchema.parse(input);
    await updateOrderCore({ orderId, data, actorId: u.id, actorCityId: u.role === "CITY_PRESIDENT" ? u.cityId : null });
    revalidatePath("/", "layout");
    const base = isNational(u.role) ? (u.role === "SUPER_ADMIN" ? "/super-admin" : "/admin") : "/president";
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
    revalidatePath("/", "layout");
    return { ok: "Commande annulée." };
  } catch (e) {
    return fail(e);
  }
}
