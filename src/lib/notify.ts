import { db } from "./db";
import { queueEmail, emailLayout, esc } from "./email";
import { getSettings, deadlineDate, depositOf } from "./settings";
import { appUrl, formatDate } from "./utils";
import { finance } from "./finance";
import { pushNotification } from "./notifications";
import { BRAND, mad, msgOrderReceived, msgValidated, msgRejected, msgDelivered, type OrderMsg } from "./messages";

/** Texte (avec *gras* et retours à la ligne) → HTML d'e-mail. */
export const textToHtml = (t: string) => esc(t).replace(/\*(.+?)\*/g, "<b>$1</b>").replace(/\n/g, "<br>");

async function nationals() {
  const [users, s] = await Promise.all([
    db.user.findMany({ where: { role: { in: ["NATIONAL_MANAGER", "SUPER_ADMIN"] }, active: true }, select: { id: true, email: true, role: true } }),
    getSettings(),
  ]);
  const emails = new Set(users.filter((u) => u.role === "NATIONAL_MANAGER").map((u) => u.email));
  if (s.extraNotifyEmail) emails.add(s.extraNotifyEmail);
  return { ids: users.map((u) => u.id), emails: [...emails] };
}

async function context(orderId: string) {
  const [o, s] = await Promise.all([
    db.order.findUnique({ where: { id: orderId }, include: { city: true, items: true, payments: true } }),
    getSettings(),
  ]);
  if (!o) return null;
  const presidents = await db.user.findMany({ where: { role: "CITY_PRESIDENT", cityId: o.cityId, active: true }, select: { id: true, name: true, email: true, phone: true } });
  const deposit = depositOf(s);
  const f = finance(o, deposit);
  const msg: OrderMsg = { orderNumber: o.orderNumber, customerName: o.customerName, cityName: o.city.name, total: f.total, toPay: f.toPay, deposit, presidents: presidents.map((p) => ({ name: p.name, phone: p.phone })) };
  return { o, f, msg, presidents };
}

const toYouth = (email: string | null, subject: string, title: string, text: string, template: string) =>
  email ? queueEmail({ to: email, subject, html: emailLayout(title, textToHtml(text)), template }) : Promise.resolve();

async function toPresidents(c: NonNullable<Awaited<ReturnType<typeof context>>>, n: { title: string; body: string; link: string; template: string }) {
  await pushNotification(c.presidents.map((p) => p.id), { title: n.title, body: n.body, link: n.link });
  for (const p of c.presidents) {
    await queueEmail({ to: p.email, subject: n.title, html: emailLayout(n.title, `<p>${esc(n.body)}</p>`, { label: "Ouvrir la commande", url: `${appUrl()}${n.link}` }), template: n.template });
  }
}

async function toNationals(n: { title: string; body: string; link: string; template: string }) {
  const t = await nationals();
  await pushNotification(t.ids, { title: n.title, body: n.body, link: n.link });
  for (const e of t.emails) await queueEmail({ to: e, subject: n.title, html: emailLayout(n.title, `<p>${esc(n.body)}</p>`, { label: "Ouvrir la commande", url: `${appUrl()}${n.link}` }), template: n.template });
}

/** Nouvelle commande : confirmation au jeune + alerte du/des présidents de la ville. */
export async function notifyOrderCreated(orderId: string) {
  const c = await context(orderId);
  if (!c) return;
  const { o, f, msg } = c;
  await toYouth(o.email, `Votre commande ${o.orderNumber} – ${BRAND}`, "Commande enregistrée", msgOrderReceived(msg), "order_youth");
  if (o.origin === "PRESIDENT") return;
  const body = `${o.customerName} (${o.phone}) a commandé ${f.packs} article(s) pour ${mad(f.total)}. À encaisser pour confirmer : ${mad(f.toPay)}.`;
  if (c.presidents.length) {
    await toPresidents(c, { title: `Nouvelle commande ${o.orderNumber} – ${o.city.name}`, body, link: `/president/commandes/${o.id}`, template: "order_new" });
  } else {
    await toNationals({ title: `Commande ${o.orderNumber} : ville sans président`, body: `${body} Aucun président actif n'est rattaché à ${o.city.name}.`, link: `/admin/commandes/${o.id}`, template: "order_no_president" });
  }
}

/** Le président a validé : le national doit valider définitivement. */
export async function notifyPresidentValidated(orderId: string) {
  const c = await context(orderId);
  if (!c) return;
  await toNationals({ title: `Commande ${c.o.orderNumber} à valider (${c.o.city.name})`, body: `Le président de ${c.o.city.name} a encaissé ${mad(c.f.confirmed)} et validé la commande de ${c.o.customerName}. Validation définitive attendue.`, link: `/admin/commandes/${c.o.id}`, template: "order_to_validate" });
}

