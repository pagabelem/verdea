import { db } from "./db";

export const SETTING_DEFAULTS = {
  ordersOpen: "true",
  deadline: "", // ISO local "YYYY-MM-DDTHH:mm" (heure du Maroc) ou vide
  senderName: "ECO KIT – JEEAM",
  depositAmount: "100", // montant à régler pour confirmer une commande (MAD)
  extraNotifyEmail: "", // e-mail supplémentaire pour les notifications nationales
  notifyNationalOnPresidentOrder: "true",
  emailMonthlyQuota: "500",
  deadlineReminderSentFor: "",
} as const;

export type SettingKey = keyof typeof SETTING_DEFAULTS;
export type Settings = Record<SettingKey, string>;

export async function getSettings(): Promise<Settings> {
  const rows = await db.setting.findMany();
  const out: Settings = { ...SETTING_DEFAULTS };
  for (const r of rows) if (r.key in out) out[r.key as SettingKey] = r.value;
  return out;
}

export async function setSetting(key: SettingKey, value: string) {
  await db.setting.upsert({ where: { key }, update: { value }, create: { key, value } });
}

/** La date limite est saisie à l'heure du Maroc (UTC+1 toute l'année depuis 2018, hors Ramadan : UTC+0). On retient UTC+1. */
export function deadlineDate(s: Settings): Date | null {
  if (!s.deadline) return null;
  const d = new Date(`${s.deadline}:00+01:00`);
  return isNaN(d.getTime()) ? null : d;
}

export const depositOf = (s: Settings) => Math.max(0, Number(s.depositAmount) || 0);

export function ordersAreOpen(s: Settings, now = new Date()) {
  if (s.ordersOpen !== "true") return { open: false, reason: "Les commandes sont actuellement fermées." };
  const dl = deadlineDate(s);
  if (dl && now > dl) return { open: false, reason: "La date limite des commandes est dépassée." };
  return { open: true, reason: "" };
}
