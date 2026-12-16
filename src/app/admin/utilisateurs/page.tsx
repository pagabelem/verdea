import { requireUser, NATIONAL } from "@/lib/auth";
import { db } from "@/lib/db";
import { ROLE_LABEL, formatDate } from "@/lib/utils";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { createUser, updateUser, resendInvite } from "@/actions/admin";
import { PageHeader, TableWrap } from "@/components/ui";
import { PhoneInput } from "@/components/phone-input";

export default async function Page() {
  const me = await requireUser(NATIONAL);
  const sa = me.role === "SUPER_ADMIN";
  const [users, cities] = await Promise.all([
    db.user.findMany({ where: sa ? {} : { role: "CITY_PRESIDENT" }, include: { city: true }, orderBy: [{ role: "asc" }, { name: "asc" }] }),
    db.city.findMany({ where: { active: true }, orderBy: { name: "asc" } }),
  ]);
  return (
    <>
      <PageHeader title={sa ? "Tous les comptes" : "Présidents de ville"} subtitle="Un lien d'activation est envoyé par e-mail (valable 7 jours). Il sert aussi à réinitialiser un mot de passe." />
      <details className="card mb-4" open={users.length === 0}>
        <summary className="cursor-pointer font-medium">+ {sa ? "Ajouter un compte" : "Ajouter un président"}</summary>
        <ActionForm action={createUser} className="mt-4 grid gap-3 sm:grid-cols-2">
          <div><label className="label">Nom et prénom *</label><input name="name" required className="input" /></div>
          <div><label className="label">E-mail *</label><input name="email" type="email" required className="input" /></div>
          <div><label className="label">Numéro WhatsApp</label><PhoneInput name="phone" /></div>
          {sa && (
            <div><label className="label">Rôle</label>
              <select name="role" className="input" defaultValue="CITY_PRESIDENT"><option value="CITY_PRESIDENT">Président de ville</option><option value="NATIONAL_MANAGER">Responsable national</option><option value="SUPER_ADMIN">Administrateur technique</option></select>
            </div>
          )}
          <div><label className="label">Ville (présidents)</label><select name="cityId" className="input" defaultValue=""><option value="">—</option>{cities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
          <div className="flex items-end"><SubmitButton>Créer et inviter</SubmitButton></div>
        </ActionForm>
      </details>
      <TableWrap>
        <table className="tbl">
          <thead><tr><th>Nom</th><th>E-mail</th><th>Rôle</th><th>Ville</th><th>Dernière connexion</th><th>État</th><th>Actions</th></tr></thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td className="font-medium">{u.name}</td><td>{u.email}</td><td className="text-xs">{ROLE_LABEL[u.role]}</td>
                <td>
                  {u.role === "CITY_PRESIDENT" ? (
                    <ActionForm action={updateUser} className="flex gap-1">
                      <input type="hidden" name="id" value={u.id} />
                      <select name="cityId" defaultValue={u.cityId ?? ""} className="input !w-auto !py-1 text-xs">{cities.concat(u.city && !u.city.active ? [u.city] : []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
                      <SubmitButton className="btn-outline btn-sm" pendingText="…">Réaffecter</SubmitButton>
                    </ActionForm>
                  ) : "—"}
                </td>
                <td className="text-xs">{u.passwordHash ? formatDate(u.lastLoginAt) : "Invitation en attente"}</td>
                <td>{u.active ? <span className="badge bg-brand-100 text-brand-800">Actif</span> : <span className="badge bg-gray-200 text-gray-600">Désactivé</span>}</td>
                <td>
                  <div className="flex flex-wrap gap-1">
                    {u.id !== me.id && (
                      <ActionForm action={updateUser}><input type="hidden" name="id" value={u.id} /><input type="hidden" name="active" value={String(!u.active)} /><SubmitButton className="btn-outline btn-sm" pendingText="…">{u.active ? "Désactiver" : "Réactiver"}</SubmitButton></ActionForm>
                    )}
                    <ActionForm action={resendInvite}><input type="hidden" name="id" value={u.id} /><SubmitButton className="btn-outline btn-sm" pendingText="…">Renvoyer le lien</SubmitButton></ActionForm>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableWrap>
    </>
  );
}
