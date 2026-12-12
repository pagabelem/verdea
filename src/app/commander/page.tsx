import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import { getSettings, ordersAreOpen, deadlineDate } from "@/lib/settings";
import { getCatalog } from "@/components/catalog-data";
import { OrderForm } from "@/components/order-form";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Commander mon pack VERDÉA" };

export default async function CommanderPage() {
  const [settings, cities, catalog] = await Promise.all([
    getSettings(),
    db.city.findMany({ where: { active: true }, orderBy: { name: "asc" }, select: { id: true, name: true } }),
    getCatalog(),
  ]);
  const state = ordersAreOpen(settings);
  const dl = deadlineDate(settings);

  return (
    <main className="mx-auto max-w-2xl px-4 py-6">
      <header className="mb-6 text-center">
        <span className="rounded-lg bg-brand-700 px-3 py-1 text-lg font-bold text-white">VERDÉA</span>
        <h1 className="mt-3">Commande des packs</h1>
        <p className="mt-1 text-sm text-gray-600">Projet CEVAA 2026/2027</p>
        {dl && state.open && <p className="mt-2 text-sm text-amber-700">Commandes ouvertes jusqu'au {formatDate(dl)}</p>}
      </header>

      {!state.open ? (
        <div className="card text-center"><p className="font-medium">{state.reason}</p><p className="mt-1 text-sm text-gray-600">Rapprochez-vous du président de votre ville.</p></div>
      ) : cities.length === 0 || catalog.packTypes.length === 0 ? (
        <div className="card text-center"><p>Le formulaire n'est pas encore disponible. Merci de revenir plus tard.</p></div>
      ) : (
        <OrderForm mode="public" cities={cities} catalog={catalog} />
      )}
      <p className="mt-8 text-center text-xs text-gray-500">Président de ville ? <Link href="/login" className="underline">Connexion</Link> · <Link href="/inscription" className="underline">Demander un compte</Link></p>
    </main>
  );
}
