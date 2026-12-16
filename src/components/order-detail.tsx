import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import type { AuthUser } from "@/lib/auth";
import { isNational } from "@/lib/auth";
import { finance, num } from "@/lib/finance";
import { getSettings, depositOf } from "@/lib/settings";
import { ACTION_LABEL } from "@/lib/audit";
import { formatDate, formatMAD, ORIGIN_LABEL, cn } from "@/lib/utils";
import { waLink, msgOrderReceived, msgValidated, msgRejected, msgDelivered, msgReminderYouth, type OrderMsg } from "@/lib/messages";
import { OrderBadge, FinanceBadge, TableWrap } from "./ui";
import { OrderForm } from "./order-form";
import { Icon } from "./icons";
import { PaymentForm, CancelPaymentForm, CancelOrderForm, PresidentValidate, NationalValidate, NationalReject, DeliverButton } from "./payment-actions";
import { getCatalog } from "./catalog-data";

const FLOW = [
  { key: "PENDING_PAYMENT", label: "Commande" },
  { key: "PRESIDENT_VALIDATED", label: "Validée président" },
  { key: "VALIDATED", label: "Validée nationale" },
  { key: "DELIVERED", label: "Livrée" },
];

function Wa({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="btn btn-sm bg-[#25D366] text-white shadow hover:-translate-y-0.5 hover:brightness-105">
      {children}
    </a>
  );
}

