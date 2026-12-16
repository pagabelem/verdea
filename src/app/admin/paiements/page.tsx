import Link from "next/link";
import { requireUser, NATIONAL, basePathFor } from "@/lib/auth";
import { db } from "@/lib/db";
import { num } from "@/lib/finance";
import { formatDate, formatMAD } from "@/lib/utils";
import { PageHeader, TableWrap, Empty } from "@/components/ui";

export default async function Page({ searchParams }: { searchParams: Promise<{ status?: string; city?: string }> }) {
  const user = await requireUser(NATIONAL);
  const base = basePathFor(user.role);
  const sp = await searchParams;
  const status = sp.status ?? "CONFIRMED";
  const [cities, rows] = await Promise.all([
    db.city.findMany({ orderBy: { name: "asc" } }),
    db.payment.findMany({
      where: { ...(["CONFIRMED", "REJECTED"].includes(status) ? { status: status as "CONFIRMED" } : {}), ...(sp.city ? { order: { cityId: sp.city } } : {}) },
      include: { order: { include: { city: true } }, method: true, recordedBy: true },
      orderBy: { createdAt: "desc" },
      take: 300,
    }),
  ]);
  const total = rows.filter((r) => r.status === "CONFIRMED").reduce((s, r) => s + num(r.amount), 0);
  const tabs = [["CONFIRMED", "Encaissés"], ["REJECTED", "Annulés"], ["ALL", "Tous"]];
  return (
    <>
      <PageHeader title="Paiements encaissés" subtitle="Les présidents enregistrent l'argent reçu ; la validation se fait commande par commande." actions={<a className="btn-outline" href={`/api/reports/excel?kind=payments${sp.city ? `&cityId=${sp.city}` : ""}`}>Exporter (Excel)</a>} />
      <form className="mb-3 flex flex-wrap items-center gap-2">
        <input type="hidden" name="status" value={status} />
        <select name="city" defaultValue={sp.city ?? ""} className="input !w-auto"><option value="">Toutes les villes</option>{cities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
        <button className="btn-outline btn-sm">Filtrer</button>
        {tabs.map(([v, l]) => <Link key={v} href={`?status=${v}${sp.city ? `&city=${sp.city}` : ""}`} className={`btn-sm ${status === v ? "btn-primary" : "btn-outline"}`}>{l}</Link>)}
        <span className="ml-auto text-sm font-semibold text-brand-700">Total encaissé (liste) : {formatMAD(total)}</span>
      </form>
      {rows.length === 0 ? <Empty>Aucun paiement dans cette vue.</Empty> : (
        <TableWrap>
          <table className="tbl">
            <thead><tr><th>Ville</th><th>Commande</th><th>Montant</th><th>Mode / réf.</th><th>Justificatif</th><th>Encaissé par</th><th>Statut</th></tr></thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id} className={p.status === "REJECTED" ? "opacity-50" : ""}>
                  <td>{p.order.city.name}</td>
                  <td><Link className="text-brand-700 hover:underline" href={`${base}/commandes/${p.orderId}`}>{p.order.orderNumber}</Link><br /><span className="text-xs text-gray-500">{p.order.customerName}</span></td>
                  <td className="whitespace-nowrap font-medium">{formatMAD(num(p.amount))}<br /><span className="text-xs font-normal text-gray-500">{formatDate(p.paidAt, false)}</span></td>
                  <td>{p.method.name}<br /><span className="text-xs text-gray-500">{p.reference ?? "—"}</span></td>
                  <td>{p.proofUrl ? <a className="text-brand-700 underline" href={p.proofUrl} target="_blank" rel="noopener noreferrer">Voir</a> : "—"}</td>
                  <td>{p.recordedBy.name}<br /><span className="text-xs text-gray-500">{formatDate(p.createdAt)}</span></td>
                  <td>{p.status === "REJECTED" ? <span className="badge bg-gray-200 text-gray-600">Annulé</span> : <span className="badge bg-brand-100 text-brand-800">Encaissé</span>}{p.comment && <p className="mt-1 text-xs text-gray-600">{p.comment}</p>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableWrap>
      )}
    </>
  );
}
