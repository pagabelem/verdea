import type { OrderOrigin, OrderStatus, Prisma } from "@prisma/client";
import { db } from "./db";
import { audit } from "./audit";
import { AppError } from "./errors";
import { finance, num } from "./finance";
import { getSettings, depositOf } from "./settings";
import { mad } from "./messages";
import { kitStatus, missingText, KIT_RULE } from "./kit";
import type { OrderInput } from "./validators";

type Item = OrderInput["items"][number];
type CleanItem = { packTypeId: string; colorId: string | null; sizeId: string | null; quantity: number };

const signature = (items: CleanItem[]) =>
  items.map((i) => `${i.packTypeId}:${i.colorId ?? ""}:${i.sizeId ?? ""}:${i.quantity}`).sort().join("|");

export class DuplicateError extends AppError {
  constructor(public orderNumber: string) {
    super(`Une commande similaire (${orderNumber}) existe déjà pour ce numéro. Si vous souhaitez quand même continuer, confirmez.`);
  }
}

/** Vérifie le catalogue : produits actifs, couleur/taille obligatoires pour les textiles, produit obligatoire présent. */
async function prepareItems(items: Item[], opts: { checkMandatory: boolean; checkKit?: boolean; keep?: CleanItem[] }) {
  const [packs, colors, sizes, mandatory] = await Promise.all([
    db.packType.findMany({ where: { id: { in: items.map((i) => i.packTypeId) } } }),
    db.color.findMany({ where: { id: { in: items.map((i) => i.colorId).filter(Boolean) as string[] } } }),
    db.size.findMany({ where: { id: { in: items.map((i) => i.sizeId).filter(Boolean) as string[] } } }),
    opts.checkMandatory ? db.packType.findMany({ where: { mandatory: true, active: true } }) : Promise.resolve([]),
  ]);
  const P = new Map(packs.map((p) => [p.id, p])), C = new Map(colors.map((c) => [c.id, c])), S = new Map(sizes.map((s) => [s.id, s]));
  const clean: CleanItem[] = [];
  for (const i of items) {
    const p = P.get(i.packTypeId);
    if (!p) throw new AppError("Produit invalide.");
    const kept = opts.keep?.some((k) => k.packTypeId === i.packTypeId && (k.colorId ?? "") === (i.colorId || "") && (k.sizeId ?? "") === (i.sizeId || ""));
    if (!p.active && !kept) throw new AppError(`« ${p.name} » n'est plus disponible.`);
    if (p.requiresVariant) {
      const c = i.colorId ? C.get(i.colorId) : null, s = i.sizeId ? S.get(i.sizeId) : null;
      if (!c || !s) throw new AppError(`Choisissez la couleur et la taille pour « ${p.name} ».`);
      if ((!c.active || !s.active) && !kept) throw new AppError("Une couleur ou une taille choisie n'est plus disponible.");
      clean.push({ packTypeId: p.id, colorId: c.id, sizeId: s.id, quantity: i.quantity });
    } else {
      clean.push({ packTypeId: p.id, colorId: null, sizeId: null, quantity: i.quantity });
    }
  }
  if (opts.checkKit) {
    const kit = kitStatus(clean.map((i) => ({ product: P.get(i.packTypeId), quantity: i.quantity })));
    if (!kit.ok) throw new AppError(`Commande non valide. ${KIT_RULE} ${missingText(kit.missing)}`);
  }
  for (const m of mandatory) {
    if (!clean.some((i) => i.packTypeId === m.id)) throw new AppError(`« ${m.name} » est obligatoire dans toute commande.`);
  }
  return { clean, packs: P };
}

async function findDuplicate(cityId: string, phone: string, items: CleanItem[]) {
  const since = new Date(Date.now() - 72 * 3600 * 1000);
  const recent = await db.order.findMany({
    where: { cityId, phone, status: { notIn: ["CANCELLED", "REJECTED"] }, createdAt: { gte: since } },
    include: { items: true },
    orderBy: { createdAt: "desc" },
    take: 10,
  });
  const sig = signature(items);
  const tenMin = Date.now() - 10 * 60 * 1000;
  return recent.find((o) => signature(o.items) === sig || o.createdAt.getTime() >= tenMin) ?? null;
}

