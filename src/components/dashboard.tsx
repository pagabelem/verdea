import Link from "next/link";
import { getStats } from "@/lib/stats";
import { formatMAD } from "@/lib/utils";
import { StatCard, TableWrap } from "./ui";

export async function Dashboard({ cityId, base }: { cityId?: string; base?: string }) {
  const { totals: t, byCity } = await getStats(cityId);
  return (
    <div className="space-y-6">
      {(t.pendingPayment > 0 || t.awaitingNational > 0) && (
        <div className="grid gap-3 sm:grid-cols-2">
          {t.pendingPayment > 0 ? (
            <Link href={`${cityId ? "/president" : base}/commandes?status=PENDING_PAYMENT`} className="group flex items-center gap-4 rounded-2xl bg-gradient-to-r from-amber-100 to-amber-50 p-4 shadow-soft transition hover:-translate-y-1">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-500 font-display text-xl font-extrabold text-white">{t.pendingPayment}</span>
              <span className="text-sm"><b className="block text-base">{cityId ? "À encaisser et valider" : "En attente de paiement"}</b>{cityId ? "Jeunes qui doivent vous régler leur commande" : "Commandes pas encore encaissées"}</span>
            </Link>
          ) : null}
          {t.awaitingNational > 0 && (
            <Link href={`${cityId ? "/president" : base}/commandes?status=PRESIDENT_VALIDATED`} className="group flex items-center gap-4 rounded-2xl bg-gradient-to-r from-lagoon-100 to-lagoon-50 p-4 shadow-soft transition hover:-translate-y-1">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-lagoon-500 font-display text-xl font-extrabold text-white">{t.awaitingNational}</span>
              <span className="text-sm"><b className="block text-base">{cityId ? "En attente du national" : "À valider définitivement"}</b>{cityId ? "Validées par vous, en attente de validation nationale" : "Validées par les présidents"}</span>
            </Link>
          )}
        </div>
      )}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="Commandes" value={t.orders} />
        {!cityId && <StatCard label="Commanditaires" value={t.customers} />}
        <StatCard label="Articles commandés" value={t.packs} />
        <StatCard label="En attente de paiement" value={t.pendingPayment} tone="warn" />
        <StatCard label="Validées par président" value={t.awaitingNational} tone="warn" />
        <StatCard label="Validées" value={t.validated} tone="ok" />
        <StatCard label="Livrées" value={t.delivered} tone="ok" />
        <StatCard label="Rejetées" value={t.rejected} tone="bad" />
        <StatCard label="Annulées" value={t.cancelled} />
        <StatCard label="Montant encaissé" value={formatMAD(t.received)} tone="ok" />
        <StatCard label="Reste à recevoir" value={formatMAD(t.remaining)} tone="warn" />
      </div>
      {!cityId && (
        <section>
          <h2 className="mb-2">Vue par ville</h2>
          <TableWrap>
            <table className="tbl">
              <thead><tr><th>Ville</th><th>Commandes</th><th>Articles</th><th>En attente</th><th>À valider (national)</th><th>Validées</th><th>Livrées</th><th>Encaissé</th><th>Reste</th></tr></thead>
              <tbody>
                {byCity.map((c) => (
                  <tr key={c.cityId}>
                    <td className="font-medium">{base ? <Link className="text-brand-700 hover:underline" href={`${base}/commandes?city=${c.cityId}`}>{c.cityName}</Link> : c.cityName}</td>
                    <td>{c.orders}</td><td>{c.packs}</td><td>{c.pendingPayment}</td><td>{c.awaitingNational}</td><td>{c.validated}</td><td>{c.delivered}</td>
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
