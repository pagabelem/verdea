"use client";

import { useEffect } from "react";
import { Icon } from "./icons";
import { GOURDE_TEXT } from "@/lib/visuals";

/** Rappel clair de la composition minimale d'un kit (affiché à l'ouverture du formulaire). */
export function KitRulesModal({ onClose, gourdePrice }: { onClose: () => void; gourdePrice?: number | null }) {
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    return () => { document.body.style.overflow = prev; window.removeEventListener("keydown", esc); };
  }, [onClose]);

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="kit-title" className="fixed inset-0 z-[100] flex items-end justify-center bg-ink-900/70 p-3 backdrop-blur-sm sm:items-center">
      <div className="animate-pop max-h-[94vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl sm:p-8">
        <p className="text-center text-xs font-bold uppercase tracking-[.2em] text-jeeam-600">Avant de commander</p>
        <h2 id="kit-title" className="mt-2 text-center !text-2xl">Composition minimale d&apos;un Eco Kit</h2>
        <p className="mt-3 text-center text-sm text-ink-700">Pour qu&apos;une commande soit <b>valide</b>, elle doit contenir <b>au minimum ces 3 éléments</b> :</p>

        <ul className="mt-5 grid gap-3 sm:grid-cols-3">
          {[
            { icon: "book", t: "1 carnet", d: "de méditation" },
            { icon: "pen", t: "1 stylo", d: "écologique" },
            { icon: "shirt", t: "1 vêtement", d: "polo, t-shirt ou pull" },
          ].map((x, i) => (
            <li key={x.t} className="relative rounded-2xl bg-cream-100 p-4 text-center">
              <span className="absolute -top-2 left-1/2 flex h-6 w-6 -translate-x-1/2 items-center justify-center rounded-full bg-jeeam-600 text-xs font-bold text-white">{i + 1}</span>
              <span className="mx-auto mt-1 flex h-12 w-12 items-center justify-center rounded-xl bg-white text-jeeam-600 shadow"><Icon name={x.icon} className="h-7 w-7" /></span>
              <p className="mt-2 font-display text-lg font-bold">{x.t}</p>
              <p className="text-xs text-ink-700/70">{x.d}</p>
            </li>
          ))}
        </ul>

        <div className="mt-5 rounded-2xl bg-lagoon-50 p-4 text-sm leading-relaxed text-ink-800">
          <p>Vous pouvez commander <b>plusieurs carnets</b>, <b>plusieurs stylos</b> et <b>plusieurs vêtements</b> (par exemple 2 stylos et 1 carnet), à condition d&apos;avoir <b>au moins un de chaque</b>.</p>
          <p className="mt-2 font-semibold text-jeeam-700">Tant que le kit n&apos;est pas complet, le bouton de commande reste désactivé.</p>
        </div>

        <p className="mt-4 text-center text-sm text-ink-700">Votre kit est livré dans un <b>sac</b> « Chaque geste compte ! ».</p>
        <div className="mt-4 rounded-2xl border-2 border-dashed border-lagoon-500/50 p-4 text-sm">
          <p className="font-display text-base font-bold">{GOURDE_TEXT.title}{gourdePrice != null ? ` · ${gourdePrice} MAD` : ""}</p>
          <p className="mt-1">{GOURDE_TEXT.need}</p>
          <p className="mt-1 text-ink-700/80">{GOURDE_TEXT.keep}</p>
        </div>

        <button type="button" onClick={onClose} className="btn-red mt-6 w-full !py-3">J&apos;ai compris, je compose mon kit</button>
      </div>
    </div>
  );
}
