import { db } from "./db";

/** Notification affichée dans la plateforme (cloche). */
export async function pushNotification(userIds: string[], n: { title: string; body: string; link?: string }) {
  const ids = [...new Set(userIds)];
  if (!ids.length) return;
  await db.notification.createMany({ data: ids.map((userId) => ({ userId, title: n.title, body: n.body, link: n.link ?? null })) });
}

export const unreadCount = (userId: string) => db.notification.count({ where: { userId, readAt: null } });
