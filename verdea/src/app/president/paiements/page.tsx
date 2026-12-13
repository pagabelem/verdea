import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { num } from "@/lib/finance";
import { formatDate, formatMAD } from "@/lib/utils";
import { PageHeader, PaymentBadge, TableWrap, Empty } from "@/components/ui";

export default async function Page({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const user = await requireUser(["CITY_PRESIDENT"]);
  const { status } = await searchParams;
  const rows = await db.payment.findMany({
    where: { order: { cityId: user.cityId! }, ...(status && ["PENDING", "CONFIRMED", "REJECTED"].includes(status) ? { status: status as "PENDING" } : {}) },
    include: { order: true, method: true, recordedBy: true },
    orderBy: { createdAt: "desc" },
    take: 300,
  });
  const tabs = [["", "Tous"], ["PENDING", "En attente"], ["CONFIRMED", "Confirmés"], ["REJECTED", "Rejetés"]];
  return (
    <>
      <PageHeader title="Paiements" subtitle="Pour enregistrer un paiement, ouvrez la commande concernée." actions={<a className="btn-outline" href="/api/reports/excel?kind=payments">Exporter (Excel)</a>} />
      <div className="mb-3 flex flex-wrap gap-2">
        {tabs.map(([v, l]) => <Link key={v} href={v ? `?status=${v}` : "?"} className={`btn-sm ${(status ?? "") === v ? "btn-primary" : "btn-outline"}`}>{l}</Link>)}
      </div>
      {rows.length === 0 ? <Empty>Aucun paiement.</Empty> : (
        <TableWrap>
          <table className="tbl">
            <thead><tr><th>Date</th><th>Commande</th><th>Montant</th><th>Mode</th><th>Référence</th><th>Statut</th><th>Commentaire</th><th>Enregistré par</th></tr></thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id}>
                  <td className="whitespace-nowrap">{formatDate(p.paidAt, false)}</td>
                  <td><Link className="text-brand-700 hover:underline" href={`/president/commandes/${p.orderId}`}>{p.order.orderNumber}</Link><br /><span className="text-xs text-gray-500">{p.order.customerName}</span></td>
                  <td className="whitespace-nowrap font-medium">{formatMAD(num(p.amount))}</td>
                  <td>{p.method.name}</td><td>{p.reference ?? "—"}</td><td><PaymentBadge status={p.status} /></td><td className="text-xs">{p.comment ?? "—"}</td><td>{p.recordedBy.name}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableWrap>
      )}
    </>
  );
}
