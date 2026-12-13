import { requireUser, NATIONAL } from "@/lib/auth";
import { db } from "@/lib/db";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { saveCity } from "@/actions/admin";
import { PageHeader, TableWrap } from "@/components/ui";

export default async function Page() {
  await requireUser(NATIONAL);
  const cities = await db.city.findMany({ orderBy: { name: "asc" }, include: { users: { where: { role: "CITY_PRESIDENT" }, select: { name: true, active: true } }, _count: { select: { orders: true } } } });
  return (
    <>
      <PageHeader title="Villes" subtitle="Une ville désactivée n'apparaît plus dans le formulaire public ; ses commandes sont conservées." />
      <div className="card mb-4">
        <ActionForm action={saveCity} className="flex flex-wrap items-end gap-3">
          <div><label className="label">Nouvelle ville</label><input name="name" required className="input" placeholder="Ex. Meknès" /></div>
          <SubmitButton>Ajouter</SubmitButton>
        </ActionForm>
      </div>
      <TableWrap>
        <table className="tbl">
          <thead><tr><th>Ville</th><th>Présidents</th><th>Commandes</th><th>État</th><th>Actions</th></tr></thead>
          <tbody>
            {cities.map((c) => (
              <tr key={c.id}>
                <td>
                  <ActionForm action={saveCity} className="flex gap-2">
                    <input type="hidden" name="id" value={c.id} />
                    <input name="name" defaultValue={c.name} required className="input !py-1" />
                    <SubmitButton className="btn-outline btn-sm">Renommer</SubmitButton>
                  </ActionForm>
                </td>
                <td className="text-xs">{c.users.length ? c.users.map((u) => `${u.name}${u.active ? "" : " (inactif)"}`).join(", ") : "—"}</td>
                <td>{c._count.orders}</td>
                <td>{c.active ? <span className="badge bg-brand-100 text-brand-800">Active</span> : <span className="badge bg-gray-200 text-gray-600">Désactivée</span>}</td>
                <td>
                  <ActionForm action={saveCity}>
                    <input type="hidden" name="id" value={c.id} /><input type="hidden" name="name" value={c.name} /><input type="hidden" name="active" value={String(!c.active)} />
                    <SubmitButton className="btn-outline btn-sm">{c.active ? "Désactiver" : "Réactiver"}</SubmitButton>
                  </ActionForm>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableWrap>
    </>
  );
}