export async function createOrderCore(args: { data: OrderInput; cityId: string; origin: OrderOrigin; createdById?: string | null }) {
  const { data, cityId, origin, createdById } = args;
  const city = await db.city.findUnique({ where: { id: cityId } });
  if (!city || !city.active) throw new AppError("Ville invalide ou désactivée.");
  const { clean, packs } = await prepareItems(data.items, { checkMandatory: true, checkKit: true });

  if (!data.confirmDuplicate) {
    const dup = await findDuplicate(cityId, data.phone, clean);
    if (dup) throw new DuplicateError(dup.orderNumber);
  }

  return db.$transaction(async (tx) => {
    const order = await tx.order.create({
      data: {
        orderNumber: `TMP-${crypto.randomUUID()}`,
        customerName: data.customerName.trim(),
        phone: data.phone,
        email: data.email.trim().toLowerCase(),
        cityId, origin, createdById: createdById ?? null,
        items: { create: clean.map((i) => ({ ...i, unitPrice: packs.get(i.packTypeId)!.price, minUnitAmount: 0 })) },
      },
    });
    const orderNumber = `EK-${String(order.seq).padStart(5, "0")}`;
    const full = await tx.order.update({ where: { id: order.id }, data: { orderNumber }, include: { city: true, items: true } });
    await audit({ userId: createdById, action: "ORDER_CREATED", entity: "Order", entityId: order.id, orderId: order.id, newValue: { orderNumber, origin, customerName: full.customerName, items: clean } }, tx);
    return full;
  });
}

type UpdateActor = { id: string; role: string; cityId: string | null };
export async function updateOrderCore(args: {
  orderId: string;
  data: OrderInput;
  actor?: UpdateActor;
  /** Ancienne écriture, toujours acceptée (compatibilité) */
  actorId?: string;
  actorCityId?: string | null;
}) {
  const { orderId, data } = args;
  const actor: UpdateActor = args.actor ?? { id: args.actorId ?? "", role: args.actorCityId ? "CITY_PRESIDENT" : "NATIONAL_MANAGER", cityId: args.actorCityId ?? null };
  const order = await db.order.findUnique({ where: { id: orderId }, include: { items: true, payments: true } });
  if (!order || (actor.role === "CITY_PRESIDENT" && order.cityId !== actor.cityId)) throw new AppError("Commande introuvable.");
  const editable: OrderStatus[] = actor.role === "CITY_PRESIDENT" ? ["PENDING_PAYMENT"] : ["PENDING_PAYMENT", "PRESIDENT_VALIDATED", "VALIDATED"];
  if (!editable.includes(order.status)) throw new AppError("Cette commande ne peut plus être modifiée à ce stade.");

  // La règle du kit s'applique aussi aux modifications, sauf pour une ancienne commande qui ne la respectait déjà pas.
  const oldPacks = await db.packType.findMany({ where: { id: { in: order.items.map((i) => i.packTypeId) } } });
  const oldMap = new Map(oldPacks.map((p) => [p.id, p]));
  const wasKit = kitStatus(order.items.map((i) => ({ product: oldMap.get(i.packTypeId), quantity: i.quantity }))).ok;
  const { clean, packs } = await prepareItems(data.items, { checkMandatory: false, checkKit: wasKit, keep: order.items });
  const prevPrice = new Map(order.items.map((i) => [i.packTypeId, i.unitPrice]));
  const deposit = depositOf(await getSettings());
  const brief = (its: CleanItem[]) => its.map((i) => ({ pack: i.packTypeId, color: i.colorId, size: i.sizeId, qty: i.quantity }));

  await db.$transaction(async (tx) => {
    await tx.orderItem.deleteMany({ where: { orderId } });
    const items = clean.map((i) => ({ ...i, unitPrice: prevPrice.get(i.packTypeId) ?? packs.get(i.packTypeId)!.price, minUnitAmount: 0 }));
    await tx.order.update({
      where: { id: orderId },
      data: { customerName: data.customerName.trim(), phone: data.phone, email: data.email.trim().toLowerCase(), items: { create: items } },
    });
    await audit(
      { userId: actor.id, action: "ORDER_UPDATED", entity: "Order", entityId: orderId, orderId, reason: data.reason || null,
        oldValue: { customerName: order.customerName, phone: order.phone, email: order.email, items: brief(order.items) },
        newValue: { customerName: data.customerName, phone: data.phone, email: data.email, items: brief(clean) } },
      tx,
    );
    // Si le total a changé et que le montant encaissé ne suffit plus, la validation du président est retirée.
    if (order.status === "PRESIDENT_VALIDATED" && !finance({ items, payments: order.payments }, deposit).thresholdReached) {
      await tx.order.update({ where: { id: orderId }, data: { status: "PENDING_PAYMENT", presidentValidatedAt: null } });
      await audit({ userId: actor.id, action: "ORDER_STATUS_CHANGED", entity: "Order", entityId: orderId, orderId, oldValue: { status: order.status }, newValue: { status: "PENDING_PAYMENT" }, reason: "Montant encaissé insuffisant après modification" }, tx);
    }
  });
}

