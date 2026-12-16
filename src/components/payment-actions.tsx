"use client";

import { ActionForm, SubmitButton } from "./action-form";
import { recordPayment, cancelPayment } from "@/actions/payments";
import { cancelOrder, presidentValidateOrder, nationalValidateOrder, nationalRejectOrder, markDelivered } from "@/actions/orders";

export function PaymentForm({ orderId, methods, remaining }: { orderId: string; methods: { id: string; name: string }[]; remaining?: number }) {
  const today = new Date().toISOString().slice(0, 10);
  return (
    <ActionForm action={recordPayment} className="space-y-3">
      <input type="hidden" name="orderId" value={orderId} />
      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <label className="label">Montant reçu (MAD) *</label>
          <input name="amount" type="number" step="0.01" min="0.01" inputMode="decimal" required className="input" placeholder={remaining ? `Reste : ${remaining}` : undefined} />
        </div>
        <div>
          <label className="label">Mode de paiement *</label>
          <select name="methodId" required className="input" defaultValue="">
            <option value="" disabled>Choisir…</option>
            {methods.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
        </div>
        <div>
          <label className="label">Date de réception *</label>
          <input name="paidAt" type="date" max={today} defaultValue={today} required className="input" />
        </div>
        <div>
          <label className="label">Référence (facultatif)</label>
          <input name="reference" className="input" maxLength={100} />
        </div>
        <div className="sm:col-span-2">
          <label className="label">Lien du justificatif (facultatif)</label>
          <input name="proofUrl" type="url" placeholder="https://…" className="input" />
        </div>
      </div>
      <SubmitButton>Enregistrer l&apos;argent reçu</SubmitButton>
    </ActionForm>
  );
}

export function CancelPaymentForm({ paymentId }: { paymentId: string }) {
  return (
    <ActionForm action={cancelPayment} className="flex flex-col gap-1 sm:flex-row">
      <input type="hidden" name="paymentId" value={paymentId} />
      <input name="comment" className="input !py-1.5 text-xs" placeholder="Motif de l'annulation *" required minLength={3} />
      <SubmitButton className="btn-outline btn-sm" pendingText="…">Annuler</SubmitButton>
    </ActionForm>
  );
}

export function CancelOrderForm({ orderId }: { orderId: string }) {
  return (
    <ActionForm action={cancelOrder} className="space-y-2">
      <input type="hidden" name="orderId" value={orderId} />
      <label className="label">Motif de l&apos;annulation *</label>
      <input name="reason" required minLength={3} maxLength={300} className="input" />
      <SubmitButton className="btn-danger btn-sm">Annuler la commande</SubmitButton>
    </ActionForm>
  );
}

const REJECT_PRESETS = ["Rupture de stock", "Paiement non reçu / insuffisant", "Informations incorrectes", "Produit indisponible dans cette taille ou couleur", "Autre"];

/** Boutons d'étape : validation président, validation nationale, rejet avec motif, livraison. */
export function PresidentValidate({ orderId }: { orderId: string }) {
  return (
    <ActionForm action={presidentValidateOrder}>
      <input type="hidden" name="orderId" value={orderId} />
      <SubmitButton className="btn-primary">✓ J&apos;ai encaissé : valider la commande de mon jeune</SubmitButton>
    </ActionForm>
  );
}

export function NationalValidate({ orderId }: { orderId: string }) {
  return (
    <ActionForm action={nationalValidateOrder}>
      <input type="hidden" name="orderId" value={orderId} />
      <SubmitButton className="btn-primary">✓ Valider définitivement</SubmitButton>
    </ActionForm>
  );
}

export function NationalReject({ orderId }: { orderId: string }) {
  return (
    <ActionForm action={nationalRejectOrder} className="space-y-2">
      <input type="hidden" name="orderId" value={orderId} />
      <label className="label">Raison du rejet * <span className="font-normal text-gray-500">(envoyée au jeune et à son président)</span></label>
      <select name="preset" className="input" defaultValue={REJECT_PRESETS[0]}>{REJECT_PRESETS.map((p) => <option key={p}>{p}</option>)}</select>
      <input name="reason" className="input" placeholder="Précisions (ex. : produit épuisé en taille L)" maxLength={250} />
      <SubmitButton className="btn-danger btn-sm">Rejeter et notifier</SubmitButton>
    </ActionForm>
  );
}

export function DeliverButton({ orderId }: { orderId: string }) {
  return (
    <ActionForm action={markDelivered}>
      <input type="hidden" name="orderId" value={orderId} />
      <SubmitButton className="btn-primary">📦 Marquer comme livrée (auprès du président)</SubmitButton>
    </ActionForm>
  );
}