export async function OrderDetail({ id, user }: { id: string; user: AuthUser }) {
  const order = await db.order.findUnique({
    where: { id },
    include: {
      city: true, createdBy: true,
      items: { include: { packType: true, color: true, size: true } },
      payments: { include: { method: true, recordedBy: true, validatedBy: true }, orderBy: { createdAt: "desc" } },
    },
  });
  // Isolation par ville : même en bricolant l'URL, un président ne voit que sa ville.
  if (!order || (user.role === "CITY_PRESIDENT" && order.cityId !== user.cityId)) notFound();

  const [logs, methods, catalog, presidents, settings] = await Promise.all([
    db.auditLog.findMany({ where: { orderId: id }, include: { user: true }, orderBy: { createdAt: "desc" } }),
    db.paymentMethod.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } }),
    getCatalog(),
    db.user.findMany({ where: { role: "CITY_PRESIDENT", cityId: order.cityId, active: true }, select: { name: true, phone: true } }),
    getSettings(),
  ]);
  const deposit = depositOf(settings);
  const f = finance(order, deposit);
  const national = isNational(user.role);
  const st = order.status;
  const msg: OrderMsg = { orderNumber: order.orderNumber, customerName: order.customerName, cityName: order.city.name, total: f.total, toPay: f.toPay, deposit, presidents };

  const canPay = ["PENDING_PAYMENT", "PRESIDENT_VALIDATED", "VALIDATED"].includes(st);
  const canEdit = user.role === "CITY_PRESIDENT" ? st === "PENDING_PAYMENT" : ["PENDING_PAYMENT", "PRESIDENT_VALIDATED", "VALIDATED"].includes(st);
  const hasConfirmed = order.payments.some((p) => p.status === "CONFIRMED");
  const canCancel = user.role === "CITY_PRESIDENT" ? st === "PENDING_PAYMENT" && !hasConfirmed : !["CANCELLED", "DELIVERED"].includes(st);

  // Messages WhatsApp prêts à envoyer (un clic, depuis votre propre WhatsApp)
  const youthMsgs: { label: string; text: string }[] = [];
  if (st === "PENDING_PAYMENT") youthMsgs.push({ label: "Rappel de paiement", text: msgReminderYouth(msg) });
  youthMsgs.push({ label: "Récapitulatif de commande", text: msgOrderReceived(msg) });
  if (st === "VALIDATED" || st === "PRESIDENT_VALIDATED") youthMsgs.push({ label: "Commande validée", text: msgValidated(msg) });
  if (st === "REJECTED") youthMsgs.push({ label: "Commande rejetée + motif", text: msgRejected(msg, order.rejectReason ?? "") });
  if (st === "DELIVERED") youthMsgs.push({ label: "Commande livrée", text: msgDelivered(msg) });

  const stepIdx = FLOW.findIndex((x) => x.key === st);
  const stopped = ["REJECTED", "CANCELLED"].includes(st);

  const extra = {
    packTypes: order.items.filter((i) => !catalog.packTypes.some((p) => p.id === i.packTypeId)).map((i) => ({ id: i.packTypeId, name: i.packType.name, price: num(i.unitPrice), requiresVariant: i.packType.requiresVariant, mandatory: false })),
    colors: order.items.filter((i) => i.colorId && !catalog.colors.some((c) => c.id === i.colorId)).map((i) => ({ id: i.colorId!, name: i.color!.name })),
    sizes: order.items.filter((i) => i.sizeId && !catalog.sizes.some((s) => s.id === i.sizeId)).map((i) => ({ id: i.sizeId!, name: i.size!.name })),
  };
  const editCatalog = { ...catalog, packTypes: [...catalog.packTypes, ...extra.packTypes], colors: [...catalog.colors, ...extra.colors], sizes: [...catalog.sizes, ...extra.sizes] };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <h1>{order.orderNumber}</h1>
        <OrderBadge status={st} />
        <FinanceBadge status={f.paymentStatus} />
      </div>

      {/* Parcours de la commande */}
      {!stopped && (
        <ol className="card flex items-center justify-between gap-1 overflow-x-auto !py-4" aria-label="Avancement">
          {FLOW.map((x, i) => (
            <li key={x.key} className="flex flex-1 items-center gap-2 text-xs font-semibold">
              <span className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-full", i < stepIdx || st === "DELIVERED" ? "bg-brand-600 text-white" : i === stepIdx ? "bg-jeeam-600 text-white shadow-glow" : "bg-ink-800/10 text-ink-700/50")}>{i < stepIdx || st === "DELIVERED" ? "✓" : i + 1}</span>
              <span className={cn("whitespace-nowrap", i <= stepIdx ? "text-ink-800" : "text-ink-700/50")}>{x.label}</span>
              {i < FLOW.length - 1 && <span className={cn("h-0.5 flex-1 rounded", i < stepIdx ? "bg-brand-600" : "bg-ink-800/10")} />}
            </li>
          ))}
        </ol>
      )}

      {st === "REJECTED" && <div className="msg-error"><b>Commande rejetée.</b> Motif communiqué au jeune : {order.rejectReason}</div>}
      {st === "CANCELLED" && <div className="msg-error"><b>Commande annulée.</b> Motif : {order.cancelReason}</div>}

      {/* Actions selon le rôle et l'étape */}
      {user.role === "CITY_PRESIDENT" && st === "PENDING_PAYMENT" && (
        <section className="card border-2 border-jeeam-500/30 bg-jeeam-50/40">
          <h2 className="flex items-center gap-2"><Icon name="pay" className="h-5 w-5 text-jeeam-600" />À faire : encaisser puis valider</h2>
          <p className="mt-1 text-sm text-ink-700">Le jeune doit vous régler <b>{formatMAD(f.toPay)}</b> pour confirmer{f.total > f.toPay ? ` (total : ${formatMAD(f.total)})` : ""}. Enregistrez l&apos;argent reçu ci-dessous, puis validez la commande.</p>
          <div className="mt-4">{f.thresholdReached ? <PresidentValidate orderId={order.id} /> : <p className="text-sm font-medium text-amber-700">Encaissé : {formatMAD(f.confirmed)} / {formatMAD(f.toPay)} requis pour valider.</p>}</div>
        </section>
      )}
      {user.role === "CITY_PRESIDENT" && st === "PRESIDENT_VALIDATED" && <p className="msg-ok">Vous avez validé cette commande. Elle attend la validation définitive du responsable national.</p>}

      {national && (st === "PRESIDENT_VALIDATED" || st === "VALIDATED" || st === "PENDING_PAYMENT") && (
        <section className="card space-y-4 border-2 border-lagoon-400/40 bg-lagoon-50/40">
          <h2>Décision nationale</h2>
          {st === "PRESIDENT_VALIDATED" && <><p className="text-sm text-ink-700">Le président a encaissé <b>{formatMAD(f.confirmed)}</b> et validé cette commande.</p><NationalValidate orderId={order.id} /></>}
          {st === "VALIDATED" && <><p className="text-sm text-ink-700">Commande validée. Quand le fournisseur l&apos;a livrée auprès du président :</p><DeliverButton orderId={order.id} /></>}
          {st === "PENDING_PAYMENT" && <p className="text-sm text-ink-700">En attente de l&apos;encaissement et de la validation du président.</p>}
          <details>
            <summary className="cursor-pointer text-sm font-semibold text-red-700">Rejeter cette commande (avec motif)</summary>
            <div className="mt-3"><NationalReject orderId={order.id} /></div>
          </details>
        </section>
      )}

      <section className="card grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
        <div><p className="text-gray-500">Commanditaire</p><p className="font-medium">{order.customerName}</p></div>
        <div><p className="text-gray-500">WhatsApp</p><p className="font-medium">{order.phone}</p></div>
        <div><p className="text-gray-500">E-mail</p><p className="font-medium">{order.email ?? "—"}</p></div>
        <div><p className="text-gray-500">Ville</p><p className="font-medium">{order.city.name}</p></div>
        <div><p className="text-gray-500">Président(e)</p><p className="font-medium">{presidents.length ? presidents.map((p) => p.name).join(", ") : "—"}</p></div>
        <div><p className="text-gray-500">Origine</p><p className="font-medium">{ORIGIN_LABEL[order.origin]}{order.createdBy ? ` – ${order.createdBy.name}` : ""}</p></div>
        <div><p className="text-gray-500">Créée le</p><p className="font-medium">{formatDate(order.createdAt)}</p></div>
        {order.presidentValidatedAt && <div><p className="text-gray-500">Validée par le président</p><p className="font-medium">{formatDate(order.presidentValidatedAt)}</p></div>}
        {order.validatedAt && <div><p className="text-gray-500">Validée par le national</p><p className="font-medium">{formatDate(order.validatedAt)}</p></div>}
        {order.deliveredAt && <div><p className="text-gray-500">Livrée le</p><p className="font-medium">{formatDate(order.deliveredAt)}</p></div>}
      </section>

      {/* WhatsApp : un clic, avec votre propre WhatsApp */}
      <section className="card">
        <h2 className="flex items-center gap-2">💬 Écrire au jeune sur WhatsApp</h2>
        <p className="mt-1 text-xs text-gray-500">Le message est déjà rédigé : le bouton ouvre votre WhatsApp, il ne reste qu&apos;à appuyer sur « Envoyer ».</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {youthMsgs.map((m) => <Wa key={m.label} href={waLink(order.phone, m.text)}>{m.label}</Wa>)}
        </div>
        {national && presidents.filter((p) => p.phone).length > 0 && st === "PENDING_PAYMENT" && (
          <div className="mt-3 flex flex-wrap items-center gap-2 border-t pt-3">
            <span className="text-xs text-gray-500">Relancer le président :</span>
            {presidents.filter((p) => p.phone).map((p) => (
              <Wa key={p.name} href={waLink(p.phone, `Bonjour ${p.name}, la commande ${order.orderNumber} de ${order.customerName} (${order.city.name}) attend toujours son paiement. Merci de relancer le jeune, d'encaisser puis de valider la commande sur la plateforme ECO KIT.`)}>{p.name}</Wa>
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-2">Articles</h2>
        <TableWrap>
          <table className="tbl">
            <thead><tr><th>Produit</th><th>Couleur</th><th>Taille</th><th>Qté</th><th>Prix unitaire</th><th className="text-right">Sous-total</th></tr></thead>
            <tbody>
              {order.items.map((i) => (
                <tr key={i.id}><td>{i.packType.name}</td><td>{i.color?.name ?? "—"}</td><td>{i.size?.name ?? "—"}</td><td>{i.quantity}</td><td>{formatMAD(num(i.unitPrice))}</td><td className="text-right">{formatMAD(i.quantity * num(i.unitPrice))}</td></tr>
              ))}
            </tbody>
          </table>
        </TableWrap>
        <div className="card mt-3 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
          <div><p className="text-gray-500">Total de la commande</p><p className="font-bold">{formatMAD(f.total)}</p></div>
          <div><p className="text-gray-500">À régler pour confirmer</p><p className="font-bold">{formatMAD(f.toPay)}</p></div>
          <div><p className="text-gray-500">Encaissé</p><p className="font-bold text-brand-700">{formatMAD(f.confirmed)}</p></div>
          <div><p className="text-gray-500">Reste à payer</p><p className="font-bold">{formatMAD(f.remaining)}</p></div>
        </div>
      </section>

      <section>
        <h2 className="mb-2">Paiements encaissés</h2>
        {order.payments.length === 0 ? (
          <p className="text-sm text-gray-500">Aucun paiement enregistré.</p>
        ) : (
          <TableWrap>
            <table className="tbl">
              <thead><tr><th>Date</th><th>Montant</th><th>Mode</th><th>Référence</th><th>Statut</th><th>Encaissé par</th>{national && <th>Correction</th>}</tr></thead>
              <tbody>
                {order.payments.map((p) => (
                  <tr key={p.id} className={p.status === "REJECTED" ? "opacity-50" : ""}>
                    <td className="whitespace-nowrap">{formatDate(p.paidAt, false)}</td>
                    <td className="whitespace-nowrap font-medium">{formatMAD(num(p.amount))}</td>
                    <td>{p.method.name}</td>
                    <td>{p.reference ?? "—"}{p.proofUrl && <> · <a className="text-brand-700 underline" href={p.proofUrl} target="_blank" rel="noopener noreferrer">justificatif</a></>}</td>
                    <td>{p.status === "REJECTED" ? <span className="badge bg-gray-200 text-gray-600">Annulé</span> : <span className="badge bg-brand-100 text-brand-800">Encaissé</span>}{p.comment && <p className="mt-1 text-xs text-gray-600">{p.comment}</p>}</td>
                    <td>{p.recordedBy.name}</td>
                    {national && <td>{p.status !== "REJECTED" && ["PENDING_PAYMENT", "PRESIDENT_VALIDATED"].includes(st) ? <CancelPaymentForm paymentId={p.id} /> : "—"}</td>}
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
        )}
        {canPay && (
          <details className="card mt-3" open={user.role === "CITY_PRESIDENT" && st === "PENDING_PAYMENT" && !hasConfirmed}>
            <summary className="cursor-pointer text-sm font-medium">+ Enregistrer un paiement reçu</summary>
            <div className="mt-4"><PaymentForm orderId={order.id} methods={methods.map((m) => ({ id: m.id, name: m.name }))} remaining={f.remaining} /></div>
          </details>
        )}
      </section>

      {(canEdit || canCancel) && (
        <section className="space-y-3">
          {canEdit && (
            <details className="card">
              <summary className="cursor-pointer text-sm font-medium">Modifier la commande</summary>
              <div className="mt-4">
                <OrderForm
                  mode="edit" orderId={order.id} catalog={editCatalog} cityName={order.city.name}
                  defaults={{ customerName: order.customerName, phone: order.phone, email: order.email ?? "", items: order.items.map((i) => ({ packTypeId: i.packTypeId, colorId: i.colorId ?? "", sizeId: i.sizeId ?? "", quantity: i.quantity })) }}
                />
              </div>
            </details>
          )}
          {canCancel && (
            <details className="card">
              <summary className="cursor-pointer text-sm font-medium text-red-700">Annuler la commande</summary>
              <div className="mt-4"><CancelOrderForm orderId={order.id} /></div>
            </details>
          )}
        </section>
      )}

      <section>
        <h2 className="mb-2">Historique</h2>
        <ul className="space-y-2">
          {logs.map((l) => (
            <li key={l.id} className="card !p-3 text-sm">
              <p><b>{ACTION_LABEL[l.action] ?? l.action}</b> · {l.user?.name ?? "Système"} · <span className="text-gray-500">{formatDate(l.createdAt)}</span></p>
              {l.reason && <p className="text-gray-600">Motif : {l.reason}</p>}
              {(l.oldValue || l.newValue) && (
                <details className="mt-1 text-xs text-gray-600">
                  <summary className="cursor-pointer">Détails (ancienne → nouvelle valeur)</summary>
                  <pre className="mt-1 overflow-x-auto whitespace-pre-wrap rounded bg-gray-50 p-2">{JSON.stringify({ avant: l.oldValue, apres: l.newValue }, null, 1)}</pre>
                </details>
              )}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
