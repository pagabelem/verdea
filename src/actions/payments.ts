"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";
import { NATIONAL, requireUserAction, assertCityAccess } from "@/lib/auth";
import { fail, AppError, type ActionState } from "@/lib/errors";
import { paymentSchema } from "@/lib/validators";
import { syncOrderStatus } from "@/lib/orders";
import { finance } from "@/lib/finance";
import { notifyPaymentRecorded, notifyPaymentDecision } from "@/lib/notify";
import { round2 } from "@/lib/utils";

/** Enregistrement d'un paiement : toujours créé en PENDING (validation nationale requise). */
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
    const order = await db.order.findUnique({ where: { id: data.orderId } });
    if (!order) throw new AppError("Commande introuvable.");
    assertCityAccess(u, order.cityId);
    if (order.status === "CANCELLED") throw new AppError("Impossible d'enregistrer un paiement sur une commande annulée.");
    const method = await db.paymentMethod.findUnique({ where: { id: data.methodId } });
    if (!method?.active) throw new AppError("Mode de paiement indisponible.");
    const paidAt = new Date(`${data.paidAt}T12:00:00Z`);
    if (isNaN(paidAt.getTime()) || paidAt.getTime() > Date.now() + 86_400_000) throw new AppError("Date de paiement invalide.");

    const p = await db.$transaction(async (tx) => {
      const created = await tx.payment.create({
        data: { orderId: order.id, amount: round2(data.amount), methodId: method.id, paidAt, reference: data.reference ?? null, proofUrl: data.proofUrl || null, recordedById: u.id },
      });
      await audit({ userId: u.id, action: "PAYMENT_RECORDED", entity: "Payment", entityId: created.id, orderId: order.id, newValue: { amount: data.amount, method: method.name, reference: data.reference ?? null } }, tx);
      return created;
    });
    after(() => notifyPaymentRecorded(p.id));
    revalidatePath("/", "layout");
    return { ok: "Paiement enregistré. Il est en attente de validation nationale." };
  } catch (e) {
    return fail(e);
  }
}

async function decide(fd: FormData, decision: "CONFIRMED" | "REJECTED"): Promise<ActionState> {
  try {
    // Seuls le responsable national et le super admin peuvent valider/rejeter (jamais un président).
    const u = await requireUserAction(NATIONAL);
    const id = String(fd.get("paymentId") ?? "");
    const comment = String(fd.get("comment") ?? "").trim();
    if (decision === "REJECTED" && comment.length < 3) throw new AppError("Un commentaire est obligatoire pour rejeter un paiement.");

    await db.$transaction(async (tx) => {
      const p = await tx.payment.findUnique({ where: { id }, include: { order: { include: { items: true, payments: true } } } });
      if (!p) throw new AppError("Paiement introuvable.");
      if (p.status !== "PENDING") throw new AppError("Ce paiement a déjà été traité.");
      if (decision === "CONFIRMED") {
        const f = finance(p.order);
        if (round2(f.confirmed + Number(p.amount)) > f.total) {
          throw new AppError(`Ce paiement dépasse le montant dû (reste ${f.remaining} MAD). Rejetez-le ou demandez une correction.`);
        }
      }
      await tx.payment.update({ where: { id }, data: { status: decision, validatedById: u.id, validatedAt: new Date(), comment: comment || null } });
      await audit({ userId: u.id, action: decision === "CONFIRMED" ? "PAYMENT_CONFIRMED" : "PAYMENT_REJECTED", entity: "Payment", entityId: id, orderId: p.orderId, oldValue: { status: "PENDING" }, newValue: { status: decision, amount: Number(p.amount) }, reason: comment || null }, tx);
      await syncOrderStatus(tx, p.orderId, u.id);
    });
    after(() => notifyPaymentDecision(id));
    revalidatePath("/", "layout");
    return { ok: decision === "CONFIRMED" ? "Paiement confirmé." : "Paiement rejeté." };
  } catch (e) {
    return fail(e);
  }
}

export async function confirmPayment(_: ActionState, fd: FormData) {
  return decide(fd, "CONFIRMED");
}
export async function rejectPayment(_: ActionState, fd: FormData) {
  return decide(fd, "REJECTED");
}
