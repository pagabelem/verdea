import Link from "next/link";
import { db } from "@/lib/db";
import { sha256 } from "@/lib/utils";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { activateAccount } from "@/actions/auth";

export default async function ActivatePage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  const user = token ? await db.user.findUnique({ where: { inviteToken: sha256(token) } }) : null;
  const valid = Boolean(user && user.inviteExpires && user.inviteExpires > new Date());
  return (
    <main className="mx-auto max-w-sm px-4 py-12">
      <h1 className="mb-4 text-center">Activer mon compte</h1>
      {!valid ? (
        <div className="card text-center"><p>Ce lien est invalide ou a expiré.</p><Link href="/login" className="btn-outline mt-4">Connexion</Link></div>
      ) : (
        <div className="card">
          <p className="mb-4 text-sm text-gray-600">Bonjour <b>{user!.name}</b>, choisissez votre mot de passe (10 caractères minimum, avec lettres et chiffres).</p>
          <ActionForm action={activateAccount} className="space-y-4">
            <input type="hidden" name="token" value={token} />
            <div><label className="label">Mot de passe</label><input name="password" type="password" required minLength={10} autoComplete="new-password" className="input" /></div>
            <div><label className="label">Confirmer</label><input name="confirm" type="password" required minLength={10} autoComplete="new-password" className="input" /></div>
            <SubmitButton className="btn-primary w-full">Enregistrer</SubmitButton>
          </ActionForm>
        </div>
      )}
    </main>
  );
}
