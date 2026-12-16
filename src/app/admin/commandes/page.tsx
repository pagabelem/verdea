import { requireUser, NATIONAL, basePathFor } from "@/lib/auth";
import { db } from "@/lib/db";
import { OrdersTable, OrderFilterForm, type OrderFilters } from "@/components/orders-table";
import { PageHeader } from "@/components/ui";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { markCityDelivered } from "@/actions/orders";

export default async function Page({ searchParams }: { searchParams: Promise<OrderFilters> }) {
  const user = await requireUser(NATIONAL);
  const filters = await searchParams;
  const cities = await db.city.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } });
  return (
    <>
      <PageHeader title="Toutes les commandes" />
      <details className="card mb-4">
        <summary className="cursor-pointer text-sm font-semibold">📦 Livraison groupée : marquer livrées toutes les commandes validées d&apos;une ville</summary>
        <ActionForm action={markCityDelivered} className="mt-3 flex flex-wrap items-end gap-3">
          <div><label className="label">Ville</label><select name="cityId" required className="input !w-auto" defaultValue=""><option value="" disabled>Choisir…</option>{cities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
          <SubmitButton className="btn-primary">Marquer comme livrées et notifier les jeunes</SubmitButton>
        </ActionForm>
      </details>
      <OrderFilterForm filters={filters} cities={cities} />
      <OrdersTable base={basePathFor(user.role)} filters={filters} />
    </>
  );
}
