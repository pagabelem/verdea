import { requireUser, NATIONAL } from "@/lib/auth";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { num } from "@/lib/finance";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { saveSettings, savePackType, saveSimple } from "@/actions/admin";
import { PageHeader } from "@/components/ui";

function SimpleRow({ model, item, withHex }: { model: "color" | "size" | "paymentMethod"; item?: { id: string; name: string; active: boolean; hex?: string | null }; withHex?: boolean }) {
  return (
    <ActionForm action={saveSimple} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="model" value={model} />
      {item && <input type="hidden" name="id" value={item.id} />}
      <input name="name" defaultValue={item?.name} required placeholder={item ? undefined : "Nouveau…"} className="input !w-40 !py-1" />
      {withHex && <input name="hex" type="color" defaultValue={item?.hex ?? "#16a34a"} className="h-8 w-10 rounded border" aria-label="Couleur" />}
      {item && (
        <select name="active" defaultValue={String(item.active)} className="input !w-auto !py-1 text-xs"><option value="true">Actif</option><option value="false">Désactivé</option></select>
      )}
      <SubmitButton className="btn-outline btn-sm" pendingText="…">{item ? "Enregistrer" : "Ajouter"}</SubmitButton>
    </ActionForm>
  );
}

export default async function Page() {
  const user = await requireUser(NATIONAL);
  const [s, packs, colors, sizes, methods] = await Promise.all([
    getSettings(), db.packType.findMany({ orderBy: { sortOrder: "asc" } }), db.color.findMany({ orderBy: { sortOrder: "asc" } }), db.size.findMany({ orderBy: { sortOrder: "asc" } }), db.paymentMethod.findMany({ orderBy: { sortOrder: "asc" } }),
  ]);
  return (
    <div className="space-y-6">
      <PageHeader title="Paramètres commerciaux" />
      <section className="card">
        <h2 className="mb-3">Commandes</h2>
        <ActionForm action={saveSettings} className="grid gap-3 sm:grid-cols-2">
          <div><label className="label">État des commandes</label><select name="ordersOpen" defaultValue={s.ordersOpen} className="input"><option value="true">Ouvertes</option><option value="false">Fermées</option></select></div>
          <div><label className="label">Date limite (heure du Maroc)</label><input type="datetime-local" name="deadline" defaultValue={s.deadline} className="input" /><p className="mt-1 text-xs text-gray-500">Laisser vide pour aucune date limite.</p></div>
          <div><label className="label">Nom de l'expéditeur des e-mails</label><input name="senderName" defaultValue={s.senderName} className="input" /></div>
          <div><label className="label">E-mail de notification supplémentaire</label><input name="extraNotifyEmail" type="email" defaultValue={s.extraNotifyEmail} className="input" /></div>
          <div><label className="label">Montant à régler pour confirmer une commande (MAD)</label><input name="depositAmount" type="number" min="0" step="1" defaultValue={s.depositAmount} className="input" /><p className="mt-1 text-xs text-gray-500">Si le total d&apos;un jeune dépasse ce montant, il verse ce montant à son président pour confirmer ; sinon, il verse le total.</p></div>
          <div className="flex items-end"><SubmitButton>Enregistrer</SubmitButton></div>
        </ActionForm>
      </section>

      <section className="card">
        <h2 className="mb-1">Produits et prix</h2>
        <p className="mb-3 text-sm text-gray-600">Les 5 produits : <b>Carnet</b> et <b>Stylo</b> (sans couleur ni taille), <b>Polo</b>, <b>T-shirt</b>, <b>Pull</b> (couleur + taille). Un kit valide exige au moins 1 carnet, 1 stylo et 1 vêtement : les produits sont reconnus par leur nom (« carnet », « stylo »), ne les renommez pas autrement. Les modifications de prix ne changent pas les commandes déjà enregistrées.</p>
        <div className="space-y-2">
          {packs.map((p) => (
            <ActionForm key={p.id} action={savePackType} className="flex flex-wrap items-end gap-2">
              <input type="hidden" name="id" value={p.id} />
              <div><label className="label">Nom</label><input name="name" defaultValue={p.name} required className="input !w-36 !py-1" /></div>
              <div><label className="label">Prix (MAD)</label><input name="price" type="number" step="0.01" min="0" defaultValue={num(p.price)} required className="input !w-28 !py-1" /></div>
              <label className="flex items-center gap-1.5 pb-2 text-xs"><input type="checkbox" name="requiresVariant" defaultChecked={p.requiresVariant} /> Couleur + taille</label>
              <label className="flex items-center gap-1.5 pb-2 text-xs"><input type="checkbox" name="mandatory" defaultChecked={p.mandatory} /> Obligatoire</label>
              <select name="active" defaultValue={String(p.active)} className="input !w-auto !py-1 text-xs"><option value="true">Actif</option><option value="false">Désactivé</option></select>
              <SubmitButton className="btn-outline btn-sm" pendingText="…">Enregistrer</SubmitButton>
            </ActionForm>
          ))}
          <ActionForm action={savePackType} className="flex flex-wrap items-end gap-2 border-t pt-3">
            <div><label className="label">Nouveau type</label><input name="name" required className="input !w-36 !py-1" /></div>
            <div><label className="label">Prix</label><input name="price" type="number" step="0.01" min="0" required className="input !w-28 !py-1" /></div>
            <label className="flex items-center gap-1.5 pb-2 text-xs"><input type="checkbox" name="requiresVariant" defaultChecked /> Couleur + taille</label>
            <label className="flex items-center gap-1.5 pb-2 text-xs"><input type="checkbox" name="mandatory" /> Obligatoire</label>
            <SubmitButton className="btn-outline btn-sm" pendingText="…">Ajouter</SubmitButton>
          </ActionForm>
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-3">
        <section className="card space-y-2"><h2>Couleurs</h2>{colors.map((c) => <SimpleRow key={c.id} model="color" item={c} withHex />)}<div className="border-t pt-2"><SimpleRow model="color" withHex /></div></section>
        <section className="card space-y-2"><h2>Tailles</h2>{sizes.map((c) => <SimpleRow key={c.id} model="size" item={c} />)}<div className="border-t pt-2"><SimpleRow model="size" /></div></section>
        <section className="card space-y-2"><h2>Moyens de paiement</h2>{methods.map((c) => <SimpleRow key={c.id} model="paymentMethod" item={c} />)}<div className="border-t pt-2"><SimpleRow model="paymentMethod" /></div></section>
      </div>
      {user.role === "SUPER_ADMIN" && <p className="text-sm text-gray-500">Le quota d'e-mails se règle dans Configuration.</p>}
    </div>
  );
}
