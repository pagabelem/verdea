// Textes des messages (e-mail ET WhatsApp). Fonctions pures, importables côté client et serveur.
export const BRAND = "ECO KIT de la JEEAM";

export const mad = (n: number) => `${new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 }).format(n).replace(/[\u202f\u00a0]/g, " ")} MAD`;

export const waLink = (phone: string | null | undefined, text: string) => {
  const digits = (phone ?? "").replace(/\D/g, "");
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
};

export type President = { name: string; phone?: string | null };
export type OrderMsg = { orderNumber: string; customerName: string; cityName: string; total: number; toPay: number; presidents: President[]; deposit: number };

const presidentLabel = (ps: President[]) =>
  ps.length === 0 ? "le président de votre ville" : ps.map((p) => `${p.name}${p.phone ? ` (WhatsApp : ${p.phone})` : ""}`).join(" ou ");

/** Montant à régler auprès du président : min(total, montant de confirmation). */
export function payLine(o: Pick<OrderMsg, "total" | "toPay">) {
  return o.total > o.toPay
    ? `${mad(o.toPay)} pour confirmer votre commande (le total est de ${mad(o.total)} ; le solde se règle ensuite avec votre président)`
    : `${mad(o.total)}, le montant total de votre commande`;
}

export const msgOrderReceived = (o: OrderMsg) =>
  `Bonjour ${o.customerName},\n\nVotre commande *${o.orderNumber}* (${BRAND}) est bien enregistrée pour la ville de ${o.cityName}.\n\nPour la finaliser, rapprochez-vous de ${presidentLabel(o.presidents)} et réglez ${payLine(o)}.\n\nVotre commande sera prise en compte après validation. Merci et à bientôt !`;

export const msgValidated = (o: Pick<OrderMsg, "orderNumber" | "customerName" | "presidents">) =>
  `Bonjour ${o.customerName},\n\nBonne nouvelle ! Votre commande *${o.orderNumber}* (${BRAND}) a été *validée*. Elle est transmise pour production et livraison. Nous vous préviendrons dès qu'elle sera livrée auprès de ${presidentLabel(o.presidents)}.`;

export const msgRejected = (o: Pick<OrderMsg, "orderNumber" | "customerName" | "presidents">, reason: string) =>
  `Bonjour ${o.customerName},\n\nNous sommes désolés : votre commande *${o.orderNumber}* (${BRAND}) n'a pas pu être validée.\n\n*Motif :* ${reason}\n\nVous pouvez en parler avec ${presidentLabel(o.presidents)}.`;

export const msgDelivered = (o: Pick<OrderMsg, "orderNumber" | "customerName" | "presidents">) =>
  `Bonjour ${o.customerName},\n\nVotre commande *${o.orderNumber}* (${BRAND}) a été *livrée* auprès de ${presidentLabel(o.presidents)}. Rapprochez-vous de lui/elle pour la récupérer. 🌿`;

export const msgReminderYouth = (o: Pick<OrderMsg, "orderNumber" | "customerName" | "presidents" | "total" | "toPay">) =>
  `Bonjour ${o.customerName},\n\nRappel : votre commande *${o.orderNumber}* (${BRAND}) attend toujours votre paiement. Merci de régler ${payLine(o)} auprès de ${presidentLabel(o.presidents)}.`;

export const msgRelancePresident = (p: { presidentName: string; cityName: string; orders: { number: string; name: string }[] }) =>
  `Bonjour ${p.presidentName},\n\nRelance ${BRAND} : ${p.orders.length} commande(s) de ${p.cityName} attendent encore d'être finalisées :\n${p.orders.slice(0, 15).map((x) => `• ${x.number} – ${x.name}`).join("\n")}${p.orders.length > 15 ? `\n… et ${p.orders.length - 15} autres` : ""}\n\nMerci de relancer vos jeunes, d'encaisser les paiements puis de valider les commandes sur la plateforme.`;

/** Remplace {nom}, {prenom}, {ville}, {en_attente}… dans un message commun. Variables inconnues conservées. */
export function renderTemplate(tpl: string, vars: Record<string, string | number>) {
  return tpl.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
}
export const TEMPLATE_VARS = ["nom", "prenom", "ville", "en_attente"] as const;
