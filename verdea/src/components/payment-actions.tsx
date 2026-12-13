"use client";

import { ActionForm, SubmitButton } from "./action-form";
import { confirmPayment, rejectPayment, recordPayment } from "@/actions/payments";
import { cancelOrder } from "@/actions/orders";

/** Boutons de validation nationale (confirmer / rejeter avec commentaire). */
export function PaymentDecision({ paymentId }: { paymentId: string }) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
      <ActionForm action={confirmPayment}>
        <input type="hidden" name="paymentId" value={paymentId} />
        <input type="hidden" name="comment" value="" />
        <SubmitButton className="btn-primary btn-sm" pendingText="…">Confirmer</SubmitButton>
      </ActionForm>
      <ActionForm action={rejectPayment} className="flex flex-col gap-1 sm:flex-row">
        <input type="hidden" name="paymentId" value={paymentId} />
        <input name="comment" className="input !py-1.5 text-xs" placeholder="Motif du rejet *" required minLength={3} />
        <SubmitButton className="btn-danger btn-sm" pendingText="…">Rejeter</SubmitButton>
      </ActionForm>
    </div>
  );
}

export function PaymentForm({ orderId, methods }: { orderId: string; methods: { id: string; name: string }[] }) {
  const today = new Date().toISOString().slice(0, 10);
  return (
    <ActionForm action={recordPayment} className="space-y-3">
      <input type="hidden" name="orderId" value={orderId} />
      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <label className="label">Montant (MAD) *</label>
          <input name="amount" type="number" step="0.01" min="0.01" inputMode="decimal" required className="input" />
        </div>
        <div>
          <label className="label">Mode de paiement *</label>
          <select name="methodId" required className="input" defaultValue="">
            <option value="" disabled>Choisir…</option>
            {methods.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
        </div>
        <div>
          <label className="label">Date du paiement *</label>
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
      <SubmitButton>Enregistrer le paiement</SubmitButton>
      <p className="text-xs text-gray-500">Le paiement sera en attente jusqu'à la validation nationale.</p>
    </ActionForm>
  );
}

export function CancelOrderForm({ orderId }: { orderId: string }) {
  return (
    <ActionForm action={cancelOrder} className="space-y-2">
      <input type="hidden" name="orderId" value={orderId} />
      <label className="label">Motif de l'annulation *</label>
      <input name="reason" required minLength={3} maxLength={300} className="input" />
      <SubmitButton className="btn-danger btn-sm">Annuler la commande</SubmitButton>
    </ActionForm>
  );
}
