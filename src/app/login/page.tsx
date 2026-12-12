import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser, homeFor } from "@/lib/auth";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { login } from "@/actions/auth";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; activated?: string; e?: string }> }) {
  const user = await getCurrentUser();
  if (user) redirect(homeFor(user.role));
  const sp = await searchParams;
  return (
    <main className="mx-auto max-w-sm px-4 py-12">
      <div className="mb-6 text-center"><span className="rounded-lg bg-brand-700 px-3 py-1 text-lg font-bold text-white">VERDÉA</span><h1 className="mt-3">Connexion</h1></div>
      {sp.activated && <p className="msg-ok mb-3">Mot de passe enregistré. Vous pouvez vous connecter.</p>}
      {sp.e === "nocity" && <p className="msg-error mb-3">Aucune ville n'est associée à votre compte. Contactez le responsable national.</p>}
      <div className="card">
        <ActionForm action={login} className="space-y-4">
          {(state) => (
            <>
              <input type="hidden" name="next" value={sp.next ?? ""} />
              <div><label className="label" htmlFor="email">Adresse e-mail</label><input id="email" name="email" type="email" required autoComplete="username" className="input" defaultValue={state?.fields?.email} /></div>
              <div><label className="label" htmlFor="password">Mot de passe</label><input id="password" name="password" type="password" required autoComplete="current-password" className="input" /></div>
              <SubmitButton className="btn-primary w-full">Se connecter</SubmitButton>
            </>
          )}
        </ActionForm>
      </div>
      <p className="mt-4 text-center text-sm text-gray-600">Pas encore de compte ? <Link className="underline" href="/inscription">Faire une demande</Link></p>
      <p className="mt-2 text-center text-xs text-gray-500">Mot de passe oublié ? Demandez au responsable national de vous renvoyer un lien d'activation.</p>
    </main>
  );
}
