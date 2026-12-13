import { requireUser } from "@/lib/auth";
import { OrderDetail } from "@/components/order-detail";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser(["CITY_PRESIDENT"]);
  const { id } = await params;
  return <OrderDetail id={id} user={user} />;
}
