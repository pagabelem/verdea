"use client";

import Image from "next/image";
import { useState } from "react";
import { COLOR_KEYS, COLOR_LABEL, COLOR_HEX, productImage, type ColorKey } from "@/lib/visuals";

const MODELS = [
  { key: "tshirt", label: "T-shirt" },
  { key: "polo", label: "Polo" },
  { key: "pull", label: "Pull" },
] as const;

/** Galerie interactive : modèle × couleur × face/dos, avec les vraies photos. */
export function ColorShowcase() {
  const [model, setModel] = useState<(typeof MODELS)[number]["key"]>("pull");
  const [color, setColor] = useState<ColorKey>("blanc");
  const [view, setView] = useState<"face" | "dos">("face");
  const img = productImage(model, color, view)!;

  return (
    <div className="grid items-center gap-8 lg:grid-cols-[auto_1fr]">
      <div className="relative mx-auto w-full max-w-[22rem]">
        <div className="absolute -inset-4 -z-10 rounded-[2.5rem] bg-gradient-to-br from-lagoon-300/50 to-jeeam-100 blur-2xl" />
        <Image key={img.src} src={img.src} alt={`${MODELS.find((m) => m.key === model)!.label} ${COLOR_LABEL[color]} – ${view === "face" ? "face" : "dos"}`} width={img.w} height={img.h} sizes="352px" className="animate-pop h-auto w-full rounded-2xl border-[6px] border-white bg-white shadow-2xl" />
        <div className="mt-3 flex justify-center gap-2" role="group" aria-label="Vue">
          {(["face", "dos"] as const).map((v) => (
            <button key={v} type="button" onClick={() => setView(v)} className={`btn btn-sm ${view === v ? "bg-ink-800 text-white" : "border border-gray-300 bg-white text-ink-800"}`}>{v === "face" ? "Face" : "Dos"}</button>
          ))}
        </div>
      </div>

      <div>
        <p className="text-sm font-bold uppercase tracking-[.2em] text-jeeam-600">Le vêtement de votre kit</p>
        <h2 className="mt-2 !text-3xl !leading-tight sm:!text-4xl">3 modèles, 4 couleurs</h2>
        <p className="mt-3 max-w-lg text-ink-700/80">Chaque kit contient un vêtement au choix. Au dos : « Jeunes gens, nous sommes forts ! » avec les logos JEEAM et CEVAA.</p>

        <div className="mt-6 flex flex-wrap gap-2" role="tablist" aria-label="Modèle">
          {MODELS.map((m) => (
            <button key={m.key} role="tab" aria-selected={model === m.key} type="button" onClick={() => setModel(m.key)} className={`btn ${model === m.key ? "btn-primary" : "btn-outline"}`}>{m.label}</button>
          ))}
        </div>

        <div className="mt-5 flex flex-wrap gap-3" role="radiogroup" aria-label="Couleur">
          {COLOR_KEYS.map((c) => (
            <button key={c} type="button" role="radio" aria-checked={color === c} onClick={() => setColor(c)} className={`group flex items-center gap-2 rounded-full border-2 bg-white px-3 py-2 text-sm font-semibold shadow-soft transition hover:-translate-y-0.5 ${color === c ? "border-jeeam-600" : "border-transparent"}`}>
              <span className="h-6 w-6 rounded-full ring-1 ring-black/20 transition group-hover:scale-110" style={{ background: COLOR_HEX[c] }} />{COLOR_LABEL[c]}
            </button>
          ))}
        </div>

        <div className="mt-6 grid grid-cols-4 gap-2 sm:max-w-md">
          {COLOR_KEYS.map((c) => {
            const t = productImage(model, c)!;
            return (
              <button key={c} type="button" onClick={() => setColor(c)} aria-label={COLOR_LABEL[c]} className={`overflow-hidden rounded-xl border-2 transition hover:-translate-y-1 ${color === c ? "border-jeeam-600" : "border-transparent opacity-80"}`}>
                <Image src={t.src} alt="" width={t.w} height={t.h} sizes="100px" className="h-auto w-full" />
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
