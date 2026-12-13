import Link from "next/link";
import { Logo } from "@/components/brand";

export default function NotFound() {
  return (
    <main className="bg-hero flex min-h-screen flex-col items-center justify-center px-4 text-center">
      <Logo className="h-28 w-auto animate-float" />
      <h1 className="mt-6 !text-5xl">Page introuvable</h1>
      <p className="mt-2 text-ink-700/70">La page demandée n&apos;existe pas ou vous n&apos;y avez pas accès.</p>
      <Link href="/" className="btn-red mt-6">Retour à l&apos;accueil</Link>
    </main>
  );
}
