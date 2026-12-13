import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { OrdersTable, OrderFilterForm, type OrderFilters } from "@/components/orders-table";
import { PageHeader } from "@/components/ui";

export default async function Page({ searchParams }: { searchParams: Promise<OrderFilters> }) {
  const user = await requireUser(["CITY_PRESIDENT"]);
  const filters = await searchParams;
  return (
    <>
      <PageHeader title={`Commandes – ${user.city!.name}`} actions={<Link href="/president/commandes/nouvelle" className="btn-primary">+ Nouvelle commande</Link>} />
      <OrderFilterForm filters={filters} />
      <OrdersTable base="/president" filters={filters} scopeCityId={user.cityId!} />
    </>
  );
}
