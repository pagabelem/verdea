import { requireUser } from "@/lib/auth";
import { getSettings, ordersAreOpen } from "@/lib/settings";
import { getCatalog } from "@/components/catalog-data";
import { OrderForm } from "@/components/order-form";
import { PageHeader } from "@/components/ui";

export default async function Page() {
  const user = await requireUser(["CITY_PRESIDENT"]);
  const [catalog, settings] = await Promise.all([getCatalog(), getSettings()]);
  const state = ordersAreOpen(settings);
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Nouvelle commande" subtitle={`Pour un jeune de ${user.city!.name}`} />
      {state.open ? <OrderForm mode="president" cityName={user.city!.name} catalog={catalog} /> : <p className="msg-error">{state.reason}</p>}
    </div>
  );
}
