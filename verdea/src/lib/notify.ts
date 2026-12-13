import { db } from "./db";
import { queueEmail, emailLayout, esc } from "./email";
import { getSettings, deadlineDate } from "./settings";
import { appUrl, formatMAD, formatDate } from "./utils";
import { finance } from "./finance";

async function nationalEmails() {
  const [users, s] = await Promise.all([
    db.user.findMany({ where: { role: "NATIONAL_MANAGER", active: true }, select: { email: true } }),
    getSettings(),
  ]);
  const set = new Set(users.map((u) => u.email));
  if (s.extraNotifyEmail) set.add(s.extraNotifyEmail);
  return [...set];
}

async function presidentEmails(cityId: string) {
  return (await db.user.findMany({ where: { role: "CITY_PRESIDENT", cityId, active: true }, select: { email: true } })).map((u) => u.email);
}

async function sendAll(to: string[], subject: string, html: string, template: string) {
  for (const t of new Set(to)) await queueEmail({ to: t, subject, html, template });
}

export async function notifyOrderCreated(orderId: string) {
  const o = await db.order.findUnique({ where: { id: orderId }, include: { city: true, payments: true, items: { include: { packType: true, color: true, size: true } }, createdBy: true } });
  if (!o) return;
  const lines = o.items.map((i) => `<li>${i.quantity} × ${esc(i.packType.name)} ${esc(i.color.name)} (${esc(i.size.name)})</li>`).join("");
  const body = `<p>Commande <b>${o.orderNumber}</b> – ville de <b>${esc(o.city.name)}</b></p><p>${esc(o.customerName)} – ${esc(o.phone)}</p><ul>${lines}</ul>
  <p>Montant dû : <b>${formatMAD(finance(o).total)}</b></p>`;
  const cta = { label: "Ouvrir la commande", url: `${appUrl()}/login` };
  if (o.origin === "PUBLIC") {
    await sendAll(await presidentEmails(o.cityId), `Nouvelle commande ${o.orderNumber} – ${o.city.name}`, emailLayout("Nouvelle commande publique", body, cta), "order_public");
  } else {
    const s = await getSettings();
    const to = await presidentEmails(o.cityId);
    if (s.notifyNationalOnPresidentOrder === "true") to.push(...(await nationalEmails()));
    await sendAll(to, `Commande ${o.orderNumber} enregistrée par un président – ${o.city.name}`, emailLayout("Commande enregistrée par un président", body, cta), "order_president");
  }
}

export async function notifyPaymentRecorded(paymentId: string) {
  const p = await db.payment.findUnique({ where: { id: paymentId }, include: { order: { include: { city: true } }, method: true, recordedBy: true } });
  if (!p) return;
  const body = `<p>Un paiement de <b>${formatMAD(Number(p.amount))}</b> (${esc(p.method.name)}) a été enregistré par ${esc(p.recordedBy.name)} pour la commande <b>${p.order.orderNumber}</b> – ${esc(p.order.city.name)}.</p><p>Il est en attente de votre validation.</p>`;
  await sendAll(await nationalEmails(), `Paiement à valider – ${p.order.orderNumber} (${p.order.city.name})`, emailLayout("Nouveau paiement à valider", body, { label: "Valider les paiements", url: `${appUrl()}/admin/paiements` }), "payment_recorded");
}

export async function notifyPaymentDecision(paymentId: string) {
  const p = await db.payment.findUnique({ where: { id: paymentId }, include: { order: { include: { city: true } }, method: true, recordedBy: true } });
  if (!p) return;
  const ok = p.status === "CONFIRMED";
  const body = `<p>Le paiement de <b>${formatMAD(Number(p.amount))}</b> (${esc(p.method.name)}) pour la commande <b>${p.order.orderNumber}</b> a été <b>${ok ? "confirmé" : "rejeté"}</b> le ${formatDate(p.validatedAt)}.</p>${!ok && p.comment ? `<p>Motif : ${esc(p.comment)}</p>` : ""}`;
  const to = await presidentEmails(p.order.cityId);
  if (p.recordedBy.role === "CITY_PRESIDENT") to.push(p.recordedBy.email);
  await sendAll(to, `Paiement ${ok ? "confirmé" : "rejeté"} – ${p.order.orderNumber}`, emailLayout(ok ? "Paiement confirmé" : "Paiement rejeté", body, { label: "Voir la commande", url: `${appUrl()}/president/commandes/${p.orderId}` }), ok ? "payment_confirmed" : "payment_rejected");
}

export async function notifyPresidentRequest(requestId: string) {
  const r = await db.presidentRequest.findUnique({ where: { id: requestId }, include: { city: true } });
  if (!r) return;
  const body = `<p><b>${esc(r.name)}</b> (${esc(r.email)} – ${esc(r.phone)}) demande un compte président pour la ville de <b>${esc(r.city.name)}</b>.</p>`;
  await sendAll(await nationalEmails(), `Demande de compte président – ${r.city.name}`, emailLayout("Nouvelle demande d'inscription", body, { label: "Traiter la demande", url: `${appUrl()}/admin/demandes` }), "request_new");
}

export async function notifyRequestRejected(email: string, name: string, comment?: string | null) {
  const body = `<p>Bonjour ${esc(name)},</p><p>Votre demande de compte président n'a pas été retenue.</p>${comment ? `<p>Motif : ${esc(comment)}</p>` : ""}`;
  await sendAll([email], "Votre demande de compte VERDÉA", emailLayout("Demande non retenue", body), "request_rejected");
}

export async function sendInvite(email: string, name: string, token: string, approved = false) {
  const url = `${appUrl()}/activer?token=${token}`;
  const body = `<p>Bonjour ${esc(name)},</p><p>${approved ? "Votre demande de compte a été <b>approuvée</b>. " : "Un compte vous a été créé sur la plateforme VERDÉA. "}Cliquez sur le bouton ci-dessous pour choisir votre mot de passe. Ce lien est valable 7 jours.</p>`;
  await sendAll([email], approved ? "Compte VERDÉA approuvé" : "Invitation VERDÉA", emailLayout(approved ? "Compte président approuvé" : "Bienvenue sur VERDÉA", body, { label: "Activer mon compte", url }), approved ? "request_approved" : "invite");
}

/** Rappel unique avant la fermeture (déclenché par la tâche planifiée). */
export async function maybeSendDeadlineReminder() {
  const s = await getSettings();
  const dl = deadlineDate(s);
  if (!dl || s.ordersOpen !== "true" || s.deadlineReminderSentFor === s.deadline) return false;
  const ms = dl.getTime() - Date.now();
  if (ms <= 0 || ms > 48 * 3600 * 1000) return false;
  const presidents = (await db.user.findMany({ where: { role: "CITY_PRESIDENT", active: true }, select: { email: true } })).map((u) => u.email);
  const to = [...presidents, ...(await nationalEmails())];
  await sendAll(to, "Fermeture prochaine des commandes VERDÉA", emailLayout("Fermeture prochaine des commandes", `<p>Les commandes seront fermées le <b>${formatDate(dl)}</b>. Pensez à finaliser les commandes et à enregistrer les paiements.</p>`), "deadline_reminder");
  await db.setting.upsert({ where: { key: "deadlineReminderSentFor" }, update: { value: s.deadline }, create: { key: "deadlineReminderSentFor", value: s.deadline } });
  return true;
}
