import Link from "next/link";
export default function NotFound() {
  return (
    <main className="mx-auto max-w-md p-10 text-center">
      <h1>Page introuvable</h1>
      <p className="mt-2 text-gray-600">La page demandée n'existe pas ou vous n'y avez pas accès.</p>
      <Link href="/" className="btn-primary mt-6">Retour à l'accueil</Link>
    </main>
  );
}
