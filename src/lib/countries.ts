// Indicatifs pays (importable côté client et serveur)
export type Country = { code: string; name: string; dial: string; flag: string };

export const COUNTRIES: Country[] = [
  { code: "MA", name: "Maroc", dial: "212", flag: "🇲🇦" },
  { code: "FR", name: "France", dial: "33", flag: "🇫🇷" },
  { code: "BE", name: "Belgique", dial: "32", flag: "🇧🇪" },
  { code: "CH", name: "Suisse", dial: "41", flag: "🇨🇭" },
  { code: "ES", name: "Espagne", dial: "34", flag: "🇪🇸" },
  { code: "IT", name: "Italie", dial: "39", flag: "🇮🇹" },
  { code: "DE", name: "Allemagne", dial: "49", flag: "🇩🇪" },
  { code: "GB", name: "Royaume-Uni", dial: "44", flag: "🇬🇧" },
  { code: "PT", name: "Portugal", dial: "351", flag: "🇵🇹" },
  { code: "NL", name: "Pays-Bas", dial: "31", flag: "🇳🇱" },
  { code: "CA", name: "Canada", dial: "1", flag: "🇨🇦" },
  { code: "US", name: "États-Unis", dial: "1", flag: "🇺🇸" },
  { code: "DZ", name: "Algérie", dial: "213", flag: "🇩🇿" },
  { code: "TN", name: "Tunisie", dial: "216", flag: "🇹🇳" },
  { code: "SN", name: "Sénégal", dial: "221", flag: "🇸🇳" },
  { code: "CI", name: "Côte d'Ivoire", dial: "225", flag: "🇨🇮" },
  { code: "CM", name: "Cameroun", dial: "237", flag: "🇨🇲" },
  { code: "GA", name: "Gabon", dial: "241", flag: "🇬🇦" },
  { code: "CG", name: "Congo", dial: "242", flag: "🇨🇬" },
  { code: "CD", name: "RD Congo", dial: "243", flag: "🇨🇩" },
  { code: "TG", name: "Togo", dial: "228", flag: "🇹🇬" },
  { code: "BJ", name: "Bénin", dial: "229", flag: "🇧🇯" },
  { code: "BF", name: "Burkina Faso", dial: "226", flag: "🇧🇫" },
  { code: "ML", name: "Mali", dial: "223", flag: "🇲🇱" },
  { code: "NE", name: "Niger", dial: "227", flag: "🇳🇪" },
  { code: "MG", name: "Madagascar", dial: "261", flag: "🇲🇬" },
  { code: "MR", name: "Mauritanie", dial: "222", flag: "🇲🇷" },
  { code: "EG", name: "Égypte", dial: "20", flag: "🇪🇬" },
];

export const toE164 = (dial: string, national: string) => {
  const digits = national.replace(/\D/g, "").replace(/^0+/, "");
  return digits ? `+${dial}${digits}` : "";
};

/** Découpe « +212612345678 » en { dial: "212", national: "612345678" } (préfixe le plus long). */
export function parseE164(value?: string | null): { dial: string; national: string } {
  const v = (value ?? "").replace(/\D/g, "");
  if (!v) return { dial: "212", national: "" };
  const match = [...COUNTRIES].sort((a, b) => b.dial.length - a.dial.length).find((c) => v.startsWith(c.dial));
  return match ? { dial: match.dial, national: v.slice(match.dial.length) } : { dial: "212", national: v };
}
