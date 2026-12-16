import nodemailer from "nodemailer";
import { db } from "./db";
import { getSettings } from "./settings";

const MAX_ATTEMPTS = 5;

function monthStart(d = new Date()) {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1));
}
function nextMonthStart(d = new Date()) {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1));
}

export async function sentThisMonth() {
  return db.emailLog.count({ where: { status: "SENT", sentAt: { gte: monthStart() } } });
}

export function smtpConfigured() {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

function transporter() {
  const port = Number(process.env.SMTP_PORT ?? 587);
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: process.env.SMTP_SECURE === "true" || port === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
}

/** Met un e-mail en file d'attente (historisé en base) puis tente l'envoi immédiat. Ne lève jamais d'erreur. */
export async function queueEmail(e: { to: string; subject: string; html: string; template?: string }) {
  try {
    const log = await db.emailLog.create({ data: { to: e.to, subject: e.subject, html: e.html, template: e.template ?? null } });
    await deliver(log.id);
  } catch (err) {
    console.error("[email] queue error", err);
  }
}

/** Envoie une ligne de la file : quota mensuel, gestion d'erreur et nouvelle tentative avec délai croissant. */
export async function deliver(id: string) {
  const log = await db.emailLog.findUnique({ where: { id } });
  if (!log || log.status === "SENT" || log.attempts >= MAX_ATTEMPTS) return;

  const settings = await getSettings();
  const quota = Number(settings.emailMonthlyQuota) || 500;
  if ((await sentThisMonth()) >= quota) {
    await db.emailLog.update({
      where: { id },
      data: { status: "PENDING", lastError: `Quota mensuel de ${quota} e-mails atteint. Reprise le mois prochain.`, nextAttemptAt: nextMonthStart() },
    });
    return;
  }
  if (!smtpConfigured()) {
    await db.emailLog.update({ where: { id }, data: { status: "FAILED", attempts: { increment: 1 }, lastError: "SMTP non configuré (variables SMTP_*).", nextAttemptAt: new Date(Date.now() + 15 * 60_000) } });
    return;
  }
  try {
    const from = `"${settings.senderName.replace(/"/g, "")}" <${process.env.SMTP_FROM ?? process.env.SMTP_USER}>`;
    await transporter().sendMail({ from, to: log.to, subject: log.subject, html: log.html });
    await db.emailLog.update({ where: { id }, data: { status: "SENT", sentAt: new Date(), attempts: { increment: 1 }, lastError: null, nextAttemptAt: null } });
  } catch (err) {
    const attempts = log.attempts + 1;
    await db.emailLog.update({
      where: { id },
      data: {
        status: "FAILED",
        attempts,
        lastError: String((err as Error).message).slice(0, 500),
        nextAttemptAt: new Date(Date.now() + 15 * 60_000 * 2 ** (attempts - 1)),
      },
    });
  }
}

/** Reprise des e-mails en attente / en échec (appelée par la tâche planifiée et le bouton « Relancer »). */
export async function processPending(limit = 25) {
  const rows = await db.emailLog.findMany({
    where: { status: { in: ["PENDING", "FAILED"] }, attempts: { lt: MAX_ATTEMPTS }, OR: [{ nextAttemptAt: null }, { nextAttemptAt: { lte: new Date() } }] },
    orderBy: { createdAt: "asc" },
    take: limit,
  });
  for (const r of rows) await deliver(r.id);
  return rows.length;
}

export function emailLayout(title: string, bodyHtml: string, cta?: { label: string; url: string }) {
  return `<!doctype html><html lang="fr"><body style="margin:0;background:#f3f4f6;font-family:Arial,Helvetica,sans-serif;color:#111827">
<table width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px">
<table width="560" cellpadding="0" cellspacing="0" style="max-width:560px;background:#fff;border-radius:12px;overflow:hidden">
<tr><td style="background:#15803d;color:#fff;padding:18px 24px;font-size:20px;font-weight:bold">ECO KIT</td></tr>
<tr><td style="padding:24px;font-size:15px;line-height:1.6"><h2 style="margin:0 0 12px;font-size:18px">${title}</h2>${bodyHtml}
${cta ? `<p style="margin:24px 0"><a href="${cta.url}" style="background:#15803d;color:#fff;text-decoration:none;padding:12px 20px;border-radius:8px;display:inline-block">${cta.label}</a></p>` : ""}
</td></tr><tr><td style="padding:14px 24px;font-size:12px;color:#6b7280;background:#f9fafb">Message automatique – projet CEVAA 2026/2027. Merci de ne pas répondre à cet e-mail.</td></tr>
</table></td></tr></table></body></html>`;
}

export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
