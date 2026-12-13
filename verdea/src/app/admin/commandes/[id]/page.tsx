import { requireUser, NATIONAL } from "@/lib/auth";
import { OrderDetail } from "@/components/order-detail";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser(NATIONAL);
  const { id } = await params;
  return <OrderDetail id={id} user={user} />;
}
