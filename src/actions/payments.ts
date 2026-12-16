"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";
import { NATIONAL, requireUserAction, assertCityAccess } from "@/lib/auth";
import { fail, AppError, type ActionState } from "@/lib/errors";
import { paymentSchema } from "@/lib/validators";
import { finance } from "@/lib/finance";
import { getSettings, depositOf } from "@/lib/settings";
import { mad } from "@/lib/messages";
import { round2 } from "@/lib/utils";

/**
 * Le président (ou le national) enregistre l'argent REÇU du jeune : le paiement est encaissé immédiatement.
 * La validation de la commande se fait ensuite (président puis national).
 */
export async function recordPayment(_: ActionState, fd: FormData): Promise<ActionState> {
  try {
    const u = await requireUserAction();
    const raw = String(fd.get("amount") ?? "").replace(",", ".");
    const data = paymentSchema.parse({
      orderId: fd.get("orderId"),
      amount: raw === "" ? NaN : Number(raw),
      methodId: fd.get("methodId"),
      paidAt: fd.get("paidAt"),
      reference: String(fd.get("reference") ?? "") || undefined,
      proofUrl: String(fd.get("proofUrl") ?? ""),
    });
    const order = await db.order.findUnique({ where: { id: data.orderId }, include: { items: true, payments: true } });
    if (!order) throw new AppError("Commande introuvable.");
    assertCityAccess(u, order.cityId);
    if (!["PENDING_PAYMENT", "PRESIDENT_VALIDATED", "VALIDATED"].includes(order.status)) throw new AppError("Impossible d'enregistrer un paiement sur cette commande.");
    const method = await db.paymentMethod.findUnique({ where: { id: data.methodId } });
    if (!method?.active) throw new AppError("Mode de paiement indisponible.");
    const paidAt = new Date(`${data.paidAt}T12:00:00Z`);
    if (isNaN(paidAt.getTime()) || paidAt.getTime() > Date.now() + 86_400_000) throw new AppError("Date de paiement invalide.");

    const f = finance(order, depositOf(await getSettings()));
    if (round2(f.confirmed + data.amount) > f.total) throw new AppError(`Ce montant dépasse le total de la commande (reste à payer : ${mad(f.remaining)}).`);

    await db.$transaction(async (tx) => {
      const created = await tx.payment.create({
        data: { orderId: order.id, amount: round2(data.amount), methodId: method.id, paidAt, reference: data.reference ?? null, proofUrl: data.proofUrl || null, recordedById: u.id, status: "CONFIRMED", validatedById: u.id, validatedAt: new Date() },
      });
      await audit({ userId: u.id, action: "PAYMENT_RECORDED", entity: "Payment", entityId: created.id, orderId: order.id, newValue: { amount: data.amount, method: method.name, reference: data.reference ?? null } }, tx);
    });
    revalidatePath("/", "layout");
    return { ok: "Paiement enregistré. Vous pouvez maintenant valider la commande." };
  } catch (e) {
    return fail(e);
  }
}

/** Correction : le responsable national peut annuler un paiement saisi par erreur (motif obligatoire). */
export async function cancelPayment(_: ActionState, fd: FormData): Promise<ActionState> {
  try {
    const u = await requireUserAction(NATIONAL);
    const id = String(fd.get("paymentId") ?? "");
    const comment = String(fd.get("comment") ?? "").trim();
    if (comment.length < 3) throw new AppError("Un motif est obligatoire pour annuler un paiement.");
    await db.$transaction(async (tx) => {
      const p = await tx.payment.findUnique({ where: { id }, include: { order: { include: { items: true, payments: true } } } });
      if (!p || p.status === "REJECTED") throw new AppError("Paiement introuvable ou déjà annulé.");
      if (!["PENDING_PAYMENT", "PRESIDENT_VALIDATED"].includes(p.order.status)) throw new AppError("La commande est déjà validée : rejetez d'abord la commande si nécessaire.");
      await tx.payment.update({ where: { id }, data: { status: "REJECTED", validatedById: u.id, validatedAt: new Date(), comment } });
      await audit({ userId: u.id, action: "PAYMENT_CANCELLED", entity: "Payment", entityId: id, orderId: p.orderId, oldValue: { status: p.status, amount: Number(p.amount) }, newValue: { status: "REJECTED" }, reason: comment }, tx);
      if (p.order.status === "PRESIDENT_VALIDATED") {
        const after = finance({ items: p.order.items, payments: p.order.payments.map((x) => (x.id === id ? { ...x, status: "REJECTED" as const } : x)) }, depositOf(await getSettings()));
        if (!after.thresholdReached) await tx.order.update({ where: { id: p.orderId }, data: { status: "PENDING_PAYMENT", presidentValidatedAt: null } });
      }
    });
    revalidatePath("/", "layout");
    return { ok: "Paiement annulé." };
  } catch (e) {
    return fail(e);
  }
}
