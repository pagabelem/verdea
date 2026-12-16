import { requireUser, NATIONAL } from "@/lib/auth";
import { NotificationsList } from "@/components/notifications-list";

export default async function Page() {
  const user = await requireUser(NATIONAL);
  return <NotificationsList user={user} />;
}
