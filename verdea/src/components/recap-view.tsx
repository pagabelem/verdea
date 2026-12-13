import { recapToText, type Recap } from "@/lib/reports";
import { formatDate } from "@/lib/utils";
import { CopyButton } from "./copy-button";
import { Empty, TableWrap } from "./ui";

export function RecapView({ recap, exportQuery }: { recap: Recap; exportQuery: string }) {
  const mini = (title: string, list: { label: string; quantity: number }[]) => (
    <div className="card !p-3">
      <h3 className="mb-2 text-sm font-semibold">{title}</h3>
      <ul className="space-y-1 text-sm">
        {list.map((x) => <li key={x.label} className="flex justify-between"><span>{x.label}</span><b>{x.quantity}</b></li>)}
        {!list.length && <li className="text-gray-400">—</li>}
      </ul>
    </div>
  );
  return (
    <div className="space-y-4">
      <div className="card flex flex-wrap items-center justify-between gap-3">
        <div className="text-sm">
          <p className="font-semibold">{recap.scopeLabel}</p>
          <p className="text-gray-600">Généré le {formatDate(recap.generatedAt)} · {recap.validatedOrders} commande(s) validée(s) · {recap.pendingOrders} en attente de paiement (non comptées)</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a className="btn-outline btn-sm" href={`/api/reports/excel?${exportQuery}`}>Excel</a>
          <a className="btn-outline btn-sm" href={`/api/reports/pdf?${exportQuery}`}>PDF</a>
          <CopyButton text={recapToText(recap)} />
        </div>
      </div>
      {recap.rows.length === 0 ? (
        <Empty>Aucune commande validée pour le moment : le récapitulatif est vide.</Empty>
      ) : (
        <>
          <TableWrap>
            <table className="tbl">
              <thead><tr><th>Type de pack</th><th>Couleur</th><th>Taille</th><th className="text-right">Quantité</th></tr></thead>
              <tbody>
                {recap.rows.map((r, i) => <tr key={i}><td>{r.pack}</td><td>{r.color}</td><td>{r.size}</td><td className="text-right font-medium">{r.quantity}</td></tr>)}
                <tr className="bg-gray-50 font-bold"><td colSpan={3}>TOTAL</td><td className="text-right">{recap.total}</td></tr>
              </tbody>
            </table>
          </TableWrap>
          <div className="grid gap-3 sm:grid-cols-3">
            {mini("Par type de pack", recap.byPack)}
            {mini("Par couleur", recap.byColor)}
            {mini("Par taille", recap.bySize)}
          </div>
        </>
      )}
    </div>
  );
}
