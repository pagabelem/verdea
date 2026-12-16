"use client";

import { useState, useId } from "react";
import { COUNTRIES, parseE164, toE164 } from "@/lib/countries";

type Props = {
  value?: string;
  defaultValue?: string;
  onChange?: (e164: string) => void;
  /** Si fourni, le numéro complet (+212…) est posté dans un champ caché de ce nom. */
  name?: string;
  required?: boolean;
  id?: string;
  label?: string;
};

/** Sélecteur d'indicatif pays + numéro. Produit un numéro international « +212612345678 ». */
export function PhoneInput({ value, defaultValue, onChange, name, required, id, label = "Numéro WhatsApp" }: Props) {
  const auto = useId();
  const inputId = id ?? auto;
  const init = parseE164(value ?? defaultValue);
  const [dial, setDial] = useState(init.dial);
  const [national, setNational] = useState(init.national);
  const e164 = toE164(dial, national);
  const emit = (d: string, n: string) => onChange?.(toE164(d, n));

  return (
    <div>
      <div className="flex overflow-hidden rounded-xl border border-gray-300/90 bg-white shadow-sm transition focus-within:border-jeeam-500 focus-within:ring-4 focus-within:ring-jeeam-500/10">
        <select
          aria-label={`Indicatif du pays (${label})`}
          value={dial}
          onChange={(e) => { setDial(e.target.value); emit(e.target.value, national); }}
          className="max-w-[8.5rem] shrink-0 border-0 border-r border-gray-200 bg-cream-50 py-2.5 pl-3 pr-1 text-sm focus:outline-none focus:ring-0"
        >
          {COUNTRIES.map((c) => (
            <option key={c.code} value={c.dial}>{c.flag} {c.name} (+{c.dial})</option>
          ))}
        </select>
        <input
          id={inputId}
          type="tel"
          inputMode="tel"
          autoComplete="tel-national"
          required={required}
          placeholder="6 12 34 56 78"
          value={national}
          onChange={(e) => { setNational(e.target.value); emit(dial, e.target.value); }}
          className="min-w-0 flex-1 border-0 px-3 py-2.5 text-sm focus:outline-none focus:ring-0"
        />
      </div>
      {name && <input type="hidden" name={name} value={e164} />}
    </div>
  );
}
