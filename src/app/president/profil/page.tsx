import { requireUser } from "@/lib/auth";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { PhoneInput } from "@/components/phone-input";
import { updateProfile, changePassword } from "@/actions/auth";
import { PageHeader } from "@/components/ui";

export default async function Page({ searchParams }: { searchParams: Promise<{ required?: string }> }) {
  const user = await requireUser(["CITY_PRESIDENT"]);
  const { required } = await searchParams;
  return (
    <div className="mx-auto max-w-xl space-y-5">
      <PageHeader title="Mon profil" />
      {!user.phone && (
        <div className="msg-error"><b>Action requise :</b> ajoutez votre numéro WhatsApp pour accéder à la plateforme. Il permet de vous notifier à chaque commande de vos jeunes{required ? "" : "."}</div>
      )}
      <div className="card">
        <ActionForm action={updateProfile} className="space-y-3">
          <p className="text-sm text-gray-600">E-mail : <b>{user.email}</b> · Ville : <b>{user.city?.name}</b></p>
          <div><label className="label">Nom et prénom</label><input name="name" defaultValue={user.name} required className="input" /></div>
          <div><label className="label">Numéro WhatsApp *</label><PhoneInput name="phone" defaultValue={user.phone ?? ""} required /></div>
          <SubmitButton>Enregistrer</SubmitButton>
        </ActionForm>
      </div>
      <div className="card">
        <h2 className="mb-3">Changer mon mot de passe</h2>
        <ActionForm action={changePassword} className="space-y-3">
          <div><label className="label">Mot de passe actuel</label><input name="current" type="password" required autoComplete="current-password" className="input" /></div>
          <div><label className="label">Nouveau mot de passe</label><input name="password" type="password" required minLength={10} autoComplete="new-password" className="input" /></div>
          <div><label className="label">Confirmer</label><input name="confirm" type="password" required minLength={10} autoComplete="new-password" className="input" /></div>
          <SubmitButton>Modifier</SubmitButton>
        </ActionForm>
      </div>
    </div>
  );
}
