import type { Prisma } from "@prisma/client";
import { db } from "./db";
import { finance, num } from "./finance";
import { getSettings, depositOf } from "./settings";
import { round2 } from "./utils";

export type CityStat = {
  cityId: string; cityName: string; orders: number; packs: number; pendingPayment: number; awaitingNational: number;
  validated: number; delivered: number; received: number; remaining: number;
};

const DEAD = ["CANCELLED", "REJECTED"];

/** Statistiques du tableau de bord (national si cityId absent, sinon ville). */
export async function getStats(cityId?: string) {
  const orderWhere: Prisma.OrderWhereInput = cityId ? { cityId } : {};
  const [orders, payments, cities, settings] = await Promise.all([
    db.order.findMany({
      where: orderWhere,
      select: { cityId: true, status: true, phone: true, items: { select: { quantity: true, unitPrice: true } }, payments: { select: { amount: true, status: true } } },
    }),
    db.payment.findMany({ where: { order: orderWhere, status: "CONFIRMED" }, select: { amount: true, order: { select: { cityId: true } } } }),
    db.city.findMany({ where: cityId ? { id: cityId } : {}, orderBy: { name: "asc" } }),
    getSettings(),
  ]);
  const deposit = depositOf(settings);
  const live = orders.filter((o) => !DEAD.includes(o.status));
  const fin = (o: (typeof orders)[number]) => finance(o, deposit);
  const count = (list: typeof orders, ...st: string[]) => list.filter((o) => st.includes(o.status)).length;

  const totals = {
    orders: orders.length,
    customers: new Set(live.map((o) => `${o.cityId}:${o.phone}`)).size,
    packs: live.reduce((s, o) => s + fin(o).packs, 0),
    pendingPayment: count(orders, "PENDING_PAYMENT"),
    awaitingNational: count(orders, "PRESIDENT_VALIDATED"),
    validated: count(orders, "VALIDATED"),
    delivered: count(orders, "DELIVERED"),
    rejected: count(orders, "REJECTED"),
    cancelled: count(orders, "CANCELLED"),
    received: round2(payments.reduce((s, p) => s + num(p.amount), 0)),
    remaining: round2(live.reduce((s, o) => s + fin(o).remaining, 0)),
  };

  const byCity: CityStat[] = cities.map((c) => {
    const os = orders.filter((o) => o.cityId === c.id);
    const lv = os.filter((o) => !DEAD.includes(o.status));
    return {
      cityId: c.id, cityName: c.name, orders: os.length,
      packs: lv.reduce((s, o) => s + fin(o).packs, 0),
      pendingPayment: count(os, "PENDING_PAYMENT"), awaitingNational: count(os, "PRESIDENT_VALIDATED"),
      validated: count(os, "VALIDATED"), delivered: count(os, "DELIVERED"),
      received: round2(payments.filter((p) => p.order.cityId === c.id).reduce((s, p) => s + num(p.amount), 0)),
      remaining: round2(lv.reduce((s, o) => s + fin(o).remaining, 0)),
    };
  });
  return { totals, byCity };
}
