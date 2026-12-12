import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import type { AuthUser } from "@/lib/auth";
import { isNational } from "@/lib/auth";
import { finance, num } from "@/lib/finance";
import { ACTION_LABEL } from "@/lib/audit";
import { formatDate, formatMAD, ORIGIN_LABEL } from "@/lib/utils";
import { OrderBadge, FinanceBadge, PaymentBadge, TableWrap } from "./ui";
import { OrderForm } from "./order-form";
import { PaymentForm, PaymentDecision, CancelOrderForm } from "./payment-actions";
import { getCatalog } from "./catalog-data";

export async function OrderDetail({ id, user }: { id: string; user: AuthUser }) {
  const order = await db.order.findUnique({
    where: { id },
    include: {
      city: true,
      createdBy: true,
      items: { include: { packType: true, color: true, size: true } },
      payments: { include: { method: true, recordedBy: true, validatedBy: true }, orderBy: { createdAt: "desc" } },
    },
  });
  // Isolation par ville : même en bricolant l'URL, un président ne voit que sa ville.
  if (!order || (user.role === "CITY_PRESIDENT" && order.cityId !== user.cityId)) notFound();

  const [logs, methods, catalog] = await Promise.all([
    db.auditLog.findMany({ where: { orderId: id }, include: { user: true }, orderBy: { createdAt: "desc" } }),
    db.paymentMethod.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } }),
    getCatalog(),
  ]);
  const f = finance(order);
  const national = isNational(user.role);
  const cancelled = order.status === "CANCELLED";
  const hasConfirmed = order.payments.some((p) => p.status === "CONFIRMED");

  // Pour l'édition, on garde aussi les articles désormais inactifs déjà présents dans la commande.
  const extra = {
    packTypes: order.items.filter((i) => !catalog.packTypes.some((p) => p.id === i.packTypeId)).map((i) => ({ id: i.packTypeId, name: i.packType.name, price: num(i.unitPrice), minAmount: num(i.minUnitAmount) })),
    colors: order.items.filter((i) => !catalog.colors.some((c) => c.id === i.colorId)).map((i) => ({ id: i.colorId, name: i.color.name })),
    sizes: order.items.filter((i) => !catalog.sizes.some((s) => s.id === i.sizeId)).map((i) => ({ id: i.sizeId, name: i.size.name })),
  };
  const editCatalog = { packTypes: [...catalog.packTypes, ...extra.packTypes], colors: [...catalog.colors, ...extra.colors], sizes: [...catalog.sizes, ...extra.sizes] };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <h1>{order.orderNumber}</h1>
        <OrderBadge status={order.status} />
        <FinanceBadge status={f.paymentStatus} />
      </div>

      <section className="card grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
        <div><p className="text-gray-500">Commanditaire</p><p className="font-medium">{order.customerName}</p></div>
        <div><p className="text-gray-500">Téléphone</p><p className="font-medium">{order.phone}</p></div>
        <div><p className="text-gray-500">E-mail</p><p className="font-medium">{order.email ?? "—"}</p></div>
        <div><p className="text-gray-500">Ville</p><p className="font-medium">{order.city.name}</p></div>
        <div><p className="text-gray-500">Origine</p><p className="font-medium">{ORIGIN_LABEL[order.origin]}{order.createdBy ? ` – ${order.createdBy.name}` : ""}</p></div>
        <div><p className="text-gray-500">Créée le / modifiée le</p><p className="font-medium">{formatDate(order.createdAt)} / {formatDate(order.updatedAt)}</p></div>
        {cancelled && <div className="sm:col-span-2 lg:col-span-3"><p className="text-gray-500">Motif d'annulation</p><p className="font-medium">{order.cancelReason}</p></div>}
      </section>

      <section>
        <h2 className="mb-2">Articles</h2>
        <TableWrap>
          <table className="tbl">
            <thead><tr><th>Pack</th><th>Couleur</th><th>Taille</th><th>Qté</th><th>Prix unitaire</th><th className="text-right">Sous-total</th></tr></thead>
            <tbody>
              {order.items.map((i) => (
                <tr key={i.id}><td>{i.packType.name}</td><td>{i.color.name}</td><td>{i.size.name}</td><td>{i.quantity}</td><td>{formatMAD(num(i.unitPrice))}</td><td className="text-right">{formatMAD(i.quantity * num(i.unitPrice))}</td></tr>
              ))}
            </tbody>
          </table>
        </TableWrap>
        <div className="card mt-3 grid grid-cols-2 gap-3 text-sm sm:grid-cols-5">
          <div><p className="text-gray-500">Total dû</p><p className="font-bold">{formatMAD(f.total)}</p></div>
          <div><p className="text-gray-500">Seuil de validation</p><p className="font-bold">{formatMAD(f.minRequired)}</p></div>
          <div><p className="text-gray-500">Confirmé</p><p className="font-bold text-brand-700">{formatMAD(f.confirmed)}</p></div>
          <div><p className="text-gray-500">En attente</p><p className="font-bold text-amber-600">{formatMAD(f.pending)}</p></div>
          <div><p className="text-gray-500">Reste à payer</p><p className="font-bold">{formatMAD(f.remaining)}</p></div>
        </div>
      </section>

      <section>
        <h2 className="mb-2">Paiements</h2>
        {order.payments.length === 0 ? (
          <p className="text-sm text-gray-500">Aucun paiement enregistré.</p>
        ) : (
          <TableWrap>
            <table className="tbl">
              <thead><tr><th>Date</th><th>Montant</th><th>Mode</th><th>Référence</th><th>Statut</th><th>Enregistré par</th><th>Validation</th></tr></thead>
              <tbody>
                {order.payments.map((p) => (
                  <tr key={p.id}>
                    <td className="whitespace-nowrap">{formatDate(p.paidAt, false)}</td>
                    <td className="whitespace-nowrap font-medium">{formatMAD(num(p.amount))}</td>
                    <td>{p.method.name}</td>
                    <td>{p.reference ?? "—"}{p.proofUrl && <> · <a className="text-brand-700 underline" href={p.proofUrl} target="_blank" rel="noopener noreferrer">justificatif</a></>}</td>
                    <td><PaymentBadge status={p.status} />{p.comment && <p className="mt-1 text-xs text-gray-600">{p.comment}</p>}</td>
                    <td>{p.recordedBy.name}</td>
                    <td className="text-xs">
                      {p.status === "PENDING" && national ? <PaymentDecision paymentId={p.id} /> : p.validatedBy ? <>{p.validatedBy.name}<br />{formatDate(p.validatedAt)}</> : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
        )}
        {!cancelled && (
          <details className="card mt-3">
            <summary className="cursor-pointer text-sm font-medium">+ Enregistrer un paiement</summary>
            <div className="mt-4"><PaymentForm orderId={order.id} methods={methods.map((m) => ({ id: m.id, name: m.name }))} /></div>
          </details>
        )}
      </section>

      {!cancelled && (
        <section className="space-y-3">
          <details className="card">
            <summary className="cursor-pointer text-sm font-medium">Modifier la commande</summary>
            <div className="mt-4">
              <OrderForm
                mode="edit"
                orderId={order.id}
                catalog={editCatalog}
                cityName={order.city.name}
                defaults={{ customerName: order.customerName, phone: order.phone, email: order.email ?? "", items: order.items.map((i) => ({ packTypeId: i.packTypeId, colorId: i.colorId, sizeId: i.sizeId, quantity: i.quantity })) }}
              />
            </div>
          </details>
          <details className="card">
            <summary className="cursor-pointer text-sm font-medium text-red-700">Annuler la commande</summary>
            <div className="mt-4">
              {!national && hasConfirmed ? (
                <p className="text-sm text-gray-600">Cette commande a des paiements confirmés : seule la direction nationale peut l'annuler.</p>
              ) : (
                <CancelOrderForm orderId={order.id} />
              )}
            </div>
          </details>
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
