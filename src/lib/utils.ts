import clsx, { type ClassValue } from "clsx";
import { createHash, randomBytes } from "crypto";

export const cn = (...i: ClassValue[]) => clsx(i);

export const formatMAD = (n: number) =>
  new Intl.NumberFormat("fr-FR", { minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(n) + " MAD";

export const formatDate = (d: Date | string | null | undefined, withTime = true) => {
  if (!d) return "—";
  return new Intl.DateTimeFormat("fr-FR", {
    dateStyle: "short",
    ...(withTime ? { timeStyle: "short" } : {}),
    timeZone: "Africa/Casablanca",
  }).format(new Date(d));
};

export const ORDER_STATUS_LABEL: Record<string, string> = {
  PENDING_PAYMENT: "En attente de paiement",
  PRESIDENT_VALIDATED: "Validée par le président",
  VALIDATED: "Validée",
  REJECTED: "Rejetée",
  DELIVERED: "Livrée",
  CANCELLED: "Annulée",
};
export const PAYMENT_STATUS_LABEL: Record<string, string> = {
  PENDING: "En attente",
  CONFIRMED: "Encaissé",
  REJECTED: "Annulé",
};
export const FINANCE_LABEL: Record<string, string> = {
  UNPAID: "Impayée",
  PARTIALLY_PAID: "Partiellement payée",
  PAID: "Payée",
};
export const ORIGIN_LABEL: Record<string, string> = { PUBLIC: "Jeune (formulaire public)", PRESIDENT: "Saisie par le président" };
export const ROLE_LABEL: Record<string, string> = {
  SUPER_ADMIN: "Administrateur technique",
  NATIONAL_MANAGER: "Responsable national",
  CITY_PRESIDENT: "Président de ville",
};

export const normalizePhone = (p: string) => p.replace(/[\s.\-()]/g, "");
export const ORDER_STATUSES = ["PENDING_PAYMENT", "PRESIDENT_VALIDATED", "VALIDATED", "REJECTED", "DELIVERED", "CANCELLED"] as const;
/** Commandes confirmées définitivement (comptées dans les récapitulatifs fournisseur). */
export const FINAL_STATUSES = ["VALIDATED", "DELIVERED"] as const;

export const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");
export const randomToken = () => randomBytes(32).toString("hex");

export const appUrl = () => (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "");

export const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
