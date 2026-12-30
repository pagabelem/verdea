// Visuels produits : association nom de produit / nom de couleur → photo réelle (public/produits).
// Fonctions pures, importables côté client et serveur.

export type ColorKey = "noir" | "rouge" | "blanc" | "beige";
export const COLOR_KEYS: ColorKey[] = ["noir", "rouge", "blanc", "beige"];
export const COLOR_LABEL: Record<ColorKey, string> = { noir: "Noir", rouge: "Rouge", blanc: "Blanc", beige: "Beige" };
export const COLOR_HEX: Record<ColorKey, string> = { noir: "#111111", rouge: "#c8102e", blanc: "#ffffff", beige: "#d8c3a0" };

const norm = (s?: string | null) => (s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

export function colorKey(name?: string | null): ColorKey | null {
  const n = norm(name);
  if (/noir|black/.test(n)) return "noir";
  if (/rouge|red/.test(n)) return "rouge";
  if (/blanc|white/.test(n)) return "blanc";
  if (/beige|sable|creme|sand/.test(n)) return "beige";
  return null;
}

export type ProductKey = "tshirt" | "polo" | "pull" | "carnet" | "stylo" | "gourde";
export function productKey(name?: string | null): ProductKey | null {
  const n = norm(name);
  if (/gourde|bouteille/.test(n)) return "gourde";
  if (/polo/.test(n)) return "polo";
  if (/pull|sweat/.test(n)) return "pull";
  if (/t-?shirt|tee/.test(n)) return "tshirt";
  if (/carnet/.test(n)) return "carnet";
  if (/stylo/.test(n)) return "stylo";
  return null;
}

export const isGourde = (name?: string | null) => productKey(name) === "gourde";

export type Img = { src: string; w: number; h: number };

/** Photo d'un produit (et de sa couleur pour les vêtements). `view` : face ou dos. */
export function productImage(name?: string | null, color?: string | null, view: "face" | "dos" = "face"): Img | null {
  const k = productKey(name);
  if (!k) return null;
  if (k === "carnet") return { src: "/produits/carnet.jpg", w: 585, h: 720 };
  if (k === "stylo") return { src: "/produits/stylo.jpg", w: 630, h: 720 };
  if (k === "gourde") return { src: "/produits/gourde.jpg", w: 221, h: 825 };
  const c = colorKey(color) ?? "noir";
  return view === "dos" ? { src: `/produits/${k}-${c}-dos.jpg`, w: 284, h: 463 } : { src: `/produits/${k}-${c}.jpg`, w: 361, h: 463 };
}

export const GOURDE_TEXT = {
  title: "Option : la gourde",
  need: "Vous n'avez pas encore de gourde ? Ajoutez-la à votre pack.",
  keep: "Vous en avez déjà une ? Gardez-la : réutiliser, c'est aussi un geste qui compte.",
};
