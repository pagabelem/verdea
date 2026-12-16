"use client";

import { useActionState } from "react";
import { SubmitButton } from "./action-form";
import { PhoneInput } from "./phone-input";
import { login, requestPresidentAccount } from "@/actions/auth";

// Composants clients dédiés : ils lisent l'état du formulaire eux-mêmes (aucune fonction passée par un composant serveur)
// et conservent les valeurs saisies en cas d'erreur.

function Feedback({ state }: { state: { error?: string; ok?: string } | null }) {
  return (
    <>
      {state?.error && <p className="msg-error" role="alert">{state.error}</p>}
      {state?.ok && <p className="msg-ok" role="status">{state.ok}</p>}
    </>
  );
}

export function LoginForm({ next }: { next?: string }) {
  const [state, action] = useActionState(login, null);
  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="next" value={next ?? ""} />
      <div>
        <label className="label" htmlFor="email">Adresse e-mail</label>
        <input id="email" name="email" type="email" required autoComplete="username" className="input" defaultValue={state?.fields?.email} placeholder="vous@exemple.com" />
      </div>
      <div>
        <label className="label" htmlFor="password">Mot de passe</label>
        <input id="password" name="password" type="password" required autoComplete="current-password" className="input" placeholder="••••••••••" />
      </div>
      <Feedback state={state} />
      <SubmitButton className="btn-red w-full !py-3">Se connecter</SubmitButton>
    </form>
  );
}

export function RequestAccountForm({ cities }: { cities: { id: string; name: string }[] }) {
  const [state, action] = useActionState(requestPresidentAccount, null);
  if (state?.ok) {
    return (
      <div className="space-y-4 text-center">
        <div className="mx-auto flex h-16 w-16 animate-pop items-center justify-center rounded-full bg-brand-100 text-3xl text-brand-700">✓</div>
        <p className="msg-ok">{state.ok}</p>
      </div>
    );
  }
  return (
    <form action={action} className="space-y-4">
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden"><input name="website" tabIndex={-1} autoComplete="off" /></div>
      <div><label className="label">Nom et prénom *</label><input name="name" required autoComplete="name" className="input" defaultValue={state?.fields?.name} /></div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="label">Adresse e-mail *</label><input name="email" type="email" required autoComplete="email" className="input" defaultValue={state?.fields?.email} /></div>
        <div><label className="label">Numéro WhatsApp *</label><PhoneInput name="phone" required defaultValue={state?.fields?.phone} /></div>
      </div>
      <div>
        <label className="label">Ville *</label>
        <select name="cityId" required className="input" defaultValue=""><option value="" disabled>Choisir votre ville…</option>{cities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
      </div>
      <Feedback state={state} />
      <SubmitButton className="btn-red w-full !py-3">Envoyer ma demande</SubmitButton>
    </form>
  );
}
