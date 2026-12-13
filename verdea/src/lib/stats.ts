import type { Prisma } from "@prisma/client";
import { db } from "./db";
import { finance, num } from "./finance";
import { round2 } from "./utils";

export type CityStat = {
  cityId: string; cityName: string; orders: number; packs: number; validated: number; pendingPayment: number;
  paymentsToValidate: number; received: number; remaining: number;
};

/** Statistiques du tableau de bord (national si cityId absent, sinon ville). */
export async function getStats(cityId?: string) {
  const orderWhere: Prisma.OrderWhereInput = cityId ? { cityId } : {};
  const [orders, payments, cities] = await Promise.all([
    db.order.findMany({
      where: orderWhere,
      select: { cityId: true, status: true, phone: true, items: { select: { quantity: true, unitPrice: true, minUnitAmount: true } }, payments: { select: { amount: true, status: true } } },
    }),
    db.payment.findMany({ where: { order: orderWhere }, select: { amount: true, status: true, order: { select: { cityId: true } } } }),
    db.city.findMany({ where: cityId ? { id: cityId } : {}, orderBy: { name: "asc" } }),
  ]);

  const live = orders.filter((o) => o.status !== "CANCELLED");
  const fin = (o: (typeof orders)[number]) => finance(o);

  const totals = {
    orders: orders.length,
    customers: new Set(live.map((o) => `${o.cityId}:${o.phone}`)).size,
    packs: live.reduce((s, o) => s + fin(o).packs, 0),
    pendingPayment: orders.filter((o) => o.status === "PENDING_PAYMENT").length,
    validated: orders.filter((o) => o.status === "VALIDATED").length,
    cancelled: orders.filter((o) => o.status === "CANCELLED").length,
    paymentsPending: payments.filter((p) => p.status === "PENDING").length,
    paymentsConfirmed: payments.filter((p) => p.status === "CONFIRMED").length,
    paymentsRejected: payments.filter((p) => p.status === "REJECTED").length,
    received: round2(payments.filter((p) => p.status === "CONFIRMED").reduce((s, p) => s + num(p.amount), 0)),
    remaining: round2(live.reduce((s, o) => s + fin(o).remaining, 0)),
  };

  const byCity: CityStat[] = cities.map((c) => {
    const os = orders.filter((o) => o.cityId === c.id);
    const lv = os.filter((o) => o.status !== "CANCELLED");
    const ps = payments.filter((p) => p.order.cityId === c.id);
    return {
      cityId: c.id,
      cityName: c.name,
      orders: os.length,
      packs: lv.reduce((s, o) => s + fin(o).packs, 0),
      validated: os.filter((o) => o.status === "VALIDATED").length,
      pendingPayment: os.filter((o) => o.status === "PENDING_PAYMENT").length,
      paymentsToValidate: ps.filter((p) => p.status === "PENDING").length,
      received: round2(ps.filter((p) => p.status === "CONFIRMED").reduce((s, p) => s + num(p.amount), 0)),
      remaining: round2(lv.reduce((s, o) => s + fin(o).remaining, 0)),
    };
  });
  return { totals, byCity };
}