type Actor = { id: string; role: string; cityId: string | null };

async function loadFor(orderId: string, actor: Actor) {
  const order = await db.order.findUnique({ where: { id: orderId }, include: { items: true, payments: true } });
  if (!order || (actor.role === "CITY_PRESIDENT" && order.cityId !== actor.cityId)) throw new AppError("Commande introuvable.");
  return order;
}

async function move(orderId: string, from: OrderStatus[], to: OrderStatus, data: Prisma.OrderUpdateInput, actor: Actor, action: string, reason?: string) {
  const order = await loadFor(orderId, actor);
  if (!from.includes(order.status)) throw new AppError("Action impossible à ce stade de la commande.");
  await db.$transaction(async (tx) => {
    await tx.order.update({ where: { id: orderId }, data: { status: to, ...data } });
    await audit({ userId: actor.id, action, entity: "Order", entityId: orderId, orderId, oldValue: { status: order.status }, newValue: { status: to }, reason: reason ?? null }, tx);
  });
  return order;
}

/** Le président a encaissé l'argent : il valide la commande de son jeune (étape 1). */
export async function presidentValidateCore(orderId: string, actor: Actor) {
  const order = await loadFor(orderId, actor);
  const deposit = depositOf(await getSettings());
  const f = finance(order, deposit);
  if (order.status !== "PENDING_PAYMENT") throw new AppError("Cette commande n'est pas en attente de paiement.");
  if (!f.thresholdReached) throw new AppError(`Enregistrez d'abord le paiement : ${mad(f.confirmed)} encaissé(s) sur ${mad(f.toPay)} à régler pour confirmer.`);
  await move(orderId, ["PENDING_PAYMENT"], "PRESIDENT_VALIDATED", { presidentValidatedAt: new Date() }, actor, "ORDER_PRESIDENT_VALIDATED");
}

/** Validation définitive par le responsable national (étape 2). */
export const nationalValidateCore = (orderId: string, actor: Actor) =>
  move(orderId, ["PRESIDENT_VALIDATED"], "VALIDATED", { validatedAt: new Date(), rejectReason: null }, actor, "ORDER_VALIDATED");

export async function nationalRejectCore(orderId: string, reason: string, actor: Actor) {
  if (reason.trim().length < 3) throw new AppError("Le motif du rejet est obligatoire (il sera communiqué au jeune).");
  return move(orderId, ["PENDING_PAYMENT", "PRESIDENT_VALIDATED", "VALIDATED"], "REJECTED", { rejectReason: reason.trim() }, actor, "ORDER_REJECTED", reason.trim());
}

export const deliverCore = (orderId: string, actor: Actor) =>
  move(orderId, ["VALIDATED"], "DELIVERED", { deliveredAt: new Date() }, actor, "ORDER_DELIVERED");

export async function cancelOrderCore(args: { orderId: string; reason: string; actor: Actor }) {
  const { orderId, reason, actor } = args;
  if (reason.trim().length < 3) throw new AppError("Le motif d'annulation est obligatoire.");
  const order = await loadFor(orderId, actor);
  if (["CANCELLED", "DELIVERED"].includes(order.status)) throw new AppError("Cette commande ne peut plus être annulée.");
  if (actor.role === "CITY_PRESIDENT" && (order.status !== "PENDING_PAYMENT" || order.payments.some((p) => p.status === "CONFIRMED"))) {
    throw new AppError("Cette commande a déjà un paiement ou est validée : contactez le responsable national pour l'annuler.");
  }
  await db.$transaction(async (tx) => {
    await tx.order.update({ where: { id: orderId }, data: { status: "CANCELLED", cancelReason: reason.trim(), cancelledAt: new Date() } });
    await audit({ userId: actor.id, action: "ORDER_CANCELLED", entity: "Order", entityId: orderId, orderId, oldValue: { status: order.status }, newValue: { status: "CANCELLED" }, reason: reason.trim() }, tx);
  });
}

export { num };
