import { db } from "@/lib/db";
import type { AuthUser } from "@/lib/auth";
import { formatDate } from "@/lib/utils";
import { markAllRead } from "@/actions/communication";
import { Empty, PageHeader } from "./ui";
import { Icon } from "./icons";

export async function NotificationsList({ user }: { user: AuthUser }) {
  const rows = await db.notification.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 100 });
  const unread = rows.filter((r) => !r.readAt).length;
  return (
    <>
      <PageHeader
        title="Notifications"
        subtitle={unread ? `${unread} non lue(s)` : "Vous êtes à jour."}
        actions={unread ? <form action={markAllRead}><button className="btn-outline btn-sm">Tout marquer comme lu</button></form> : undefined}
      />
      {rows.length === 0 ? <Empty>Aucune notification pour le moment.</Empty> : (
        <ul className="space-y-2">
          {rows.map((n) => (
            <li key={n.id}>
              <a href={`/api/notifications/go?id=${n.id}`} className={`card flex gap-3 !p-4 transition hover:-translate-y-0.5 hover:shadow-lg ${n.readAt ? "opacity-70" : "border-l-4 border-l-jeeam-500"}`}>
                <span className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${n.readAt ? "bg-gray-100 text-gray-500" : "bg-jeeam-100 text-jeeam-600"}`}><Icon name="bell" className="h-5 w-5" /></span>
                <span className="min-w-0 text-sm">
                  <b className="block">{n.title}</b>
                  <span className="mt-0.5 block whitespace-pre-line text-ink-700/80">{n.body}</span>
                  <span className="mt-1 block text-xs text-gray-400">{formatDate(n.createdAt)}</span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
