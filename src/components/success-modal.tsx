"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import type { OrderSuccess } from "@/actions/orders";
import { mad, waLink, BRAND } from "@/lib/messages";
import { Icon } from "./icons";

const COLORS = ["#b02030", "#4cc7c9", "#16a34a", "#f59e0b", "#1d4ed8", "#ffffff"];

function Confetti() {
  // Positions déterministes (pas d'aléatoire pendant le rendu → pas d'écart serveur/client)
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {Array.from({ length: 36 }).map((_, i) => (
        <span
          key={i}
          className="absolute top-0 block h-3 w-2 rounded-[2px] opacity-0"
          style={{ left: `${(i * 97) % 100}%`, background: COLORS[i % COLORS.length], animation: `confetti ${2.6 + (i % 5) * 0.35}s ${(i % 9) * 0.12}s ease-out forwards`, transform: `rotate(${i * 31}deg)` }}
        />
      ))}
    </div>
  );
}

/** Fenêtre affichée au jeune après sa commande : à qui payer et combien. */
export function OrderSuccessModal({ data, email }: { data: OrderSuccess; email: string }) {
  const router = useRouter();
  const partial = data.total > data.toPay;
  const close = () => router.push("/");

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, []);

  const hello = (name: string) =>
    `Bonjour ${name}, c'est ${data.customerName}. Je viens de passer la commande ${data.orderNumber} (${BRAND}, ville de ${data.cityName}) et je souhaite régler ${mad(data.toPay)}.`;

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="ok-title" className="fixed inset-0 z-[100] flex items-end justify-center bg-ink-900/70 p-3 backdrop-blur-sm sm:items-center">
      <div className="animate-pop relative max-h-[94vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl sm:p-8">
        <Confetti />
        <div className="relative">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-lg"><Icon name="check" className="h-9 w-9" strokeWidth={3} /></div>
          <h2 id="ok-title" className="mt-4 text-center !text-2xl">Commande enregistrée&nbsp;!</h2>
          <div className="mx-auto mt-3 w-fit rounded-2xl border-2 border-dashed border-jeeam-500/40 bg-jeeam-50 px-5 py-2 text-center">
            <p className="text-[10px] font-bold uppercase tracking-widest text-jeeam-700">Numéro de commande</p>
            <p className="font-display text-2xl font-extrabold text-jeeam-600">{data.orderNumber}</p>
          </div>

          <div className="mt-5 rounded-2xl bg-lagoon-50 p-4 text-sm leading-relaxed text-ink-800">
            <p className="font-semibold">Dernière étape : finalisez votre commande</p>
            {data.presidents.length ? (
              <p className="mt-1">
                Rapprochez-vous de {data.presidents.length > 1 ? "votre président ou présidente de ville" : "votre président(e) de ville"} :{" "}
                <b>{data.presidents.map((p) => p.name).join(" ou ")}</b> ({data.cityName}).
              </p>
            ) : (
              <p className="mt-1">Rapprochez-vous du responsable de votre ville ({data.cityName}).</p>
            )}
            <p className="mt-3 rounded-xl bg-white p-3 text-center">
              Montant à régler : <span className="font-display text-2xl font-extrabold text-jeeam-600">{mad(data.toPay)}</span>
            </p>
            <p className="mt-2 text-xs text-ink-700/80">
              {partial
                ? `Ce versement de ${mad(data.deposit)} sert uniquement à confirmer votre commande. Le total est de ${mad(data.total)} : le solde se règle ensuite auprès de votre président.`
                : `C'est le montant total de votre commande (inférieur à ${mad(data.deposit)}).`}
            </p>
          </div>

          {data.presidents.some((p) => p.phone) && (
            <div className="mt-4 space-y-2">
              {data.presidents.filter((p) => p.phone).map((p) => (
                <a key={p.name} href={waLink(p.phone, hello(p.name))} target="_blank" rel="noopener noreferrer" className="btn w-full bg-[#25D366] text-white shadow-md hover:-translate-y-0.5 hover:brightness-105">
                  <Icon name="mail" className="h-4 w-4" />Écrire à {p.name} sur WhatsApp
                </a>
              ))}
            </div>
          )}

          <p className="mt-4 text-center text-xs text-ink-700/70">Un récapitulatif a aussi été envoyé à <b>{email}</b>. Vous serez prévenu(e) par e-mail à chaque étape (validation, livraison).</p>
          <button onClick={close} className="btn-red mt-5 w-full !py-3">J&apos;ai compris</button>
        </div>
      </div>
    </div>
  );
}
