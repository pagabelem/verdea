import type { OrderOrigin, Prisma } from "@prisma/client";
import { db } from "./db";
import { audit } from "./audit";
import { AppError } from "./errors";
import { finance, statusFromFinance, num } from "./finance";
import { normalizePhone } from "./utils";
import type { OrderInput } from "./validators";

type Tx = Prisma.TransactionClient;

/** Recalcule le statut opérationnel d'une commande à partir des paiements CONFIRMÉS. */
export async function syncOrderStatus(tx: Tx, orderId: string, actorId?: string | null) {
  const o = await tx.order.findUnique({ where: { id: orderId }, include: { items: true, payments: true } });
  if (!o || o.status === "CANCELLED") return o?.status ?? null;
  const next = statusFromFinance(o.status, finance(o));
  if (next !== o.status) {
    await tx.order.update({ where: { id: orderId }, data: { status: next } });
    await audit(
      { userId: actorId, action: "ORDER_STATUS_CHANGED", entity: "Order", entityId: orderId, orderId, oldValue: { status: o.status }, newValue: { status: next } },
      tx,
    );
  }
  return next;
}

const signature = (items: { packTypeId: string; colorId: string; sizeId: string; quantity: number }[]) =>
  items.map((i) => `${i.packTypeId}:${i.colorId}:${i.sizeId}:${i.quantity}`).sort().join("|");

/** Détection de doublons accidentels (sans bloquer les commandes légitimes du même numéro). */
async function findDuplicate(cityId: string, phone: string, items: OrderInput["items"]) {
  const since = new Date(Date.now() - 72 * 3600 * 1000);
  const recent = await db.order.findMany({
    where: { cityId, phone, status: { not: "CANCELLED" }, createdAt: { gte: since } },
    include: { items: true },
    orderBy: { createdAt: "desc" },
    take: 10,
  });
  const sig = signature(items);
  const tenMin = Date.now() - 10 * 60 * 1000;
  return recent.find((o) => signature(o.items) === sig || o.createdAt.getTime() >= tenMin) ?? null;
}

async function resolveCatalog(items: OrderInput["items"]) {
  const [packs, colors, sizes] = await Promise.all([
    db.packType.findMany({ where: { id: { in: items.map((i) => i.packTypeId) } } }),
    db.color.findMany({ where: { id: { in: items.map((i) => i.colorId) } } }),
    db.size.findMany({ where: { id: { in: items.map((i) => i.sizeId) } } }),
  ]);
  return { packs: new Map(packs.map((p) => [p.id, p])), colors: new Map(colors.map((c) => [c.id, c])), sizes: new Map(sizes.map((s) => [s.id, s])) };
}

export class DuplicateError extends AppError {
  constructor(public orderNumber: string) {
    super(`Une commande similaire (${orderNumber}) existe déjà pour ce numéro de téléphone. Si vous souhaitez quand même continuer, confirmez.`);
  }
}

export async function createOrderCore(args: {
  data: OrderInput;
  cityId: string;
  origin: OrderOrigin;
  createdById?: string | null;
}) {
  const { data, cityId, origin, createdById } = args;
  const city = await db.city.findUnique({ where: { id: cityId } });
  if (!city || !city.active) throw new AppError("Ville invalide ou désactivée.");

  const cat = await resolveCatalog(data.items);
  for (const i of data.items) {
    const p = cat.packs.get(i.packTypeId), c = cat.colors.get(i.colorId), s = cat.sizes.get(i.sizeId);
    if (!p?.active || !c?.active || !s?.active) throw new AppError("Un des articles choisis n'est plus disponible.");
  }

  const phone = normalizePhone(data.phone);
  if (!data.confirmDuplicate) {
    const dup = await findDuplicate(cityId, phone, data.items);
    if (dup) throw new DuplicateError(dup.orderNumber);
  }

  return db.$transaction(async (tx) => {
    const order = await tx.order.create({
      data: {
        orderNumber: `TMP-${crypto.randomUUID()}`,
        customerName: data.customerName.trim(),
        phone,
        email: data.email ? data.email.trim().toLowerCase() : null,
        cityId,
        origin,
        createdById: createdById ?? null,
        items: {
          create: data.items.map((i) => ({
            packTypeId: i.packTypeId,
            colorId: i.colorId,
            sizeId: i.sizeId,
            quantity: i.quantity,
            unitPrice: cat.packs.get(i.packTypeId)!.price,
            minUnitAmount: cat.packs.get(i.packTypeId)!.minAmount,
          })),
        },
      },
    });
    const orderNumber = `VRD-${String(order.seq).padStart(5, "0")}`;
    const full = await tx.order.update({ where: { id: order.id }, data: { orderNumber }, include: { city: true, items: true } });
    await audit(
      { userId: createdById, action: "ORDER_CREATED", entity: "Order", entityId: order.id, orderId: order.id, newValue: { orderNumber, origin, customerName: full.customerName, items: data.items } },
      tx,
    );
    return full;
  });
}

