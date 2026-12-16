"use client";

import { useRef, useState } from "react";
import { ActionForm, SubmitButton } from "./action-form";
import { sendBroadcast } from "@/actions/communication";
import { renderTemplate, waLink, TEMPLATE_VARS } from "@/lib/messages";

export type Recipient = { id: string; name: string; phone: string | null; cityId: string; cityName: string; pending: number };

const DEFAULT = "Bonjour {prenom},\n\nPetit point ECO KIT pour la ville de {ville} : {en_attente} commande(s) attendent encore d'être finalisées. Merci de relancer vos jeunes et de valider les commandes encaissées.\n\nMerci pour votre engagement !";

/** Message commun personnalisable : {nom}, {prenom}, {ville}, {en_attente}. */
export function BroadcastComposer({ recipients, cities }: { recipients: Recipient[]; cities: { id: string; name: string }[] }) {
  const [text, setText] = useState(DEFAULT);
  const [cityId, setCityId] = useState("");
  const ref = useRef<HTMLTextAreaElement>(null);
  const targets = recipients.filter((r) => !cityId || r.cityId === cityId);
  const vars = (r: Recipient) => ({ nom: r.name, prenom: r.name.split(/\s+/)[0], ville: r.cityName, en_attente: r.pending });
  const insert = (v: string) => {
    const el = ref.current;
    const at = el?.selectionStart ?? text.length;
    const end = el?.selectionEnd ?? at;
    setText(text.slice(0, at) + `{${v}}` + text.slice(end));
    setTimeout(() => { el?.focus(); el?.setSelectionRange(at + v.length + 2, at + v.length + 2); }, 0);
  };

  return (
    <div className="grid gap-5 lg:grid-cols-[1.1fr_.9fr]">
      <ActionForm action={sendBroadcast} className="card space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <div><label className="label">Objet</label><input name="subject" className="input" defaultValue="Message de l'équipe nationale ECO KIT" /></div>
          <div>
            <label className="label">Destinataires</label>
            <select name="cityId" className="input" value={cityId} onChange={(e) => setCityId(e.target.value)}>
              <option value="">Tous les présidents ({recipients.length})</option>
              {cities.map((c) => <option key={c.id} value={c.id}>Ville de {c.name}</option>)}
            </select>
          </div>
        </div>
        <div>
          <label className="label" htmlFor="message">Votre message</label>
          <textarea id="message" name="message" ref={ref} rows={9} value={text} onChange={(e) => setText(e.target.value)} className="input font-mono text-[13px] leading-relaxed" required />
          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
            <span className="text-gray-500">Insérer :</span>
            {TEMPLATE_VARS.map((v) => <button key={v} type="button" onClick={() => insert(v)} className="rounded-full bg-lagoon-100 px-2.5 py-1 font-mono font-semibold text-lagoon-700 transition hover:bg-lagoon-300">{`{${v}}`}</button>)}
          </div>
        </div>
        <SubmitButton className="btn-red">Envoyer à {targets.length} président(s) – plateforme + e-mail</SubmitButton>
        <p className="text-xs text-gray-500">Chaque président reçoit sa version personnalisée en notification et par e-mail. Pour WhatsApp, utilisez les boutons à droite (un clic par président).</p>
      </ActionForm>

      <div className="card">
        <h2 className="mb-3">Aperçu et envoi WhatsApp</h2>
        {targets.length === 0 ? <p className="text-sm text-gray-500">Aucun président dans cette sélection.</p> : (
          <ul className="max-h-[34rem] space-y-3 overflow-y-auto pr-1">
            {targets.map((r) => {
              const msg = renderTemplate(text, vars(r));
              return (
                <li key={r.id} className="rounded-2xl border border-ink-800/10 bg-[#e7f7ec] p-3">
                  <div className="mb-1 flex items-center justify-between gap-2 text-xs font-semibold text-ink-700"><span>{r.name} · {r.cityName}</span>
                    {r.phone ? <a href={waLink(r.phone, msg)} target="_blank" rel="noopener noreferrer" className="btn btn-sm bg-[#25D366] text-white hover:brightness-105">WhatsApp</a> : <span className="text-red-600">pas de numéro</span>}
                  </div>
                  <p className="whitespace-pre-line text-[13px] text-ink-800">{msg}</p>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
