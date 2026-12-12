import Link from "next/link";
import { db } from "@/lib/db";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { requestPresidentAccount } from "@/actions/auth";

export default async function InscriptionPage() {
  const cities = await db.city.findMany({ where: { active: true }, orderBy: { name: "asc" } });
  return (
    <main className="mx-auto max-w-md px-4 py-10">
      <h1 className="mb-1">Demande de compte président</h1>
      <p className="mb-5 text-sm text-gray-600">Votre demande sera examinée par le responsable national. Vous recevrez un e-mail après décision.</p>
      <div className="card">
        <ActionForm action={requestPresidentAccount} className="space-y-4">
          {(state) => (
            <>
              <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden"><input name="website" tabIndex={-1} autoComplete="off" /></div>
              <div><label className="label">Nom et prénom *</label><input name="name" required className="input" defaultValue={state?.fields?.name} /></div>
              <div><label className="label">Adresse e-mail *</label><input name="email" type="email" required className="input" defaultValue={state?.fields?.email} /></div>
              <div><label className="label">Téléphone *</label><input name="phone" type="tel" required className="input" defaultValue={state?.fields?.phone} /></div>
              <div>
                <label className="label">Ville *</label>
                <select name="cityId" required className="input" defaultValue=""><option value="" disabled>Choisir…</option>{cities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
              </div>
              <SubmitButton className="btn-primary w-full">Envoyer ma demande</SubmitButton>
            </>
          )}
        </ActionForm>
      </div>
      <p className="mt-4 text-center text-sm"><Link className="underline" href="/login">← Retour à la connexion</Link></p>
    </main>
  );
}
