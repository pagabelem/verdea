"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Kit } from "./brand";
import { productImage, isGourde } from "@/lib/visuals";
import { Icon } from "./icons";
import { kitStatus, kindsOf, missingText, KIT_RULE } from "@/lib/kit";

export type PlayProduct = { id: string; name: string; price: number; mandatory: boolean; requiresVariant: boolean };

function useTween(target: number) {
  const [v, setV] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    const start = performance.now(), a = from.current;
    let raf = 0;
    const tick = (t: number) => {
      const k = Math.min(1, (t - start) / 450);
      const val = a + (target - a) * (1 - Math.pow(1 - k, 3));
      setV(val); from.current = val;
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target]);
  return Math.round(v);
}

const fmt = (n: number) => new Intl.NumberFormat("fr-FR").format(n).replace(/[\u202f\u00a0]/g, " ");

/** Démo interactive : composez votre Eco Kit et voyez ce qu'il faudra régler pour confirmer. */
export function PackPlayground({ products, deposit }: { products: PlayProduct[]; deposit: number }) {
  const [qty, setQty] = useState<Record<string, number>>(() => {
    const first = (k: "CARNET" | "STYLO") => products.find((p) => { const ks = kindsOf(p); return ks.length === 1 && ks[0] === k; })?.id;
    const start = new Set([first("CARNET"), first("STYLO")]);
    return Object.fromEntries(products.map((p) => [p.id, p.mandatory || start.has(p.id) ? 1 : 0]));
  });
  const kit = kitStatus(products.map((p) => ({ product: p, quantity: qty[p.id] ?? 0 })));
  const total = products.reduce((s, p) => s + (qty[p.id] ?? 0) * p.price, 0);
  const toPay = Math.min(total, deposit);
  const shownTotal = useTween(total), shownPay = useTween(toPay);
  const pct = total > 0 ? Math.min(100, (toPay / total) * 100) : 0;
  const set = (p: PlayProduct, d: number) => setQty((q) => ({ ...q, [p.id]: Math.max(p.mandatory ? 1 : 0, Math.min(20, (q[p.id] ?? 0) + d)) }));

  return (
    <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
      <div className="grid gap-4 sm:grid-cols-2">
        {products.map((p) => {
          const n = qty[p.id] ?? 0, ks = kindsOf(p), img = productImage(p.name, "noir"), option = isGourde(p.name);
          return (
            <div key={p.id} className={`group relative overflow-hidden rounded-3xl border-2 bg-white p-4 transition duration-300 ${n ? "border-jeeam-500 shadow-glow" : "border-transparent shadow-soft hover:-translate-y-1"}`}>
              {n > 0 && <span className="absolute right-3 top-3 z-10 flex h-7 min-w-7 animate-pop items-center justify-center rounded-full bg-jeeam-600 px-2 text-xs font-bold text-white">×{n}</span>}
              <div className="relative mx-auto flex h-36 items-center justify-center">
                {ks.length === 2 ? (
                  <>
                    <div className="w-[48%] -rotate-6 transition duration-500 group-hover:-translate-x-2 group-hover:-rotate-12"><Kit name="carnet" alt="" className="!h-auto" sizes="150px" /></div>
                    <div className="-ml-4 w-[48%] rotate-6 transition duration-500 group-hover:translate-x-2 group-hover:rotate-12"><Kit name="stylo" alt="" sizes="150px" /></div>
                  </>
                ) : img ? (
                  <Image src={img.src} alt={p.name} width={img.w} height={img.h} sizes="150px" className="h-full w-auto rounded-xl border-4 border-white bg-white shadow-lg transition duration-500 group-hover:scale-110 group-hover:-rotate-3" />
                ) : null}
              </div>
              <div className="mt-3 flex items-end justify-between gap-2">
                <div><p className="font-display text-lg font-bold leading-tight">{p.name}</p><p className="text-sm font-semibold text-jeeam-600">{fmt(p.price)} MAD</p>{p.mandatory && <p className="text-[11px] text-ink-700/60">Toujours inclus</p>}{option && <p className="text-[11px] font-semibold text-lagoon-700">Option</p>}</div>
                <div className="flex items-center gap-1 rounded-full bg-cream-100 p-1">
                  <button type="button" aria-label={`Retirer ${p.name}`} onClick={() => set(p, -1)} className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-lg font-bold shadow transition hover:bg-jeeam-50 active:scale-90">−</button>
                  <span className="w-6 text-center text-sm font-bold tabular-nums">{n}</span>
                  <button type="button" aria-label={`Ajouter ${p.name}`} onClick={() => set(p, 1)} className="flex h-8 w-8 items-center justify-center rounded-full bg-jeeam-600 text-lg font-bold text-white shadow transition hover:bg-jeeam-700 active:scale-90">+</button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <aside className="bg-night grain relative h-fit overflow-hidden rounded-3xl p-6 text-white shadow-2xl lg:sticky lg:top-24">
        <p className="text-xs font-bold uppercase tracking-[.2em] text-lagoon-300">Votre Eco Kit</p>
        <p className="mt-2 font-display text-5xl font-extrabold tabular-nums">{fmt(shownTotal)}<span className="ml-1 text-xl font-semibold text-white/70">MAD</span></p>
        <p className="text-sm text-white/60">Total de votre commande</p>
        <div className="mt-5 rounded-2xl bg-white/10 p-4 backdrop-blur">
          <p className="text-xs text-white/70">À régler à votre président pour confirmer</p>
          <p className="mt-1 font-display text-3xl font-bold tabular-nums text-lagoon-300">{fmt(shownPay)} MAD</p>
          <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-white/15"><div className="h-full rounded-full bg-gradient-to-r from-lagoon-400 to-jeeam-500 transition-all duration-700" style={{ width: `${pct}%` }} /></div>
          <p className="mt-2 text-xs text-white/70">{total > deposit ? `Dès ${fmt(deposit)} MAD versés, votre commande est confirmée. Le solde (${fmt(total - deposit)} MAD) se règle ensuite avec lui/elle.` : total > 0 ? "Votre total est inférieur au montant de confirmation : vous réglez le prix réel." : "Ajoutez un produit pour voir le calcul."}</p>
        </div>
        <div className={`mt-4 rounded-2xl p-3 text-xs ${kit.ok ? "bg-brand-500/20 text-brand-100" : "bg-amber-400/20 text-amber-100"}`} aria-live="polite">
          <ul className="flex flex-wrap gap-1.5 font-semibold">
            {([["Carnet", kit.carnet], ["Stylo", kit.stylo], ["Vêtement", kit.textile]] as const).map(([l, n]) => (
              <li key={l} className={`rounded-full px-2.5 py-1 ${n > 0 ? "bg-white/90 text-brand-800" : "bg-white/10 text-white/80 ring-1 ring-white/30"}`}>{n > 0 ? "✓" : "✗"} {l} × {n}</li>
            ))}
          </ul>
          <p className="mt-2">{kit.ok ? "Kit complet ✓" : `${KIT_RULE} ${missingText(kit.missing)}`}</p>
        </div>
        <Link href="/commander" className="btn-red btn-lg mt-5 w-full">Commander maintenant <Icon name="arrow" className="h-5 w-5" /></Link>
      </aside>
    </div>
  );
}
