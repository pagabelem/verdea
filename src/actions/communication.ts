"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";
import { NATIONAL, requireUserAction } from "@/lib/auth";
import { fail, AppError, type ActionState } from "@/lib/errors";
import { queueEmail, emailLayout } from "@/lib/email";
import { pushNotification } from "@/lib/notifications";
import { textToHtml } from "@/lib/notify";
import { renderTemplate, msgRelancePresident } from "@/lib/messages";

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();

/** Message commun personnalisé ({nom}, {prenom}, {ville}, {en_attente}) → notification + e-mail à chaque président. */
export async function sendBroadcast(_: ActionState, fd: FormData): Promise<ActionState> {
  try {
    const u = await requireUserAction(NATIONAL);
    const template = str(fd, "message");
    const subject = str(fd, "subject") || "Message de l'équipe nationale ECO KIT";
    const cityId = str(fd, "cityId");
    if (template.length < 5) throw new AppError("Rédigez votre message.");
    const [presidents, pending] = await Promise.all([
      db.user.findMany({ where: { role: "CITY_PRESIDENT", active: true, ...(cityId ? { cityId } : {}) }, include: { city: true } }),
      db.order.groupBy({ by: ["cityId"], where: { status: "PENDING_PAYMENT" }, _count: true }),
    ]);
    if (!presidents.length) throw new AppError("Aucun président actif à contacter.");
    const count = new Map(pending.map((p) => [p.cityId, p._count]));
    for (const p of presidents) {
      const text = renderTemplate(template, { nom: p.name, prenom: p.name.split(/\s+/)[0], ville: p.city?.name ?? "", en_attente: count.get(p.cityId ?? "") ?? 0 });
      await pushNotification([p.id], { title: subject, body: text, link: "/president/dashboard" });
      await queueEmail({ to: p.email, subject, html: emailLayout(subject, textToHtml(text)), template: "broadcast" });
    }
    await audit({ userId: u.id, action: "BROADCAST_SENT", entity: "Broadcast", newValue: { subject, recipients: presidents.length, cityId: cityId || null } });
    revalidatePath("/", "layout");
    return { ok: `Message envoyé à ${presidents.length} président(s) (plateforme + e-mail).` };
  } catch (e) {
    return fail(e);
  }
}

/** Relance d'un(e) président(e) : liste des jeunes de sa ville qui n'ont pas finalisé leur paiement. */
export async function relanceCity(_: ActionState, fd: FormData): Promise<ActionState> {
  try {
    const u = await requireUserAction(NATIONAL);
    const cityId = str(fd, "cityId");
    const [orders, presidents] = await Promise.all([
      db.order.findMany({ where: { cityId, status: "PENDING_PAYMENT" }, orderBy: { createdAt: "asc" } }),
      db.user.findMany({ where: { role: "CITY_PRESIDENT", cityId, active: true }, include: { city: true } }),
    ]);
    if (!orders.length) throw new AppError("Aucune commande en attente de paiement dans cette ville.");
    if (!presidents.length) throw new AppError("Aucun président actif dans cette ville.");
    for (const p of presidents) {
      const text = msgRelancePresident({ presidentName: p.name, cityName: p.city?.name ?? "", orders: orders.map((o) => ({ number: o.orderNumber, name: o.customerName })) });
      await pushNotification([p.id], { title: "Relance : commandes en attente de paiement", body: text, link: "/president/commandes?status=PENDING_PAYMENT" });
      await queueEmail({ to: p.email, subject: "Relance : commandes en attente de paiement", html: emailLayout("Relance du responsable national", textToHtml(text)), template: "relance" });
    }
    await audit({ userId: u.id, action: "BROADCAST_SENT", entity: "Relance", entityId: cityId, newValue: { orders: orders.length } });
    return { ok: `Relance envoyée à ${presidents.length} président(s) (plateforme + e-mail).` };
  } catch (e) {
    return fail(e);
  }
}

export async function markAllRead(): Promise<void> {
  const u = await requireUserAction(undefined, { allowIncompleteProfile: true });
  await db.notification.updateMany({ where: { userId: u.id, readAt: null }, data: { readAt: new Date() } });
  revalidatePath("/", "layout");
}
