import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import { getSettings, ordersAreOpen, deadlineDate } from "@/lib/settings";
import { getCatalog } from "@/components/catalog-data";
import { OrderForm } from "@/components/order-form";
import { Wordmark, Kit, Logo } from "@/components/brand";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Commander mon Eco Kit" };

export default async function CommanderPage() {
  const [settings, cities, catalog] = await Promise.all([
    getSettings(),
    db.city.findMany({ where: { active: true }, orderBy: { name: "asc" }, select: { id: true, name: true } }),
    getCatalog(),
  ]);
  const state = ordersAreOpen(settings);
  const dl = deadlineDate(settings);

  return (
    <div className="bg-hero min-h-screen">
      <header className="border-b border-ink-800/5 bg-cream-50/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3">
          <Wordmark />
          <div className="flex items-center gap-2"><Link href="/" className="btn-outline btn-sm">Accueil</Link><Link href="/login" className="btn-outline btn-sm">Connexion</Link></div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 pb-16 pt-8">
        <section className="animate-fade-up relative mb-8 overflow-hidden rounded-3xl bg-night p-6 text-white shadow-2xl sm:p-9">
          <div className="grid items-center gap-6 sm:grid-cols-[1fr_auto]">
            <div>
              <p className="text-xs font-bold uppercase tracking-[.2em] text-lagoon-300">Projet CEVAA 2026/2027</p>
              <h1 className="mt-2 !text-3xl !text-white sm:!text-4xl">Commandez votre <span className="italic text-lagoon-300">Eco Kit</span></h1>
              <p className="mt-3 max-w-lg text-sm text-white/75">Choisissez votre ville, composez votre commande, vérifiez, validez, puis finalisez auprès de votre président. Le carnet et le stylo vont ensemble ; ajoutez si vous voulez un polo, un t-shirt ou un pull.</p>
              {dl && state.open && <p className="mt-4 inline-block rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur">⏳ Commandes ouvertes jusqu&apos;au {formatDate(dl)}</p>}
            </div>
            <div className="hidden w-44 sm:block"><div className="relative"><div className="w-full [transform:rotate(4deg)]"><Kit name="carnet" alt="" priority sizes="180px" /></div><div className="absolute -bottom-3 -left-6 flex h-16 w-16 items-center justify-center rounded-full bg-white p-2 shadow-xl"><Logo className="h-full w-auto" /></div></div></div>
          </div>
        </section>

        <div className="mx-auto max-w-2xl">
          {!state.open ? (
            <div className="card py-10 text-center"><p className="font-display text-2xl font-bold">{state.reason}</p><p className="mt-2 text-sm text-ink-700/70">Rapprochez-vous du président de votre ville.</p><Link href="/" className="btn-outline mt-6">Retour à l&apos;accueil</Link></div>
          ) : cities.length === 0 || catalog.packTypes.length === 0 ? (
            <div className="card text-center"><p>Le formulaire n&apos;est pas encore disponible. Merci de revenir plus tard.</p></div>
          ) : (
            <OrderForm mode="public" cities={cities} catalog={catalog} />
          )}
        </div>
        <p className="mt-10 text-center text-xs text-ink-700/60">Président de ville ? <Link href="/login" className="font-semibold underline">Connexion</Link> · <Link href="/inscription" className="font-semibold underline">Créer un compte</Link></p>
      </main>
    </div>
  );
}
