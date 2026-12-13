import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser, homeFor } from "@/lib/auth";
import { AuthLayout } from "@/components/auth-layout";
import { LoginForm } from "@/components/auth-forms";

export const metadata = { title: "Connexion" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; activated?: string; e?: string }> }) {
  const user = await getCurrentUser();
  if (user) redirect(homeFor(user.role));
  const sp = await searchParams;
  return (
    <AuthLayout
      title="Connexion"
      subtitle="Espace réservé aux présidents de ville et à l'équipe nationale."
      footer={<>Pas encore de compte ? <Link className="font-semibold text-jeeam-600 hover:underline" href="/inscription">Créer un compte</Link> · <Link className="font-semibold text-jeeam-600 hover:underline" href="/commander">Commander un pack</Link></>}
    >
      {sp.activated && <p className="msg-ok mb-4">Mot de passe enregistré. Vous pouvez vous connecter.</p>}
      {sp.e === "nocity" && <p className="msg-error mb-4">Aucune ville n&apos;est associée à votre compte. Contactez le responsable national.</p>}
      <LoginForm next={sp.next} />
      <p className="mt-5 text-center text-xs text-ink-700/60">Mot de passe oublié ? Demandez au responsable national de vous renvoyer un lien d&apos;activation.</p>
    </AuthLayout>
  );
}
