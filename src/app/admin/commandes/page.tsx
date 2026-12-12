import { requireUser, NATIONAL, basePathFor } from "@/lib/auth";
import { db } from "@/lib/db";
import { OrdersTable, OrderFilterForm, type OrderFilters } from "@/components/orders-table";
import { PageHeader } from "@/components/ui";

export default async function Page({ searchParams }: { searchParams: Promise<OrderFilters> }) {
  const user = await requireUser(NATIONAL);
  const filters = await searchParams;
  const cities = await db.city.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } });
  return (
    <>
      <PageHeader title="Toutes les commandes" />
      <OrderFilterForm filters={filters} cities={cities} />
      <OrdersTable base={basePathFor(user.role)} filters={filters} />
    </>
  );
}
