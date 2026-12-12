import type { Prisma, OrderStatus, PaymentStatus } from "@prisma/client";
import { round2 } from "./utils";

type Dec = Prisma.Decimal | number | string | null | undefined;
export const num = (d: Dec) => (d == null ? 0 : Number(d));

export type FinanceInput = {
  items: { quantity: number; unitPrice: Dec; minUnitAmount: Dec }[];
  payments: { amount: Dec; status: PaymentStatus }[];
};

export function finance(o: FinanceInput) {
  const total = round2(o.items.reduce((s, i) => s + i.quantity * num(i.unitPrice), 0));
  const minRequired = round2(o.items.reduce((s, i) => s + i.quantity * num(i.minUnitAmount), 0));
  const sum = (st: PaymentStatus) => round2(o.payments.filter((p) => p.status === st).reduce((s, p) => s + num(p.amount), 0));
  const confirmed = sum("CONFIRMED");
  const pending = sum("PENDING");
  const remaining = round2(Math.max(0, total - confirmed));
  const paymentStatus: "UNPAID" | "PARTIALLY_PAID" | "PAID" =
    confirmed <= 0 ? "UNPAID" : confirmed >= total ? "PAID" : "PARTIALLY_PAID";
  // La commande est validable dès que les paiements CONFIRMÉS atteignent le seuil minimum.
  const thresholdReached = confirmed > 0 && confirmed >= minRequired;
  const packs = o.items.reduce((s, i) => s + i.quantity, 0);
  return { total, minRequired, confirmed, pending, remaining, paymentStatus, thresholdReached, packs };
}

export function statusFromFinance(current: OrderStatus, f: ReturnType<typeof finance>): OrderStatus {
  if (current === "CANCELLED") return "CANCELLED";
  return f.thresholdReached ? "VALIDATED" : "PENDING_PAYMENT";
}
