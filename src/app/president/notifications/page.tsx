import { requireUser } from "@/lib/auth";
import { NotificationsList } from "@/components/notifications-list";

export default async function Page() {
  const user = await requireUser(["CITY_PRESIDENT"]);
  return <NotificationsList user={user} />;
}