export async function updateOrderCore(args: { orderId: string; data: OrderInput; actorId: string; actorCityId?: string | null }) {
  const { orderId, data, actorId, actorCityId } = args;
  const order = await db.order.findUnique({ where: { id: orderId }, include: { items: true } });
  if (!order || (actorCityId && order.cityId !== actorCityId)) throw new AppError("Commande introuvable.");
  if (order.status === "CANCELLED") throw new AppError("Une commande annulée ne peut plus être modifiée.");

  const cat = await resolveCatalog(data.items);
  const oldPrice = new Map(order.items.map((i) => [i.packTypeId, i]));
  for (const i of data.items) {
    const kept = order.items.some((o) => o.packTypeId === i.packTypeId && o.colorId === i.colorId && o.sizeId === i.sizeId);
    const p = cat.packs.get(i.packTypeId), c = cat.colors.get(i.colorId), s = cat.sizes.get(i.sizeId);
    if (!p || !c || !s) throw new AppError("Article invalide.");
    if (!kept && (!p.active || !c.active || !s.active)) throw new AppError("Un des articles choisis n'est plus disponible.");
  }
  const phone = normalizePhone(data.phone);
  const brief = (its: { packTypeId: string; colorId: string; sizeId: string; quantity: number }[]) =>
    its.map((i) => ({ pack: i.packTypeId, color: i.colorId, size: i.sizeId, qty: i.quantity }));

  await db.$transaction(async (tx) => {
    await tx.orderItem.deleteMany({ where: { orderId } });
    await tx.order.update({
      where: { id: orderId },
      data: {
        customerName: data.customerName.trim(),
        phone,
        email: data.email ? data.email.trim().toLowerCase() : null,
        items: {
          create: data.items.map((i) => {
            const prev = oldPrice.get(i.packTypeId); // on conserve le prix historique d'un type déjà commandé
            return {
              packTypeId: i.packTypeId,
              colorId: i.colorId,
              sizeId: i.sizeId,
              quantity: i.quantity,
              unitPrice: prev ? prev.unitPrice : cat.packs.get(i.packTypeId)!.price,
              minUnitAmount: prev ? prev.minUnitAmount : cat.packs.get(i.packTypeId)!.minAmount,
            };
          }),
        },
      },
    });
    await audit(
      {
        userId: actorId,
        action: "ORDER_UPDATED",
        entity: "Order",
        entityId: orderId,
        orderId,
        reason: data.reason || null,
        oldValue: { customerName: order.customerName, phone: order.phone, email: order.email, items: brief(order.items) },
        newValue: { customerName: data.customerName, phone, email: data.email || null, items: brief(data.items) },
      },
      tx,
    );
    await syncOrderStatus(tx, orderId, actorId);
  });
}

export async function cancelOrderCore(args: { orderId: string; reason: string; actor: { id: string; role: string; cityId: string | null } }) {
  const { orderId, reason, actor } = args;
  if (reason.trim().length < 3) throw new AppError("Le motif d'annulation est obligatoire.");
  const order = await db.order.findUnique({ where: { id: orderId }, include: { payments: true } });
  if (!order || (actor.role === "CITY_PRESIDENT" && order.cityId !== actor.cityId)) throw new AppError("Commande introuvable.");
  if (order.status === "CANCELLED") throw new AppError("Cette commande est déjà annulée.");
  // Règle : un président ne peut pas annuler une commande qui a déjà des paiements confirmés.
  if (actor.role === "CITY_PRESIDENT" && order.payments.some((p) => p.status === "CONFIRMED")) {
    throw new AppError("Cette commande a des paiements confirmés : seule la direction nationale peut l'annuler.");
  }
  await db.$transaction(async (tx) => {
    await tx.order.update({ where: { id: orderId }, data: { status: "CANCELLED", cancelReason: reason.trim(), cancelledAt: new Date() } });
    await audit({ userId: actor.id, action: "ORDER_CANCELLED", entity: "Order", entityId: orderId, orderId, oldValue: { status: order.status }, newValue: { status: "CANCELLED" }, reason: reason.trim() }, tx);
  });
}

export { num };
