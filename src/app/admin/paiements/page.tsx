import Link from "next/link";
import { requireUser, NATIONAL, basePathFor } from "@/lib/auth";
import { db } from "@/lib/db";
import { num } from "@/lib/finance";
import { formatDate, formatMAD } from "@/lib/utils";
import { PageHeader, PaymentBadge, TableWrap, Empty } from "@/components/ui";
import { PaymentDecision } from "@/components/payment-actions";

export default async function Page({ searchParams }: { searchParams: Promise<{ status?: string; city?: string }> }) {
  const user = await requireUser(NATIONAL);
  const base = basePathFor(user.role);
  const sp = await searchParams;
  const status = sp.status ?? "PENDING";
  const [cities, rows] = await Promise.all([
    db.city.findMany({ orderBy: { name: "asc" } }),
    db.payment.findMany({
      where: { ...(["PENDING", "CONFIRMED", "REJECTED"].includes(status) ? { status: status as "PENDING" } : {}), ...(sp.city ? { order: { cityId: sp.city } } : {}) },
      include: { order: { include: { city: true } }, method: true, recordedBy: true, validatedBy: true },
      orderBy: { createdAt: status === "PENDING" ? "asc" : "desc" },
      take: 300,
    }),
  ]);
  const tabs = [["PENDING", "À valider"], ["CONFIRMED", "Confirmés"], ["REJECTED", "Rejetés"], ["ALL", "Tous"]];
  return (
    <>
      <PageHeader title="Validation des paiements" actions={<a className="btn-outline" href={`/api/reports/excel?kind=payments${sp.city ? `&cityId=${sp.city}` : ""}`}>Exporter (Excel)</a>} />
      <form className="mb-3 flex flex-wrap items-center gap-2">
        <input type="hidden" name="status" value={status} />
        <select name="city" defaultValue={sp.city ?? ""} className="input !w-auto"><option value="">Toutes les villes</option>{cities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
        <button className="btn-outline btn-sm">Filtrer</button>
        {tabs.map(([v, l]) => <Link key={v} href={`?status=${v}${sp.city ? `&city=${sp.city}` : ""}`} className={`btn-sm ${status === v ? "btn-primary" : "btn-outline"}`}>{l}</Link>)}
      </form>
      {rows.length === 0 ? <Empty>Aucun paiement dans cette vue.</Empty> : (
        <TableWrap>
          <table className="tbl">
            <thead><tr><th>Ville</th><th>Commande</th><th>Montant</th><th>Mode / réf.</th><th>Justificatif</th><th>Saisi par</th><th>Statut</th><th>Action</th></tr></thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id}>
                  <td>{p.order.city.name}</td>
                  <td><Link className="text-brand-700 hover:underline" href={`${base}/commandes/${p.orderId}`}>{p.order.orderNumber}</Link><br /><span className="text-xs text-gray-500">{p.order.customerName}</span></td>
                  <td className="whitespace-nowrap font-medium">{formatMAD(num(p.amount))}<br /><span className="text-xs font-normal text-gray-500">{formatDate(p.paidAt, false)}</span></td>
                  <td>{p.method.name}<br /><span className="text-xs text-gray-500">{p.reference ?? "—"}</span></td>
                  <td>{p.proofUrl ? <a className="text-brand-700 underline" href={p.proofUrl} target="_blank" rel="noopener noreferrer">Voir</a> : "—"}</td>
                  <td>{p.recordedBy.name}<br /><span className="text-xs text-gray-500">{formatDate(p.createdAt)}</span></td>
                  <td><PaymentBadge status={p.status} />{p.comment && <p className="mt-1 text-xs text-gray-600">{p.comment}</p>}{p.validatedBy && <p className="mt-1 text-xs text-gray-500">par {p.validatedBy.name}</p>}</td>
                  <td>{p.status === "PENDING" ? <PaymentDecision paymentId={p.id} /> : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableWrap>
      )}
    </>
  );
}
