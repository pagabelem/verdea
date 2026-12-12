import Link from "next/link";

export default async function ConfirmationPage({ searchParams }: { searchParams: Promise<{ n?: string; c?: string }> }) {
  const { n, c } = await searchParams;
  return (
    <main className="mx-auto max-w-lg px-4 py-10">
      <div className="card space-y-3 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-brand-100 text-2xl text-brand-700">✓</div>
        <h1>Commande enregistrée</h1>
        {n && <p className="text-lg font-bold text-brand-700">{n}</p>}
        <p className="text-gray-700">
          Votre commande VERDÉA a bien été enregistrée{c ? ` pour la ville de ${c}` : ""}. Votre commande sera prise en compte après vérification et validation du paiement.
        </p>
        <p className="text-sm text-gray-500">Conservez votre numéro de commande et rapprochez-vous du président de votre ville pour le paiement.</p>
        <Link href="/commander" className="btn-outline">Passer une autre commande</Link>
      </div>
    </main>
  );
}