export async function notifyOrderValidated(orderId: string) {
  const c = await context(orderId);
  if (!c) return;
  await toYouth(c.o.email, `Commande ${c.o.orderNumber} validée – ${BRAND}`, "Commande validée ✅", msgValidated(c.msg), "order_validated");
  await toPresidents(c, { title: `Commande ${c.o.orderNumber} validée`, body: `La commande de ${c.o.customerName} a été validée définitivement par le responsable national.`, link: `/president/commandes/${c.o.id}`, template: "order_validated_president" });
}

export async function notifyOrderRejected(orderId: string) {
  const c = await context(orderId);
  if (!c) return;
  const reason = c.o.rejectReason ?? "Non précisé";
  await toYouth(c.o.email, `Commande ${c.o.orderNumber} non validée – ${BRAND}`, "Commande non validée", msgRejected(c.msg, reason), "order_rejected");
  await toPresidents(c, { title: `Commande ${c.o.orderNumber} rejetée`, body: `La commande de ${c.o.customerName} a été rejetée. Motif : ${reason}`, link: `/president/commandes/${c.o.id}`, template: "order_rejected_president" });
}

export async function notifyOrderDelivered(orderId: string) {
  const c = await context(orderId);
  if (!c) return;
  await toYouth(c.o.email, `Commande ${c.o.orderNumber} livrée – ${BRAND}`, "Commande livrée 🌿", msgDelivered(c.msg), "order_delivered");
  await toPresidents(c, { title: `Commande ${c.o.orderNumber} livrée`, body: `La commande de ${c.o.customerName} vous a été livrée : remettez-la au jeune.`, link: `/president/commandes/${c.o.id}`, template: "order_delivered_president" });
}

export async function notifyPresidentRequest(requestId: string) {
  const r = await db.presidentRequest.findUnique({ where: { id: requestId }, include: { city: true } });
  if (!r) return;
  await toNationals({ title: `Demande de compte président – ${r.city.name}`, body: `${r.name} (${r.email} – ${r.phone}) demande un compte président pour ${r.city.name}.`, link: "/admin/demandes", template: "request_new" });
}

export async function notifyRequestRejected(email: string, name: string, comment?: string | null) {
  await queueEmail({ to: email, subject: `Votre demande de compte ${BRAND}`, html: emailLayout("Demande non retenue", `<p>Bonjour ${esc(name)},</p><p>Votre demande de compte président n'a pas été retenue.</p>${comment ? `<p>Motif : ${esc(comment)}</p>` : ""}`), template: "request_rejected" });
}

export async function sendInvite(email: string, name: string, token: string, approved = false) {
  const url = `${appUrl()}/activer?token=${token}`;
  const body = `<p>Bonjour ${esc(name)},</p><p>${approved ? "Votre demande de compte a été <b>approuvée</b>. " : "Un compte vous a été créé sur la plateforme ECO KIT de la JEEAM. "}Cliquez sur le bouton ci-dessous pour choisir votre mot de passe. Ce lien est valable 7 jours.</p>`;
  await queueEmail({ to: email, subject: approved ? `Compte ${BRAND} approuvé` : `Invitation ${BRAND}`, html: emailLayout(approved ? "Compte président approuvé" : "Bienvenue sur ECO KIT", body, { label: "Activer mon compte", url }), template: approved ? "request_approved" : "invite" });
}

/** Rappel unique avant la fermeture (déclenché par la tâche planifiée). */
export async function maybeSendDeadlineReminder() {
  const s = await getSettings();
  const dl = deadlineDate(s);
  if (!dl || s.ordersOpen !== "true" || s.deadlineReminderSentFor === s.deadline) return false;
  const ms = dl.getTime() - Date.now();
  if (ms <= 0 || ms > 48 * 3600 * 1000) return false;
  const users = await db.user.findMany({ where: { role: "CITY_PRESIDENT", active: true }, select: { id: true, email: true } });
  const t = await nationals();
  const title = "Fermeture prochaine des commandes ECO KIT";
  const body = `Les commandes seront fermées le ${formatDate(dl)}. Pensez à encaisser les paiements et à valider les commandes.`;
  await pushNotification([...users.map((u) => u.id), ...t.ids], { title, body });
  for (const e of new Set([...users.map((u) => u.email), ...t.emails])) await queueEmail({ to: e, subject: title, html: emailLayout(title, `<p>${esc(body)}</p>`), template: "deadline_reminder" });
  await db.setting.upsert({ where: { key: "deadlineReminderSentFor" }, update: { value: s.deadline }, create: { key: "deadlineReminderSentFor", value: s.deadline } });
  return true;
}
