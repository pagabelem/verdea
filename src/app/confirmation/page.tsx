import Link from "next/link";
import { Wordmark, Kit } from "@/components/brand";
import { Icon } from "@/components/icons";

export const metadata = { title: "Commande enregistrée" };

export default async function ConfirmationPage({ searchParams }: { searchParams: Promise<{ n?: string; c?: string }> }) {
  const { n, c } = await searchParams;
  return (
    <div className="bg-hero grain relative min-h-screen overflow-hidden">
      <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-4"><Wordmark /></div>
      <main className="mx-auto grid max-w-4xl items-center gap-8 px-4 pb-16 pt-4 md:grid-cols-[1.2fr_.8fr]">
        <div className="animate-fade-up rounded-3xl border border-ink-800/5 bg-white/90 p-7 text-center shadow-2xl backdrop-blur sm:p-10 md:text-left">
          <div className="mx-auto flex h-20 w-20 animate-pop items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-lg md:mx-0"><Icon name="check" className="h-10 w-10" strokeWidth={3} /></div>
          <h1 className="mt-6 !text-4xl">Merci, c&apos;est enregistré&nbsp;!</h1>
          {n && (
            <div className="mt-5 inline-block rounded-2xl border-2 border-dashed border-jeeam-500/40 bg-jeeam-50 px-5 py-3">
              <p className="text-[11px] font-bold uppercase tracking-widest text-jeeam-700">Votre numéro de commande</p>
              <p className="font-display text-3xl font-extrabold text-jeeam-600">{n}</p>
            </div>
          )}
          <p className="mt-5 text-ink-700">Votre commande ECO KIT a bien été enregistrée{c ? <> pour la ville de <b>{c}</b></> : ""}. Pour la finaliser, réglez le montant de confirmation auprès de votre président de ville.</p>
          <p className="mt-2 text-sm text-ink-700/70">Conservez ce numéro et rapprochez-vous du président de votre ville pour effectuer le paiement.</p>
          <div className="mt-7 flex flex-wrap justify-center gap-3 md:justify-start"><Link href="/commander" className="btn-red">Passer une autre commande</Link><Link href="/" className="btn-outline">Retour à l&apos;accueil</Link></div>
        </div>
        <div className="hidden md:block"><div className="animate-float [--r:4deg]"><Kit name="tshirt" alt="" sizes="300px" priority /></div></div>
      </main>
    </div>
  );
}
