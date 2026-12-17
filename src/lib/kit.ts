// Règle du kit minimal (importable côté client ET serveur, aucune dépendance serveur).
// Un kit valide = au moins 1 carnet + 1 stylo + 1 vêtement (polo, t-shirt ou pull).
// Les produits sont reconnus ainsi : couleur+taille => vêtement ; sinon le nom contient « carnet » et/ou « stylo ».
// (L'ancien produit combiné « Carnet + Stylo » compte pour les deux.)

export type KitKind = "CARNET" | "STYLO" | "TEXTILE";
type P = { name: string; requiresVariant: boolean };

export function kindsOf(p: P | undefined | null): KitKind[] {
  if (!p) return [];
  if (p.requiresVariant) return ["TEXTILE"];
  const n = p.name.toLowerCase();
  const k: KitKind[] = [];
  if (n.includes("carnet")) k.push("CARNET");
  if (n.includes("stylo")) k.push("STYLO");
  return k;
}

export function kitStatus(lines: { product?: P | null; quantity: number }[]) {
  const c = { CARNET: 0, STYLO: 0, TEXTILE: 0 } as Record<KitKind, number>;
  for (const l of lines) for (const k of kindsOf(l.product)) c[k] += Math.max(0, Number(l.quantity) || 0);
  const missing = (Object.keys(c) as KitKind[]).filter((k) => c[k] < 1);
  return { carnet: c.CARNET, stylo: c.STYLO, textile: c.TEXTILE, missing, ok: missing.length === 0 };
}

export const KIT_LABEL: Record<KitKind, string> = {
  CARNET: "1 carnet",
  STYLO: "1 stylo",
  TEXTILE: "1 vêtement (polo, t-shirt ou pull)",
};

export const KIT_RULE = "Un kit minimal comprend obligatoirement : 1 carnet + 1 stylo + 1 vêtement (polo, t-shirt ou pull).";

export const missingText = (missing: KitKind[]) =>
  missing.length ? `Il manque : ${missing.map((k) => KIT_LABEL[k]).join(", ")}.` : "";
