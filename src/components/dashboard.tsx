import Link from "next/link";
import { getStats } from "@/lib/stats";
import { formatMAD } from "@/lib/utils";
import { StatCard, TableWrap } from "./ui";

export async function Dashboard({ cityId, base }: { cityId?: string; base?: string }) {
  const { totals: t, byCity } = await getStats(cityId);
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="Commandes" value={t.orders} />
        {!cityId && <StatCard label="Commanditaires" value={t.customers} />}
        <StatCard label="Packs commandés" value={t.packs} />
        <StatCard label="En attente de paiement" value={t.pendingPayment} tone="warn" />
        <StatCard label="Commandes validées" value={t.validated} tone="ok" />
        <StatCard label="Commandes annulées" value={t.cancelled} />
        <StatCard label="Paiements à valider" value={t.paymentsPending} tone="warn" />
        <StatCard label="Paiements confirmés" value={t.paymentsConfirmed} tone="ok" />
        <StatCard label="Paiements rejetés" value={t.paymentsRejected} tone="bad" />
        <StatCard label="Montant confirmé" value={formatMAD(t.received)} tone="ok" />
        <StatCard label="Reste à recevoir" value={formatMAD(t.remaining)} tone="warn" />
      </div>
      {!cityId && (
        <section>
          <h2 className="mb-2">Vue par ville</h2>
          <TableWrap>
            <table className="tbl">
              <thead><tr><th>Ville</th><th>Commandes</th><th>Packs</th><th>Validées</th><th>En attente</th><th>Paiements à valider</th><th>Reçu</th><th>Reste</th></tr></thead>
              <tbody>
                {byCity.map((c) => (
                  <tr key={c.cityId}>
                    <td className="font-medium">{base ? <Link className="text-brand-700 hover:underline" href={`${base}/commandes?city=${c.cityId}`}>{c.cityName}</Link> : c.cityName}</td>
                    <td>{c.orders}</td><td>{c.packs}</td><td>{c.validated}</td><td>{c.pendingPayment}</td><td>{c.paymentsToValidate}</td>
                    <td className="whitespace-nowrap">{formatMAD(c.received)}</td><td className="whitespace-nowrap">{formatMAD(c.remaining)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
        </section>
      )}
    </div>
  );
}
