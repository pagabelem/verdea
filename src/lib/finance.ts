import type { Prisma, PaymentStatus } from "@prisma/client";
import { round2 } from "./utils";

type Dec = Prisma.Decimal | number | string | null | undefined;
export const num = (d: Dec) => (d == null ? 0 : Number(d));

export type FinanceInput = {
  items: { quantity: number; unitPrice: Dec }[];
  payments: { amount: Dec; status: PaymentStatus }[];
};

/**
 * Règle de confirmation : le jeune règle auprès de son président `min(total, montant de confirmation)`
 * (100 MAD par défaut). Le seuil est donc atteint quand les paiements encaissés couvrent ce montant.
 */
export function finance(o: FinanceInput, deposit: number) {
  const total = round2(o.items.reduce((s, i) => s + i.quantity * num(i.unitPrice), 0));
  const toPay = round2(Math.min(total, deposit));
  const confirmed = round2(o.payments.filter((p) => p.status === "CONFIRMED").reduce((s, p) => s + num(p.amount), 0));
  const remaining = round2(Math.max(0, total - confirmed));
  const paymentStatus: "UNPAID" | "PARTIALLY_PAID" | "PAID" = confirmed <= 0 ? "UNPAID" : confirmed >= total ? "PAID" : "PARTIALLY_PAID";
  const thresholdReached = total > 0 && confirmed > 0 && confirmed >= toPay;
  const packs = o.items.reduce((s, i) => s + i.quantity, 0);
  return { total, toPay, minRequired: toPay, confirmed, pending: 0, remaining, paymentStatus, thresholdReached, packs };
}
