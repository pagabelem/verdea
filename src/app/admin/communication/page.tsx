import { requireUser, NATIONAL } from "@/lib/auth";
import { db } from "@/lib/db";
import { getSettings, depositOf } from "@/lib/settings";
import { finance } from "@/lib/finance";
import { msgRelancePresident, msgReminderYouth, waLink } from "@/lib/messages";
import { formatDate } from "@/lib/utils";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { BroadcastComposer } from "@/components/broadcast-composer";
import { relanceCity } from "@/actions/communication";
import { PageHeader, Empty, TableWrap } from "@/components/ui";

export default async function Page() {
  await requireUser(NATIONAL);
  const [presidents, cities, pending, settings] = await Promise.all([
    db.user.findMany({ where: { role: "CITY_PRESIDENT", active: true }, include: { city: true }, orderBy: { name: "asc" } }),
    db.city.findMany({ where: { active: true }, orderBy: { name: "asc" } }),
    db.order.findMany({ where: { status: "PENDING_PAYMENT" }, include: { items: true, payments: true, city: true }, orderBy: { createdAt: "asc" } }),
    getSettings(),
  ]);
  const deposit = depositOf(settings);
  const byCity = new Map<string, typeof pending>();
  for (const o of pending) byCity.set(o.cityId, [...(byCity.get(o.cityId) ?? []), o]);
  const recipients = presidents.map((p) => ({ id: p.id, name: p.name, phone: p.phone, cityId: p.cityId ?? "", cityName: p.city?.name ?? "", pending: byCity.get(p.cityId ?? "")?.length ?? 0 }));
  const cityRows = cities.filter((c) => byCity.has(c.id)).map((c) => ({ city: c, orders: byCity.get(c.id)!, presidents: presidents.filter((p) => p.cityId === c.id) }));

  return (
    <div className="space-y-8">
      <PageHeader title="Communication" subtitle="Relancez les présidents et écrivez-leur un message commun personnalisé. WhatsApp s'ouvre sur votre propre téléphone ou WhatsApp Web, message déjà rédigé." />

      <section>
        <h2 className="mb-3">Message commun à tous les présidents</h2>
        <BroadcastComposer recipients={recipients} cities={cities.map((c) => ({ id: c.id, name: c.name }))} />
      </section>

      <section>
        <h2 className="mb-1">Relances : paiements non finalisés</h2>
        <p className="mb-3 text-sm text-gray-600">Commandes en attente de paiement, regroupées par ville.</p>
        {cityRows.length === 0 ? <Empty>Aucune commande en attente de paiement. 🎉</Empty> : (
          <div className="grid gap-4 md:grid-cols-2">
            {cityRows.map(({ city, orders, presidents: ps }) => (
              <div key={city.id} className="card space-y-3">
                <div className="flex items-center justify-between"><h3 className="font-display text-lg font-bold">{city.name}</h3><span className="badge bg-amber-100 text-amber-800">{orders.length} en attente</span></div>
                <div className="flex flex-wrap gap-2">
                  {ps.length === 0 && <span className="text-sm text-red-600">Aucun président actif</span>}
                  {ps.filter((p) => p.phone).map((p) => (
                    <a key={p.id} className="btn btn-sm bg-[#25D366] text-white hover:brightness-105" target="_blank" rel="noopener noreferrer" href={waLink(p.phone, msgRelancePresident({ presidentName: p.name, cityName: city.name, orders: orders.map((o) => ({ number: o.orderNumber, name: o.customerName })) }))}>WhatsApp {p.name.split(" ")[0]}</a>
                  ))}
                </div>
                <ActionForm action={relanceCity}><input type="hidden" name="cityId" value={city.id} /><SubmitButton className="btn-outline btn-sm">Relancer par plateforme + e-mail</SubmitButton></ActionForm>
              </div>
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-1">Rappel direct aux jeunes</h2>
        <p className="mb-3 text-sm text-gray-600">Les 50 plus anciennes commandes non payées : un clic ouvre WhatsApp avec le rappel prêt à envoyer.</p>
        {pending.length === 0 ? <Empty>Rien à relancer.</Empty> : (
          <TableWrap>
            <table className="tbl">
              <thead><tr><th>Commande</th><th>Ville</th><th>Jeune</th><th>Depuis</th><th>À régler</th><th /></tr></thead>
              <tbody>
                {pending.slice(0, 50).map((o) => {
                  const f = finance(o, deposit);
                  const ps = presidents.filter((p) => p.cityId === o.cityId).map((p) => ({ name: p.name, phone: p.phone }));
                  return (
                    <tr key={o.id}>
                      <td className="font-medium">{o.orderNumber}</td><td>{o.city.name}</td><td>{o.customerName}</td><td className="whitespace-nowrap">{formatDate(o.createdAt, false)}</td><td>{f.toPay} MAD</td>
                      <td><a className="btn btn-sm bg-[#25D366] text-white hover:brightness-105" target="_blank" rel="noopener noreferrer" href={waLink(o.phone, msgReminderYouth({ orderNumber: o.orderNumber, customerName: o.customerName, presidents: ps, total: f.total, toPay: f.toPay }))}>Rappeler</a></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </TableWrap>
        )}
      </section>
    </div>
  );
}
