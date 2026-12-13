import Link from "next/link";
import { db } from "@/lib/db";
import { sha256 } from "@/lib/utils";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { AuthLayout } from "@/components/auth-layout";
import { activateAccount } from "@/actions/auth";

export const metadata = { title: "Activer mon compte" };

export default async function ActivatePage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  const user = token ? await db.user.findUnique({ where: { inviteToken: sha256(token) } }) : null;
  const valid = Boolean(user && user.inviteExpires && user.inviteExpires > new Date());
  return (
    <AuthLayout title="Activer mon compte" subtitle={valid ? `Bonjour ${user!.name}, choisissez votre mot de passe (10 caractères minimum, avec lettres et chiffres).` : undefined}>
      {!valid ? (
        <div className="space-y-4 text-center"><p className="msg-error">Ce lien est invalide ou a expiré.</p><Link href="/login" className="btn-outline">Aller à la connexion</Link></div>
      ) : (
        <ActionForm action={activateAccount} className="space-y-4">
          <input type="hidden" name="token" value={token} />
          <div><label className="label">Mot de passe</label><input name="password" type="password" required minLength={10} autoComplete="new-password" className="input" /></div>
          <div><label className="label">Confirmer le mot de passe</label><input name="confirm" type="password" required minLength={10} autoComplete="new-password" className="input" /></div>
          <SubmitButton className="btn-red w-full !py-3">Enregistrer et continuer</SubmitButton>
        </ActionForm>
      )}
    </AuthLayout>
  );
}
