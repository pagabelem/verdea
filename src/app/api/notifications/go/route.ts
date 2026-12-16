import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser, homeFor } from "@/lib/auth";

// Marque la notification comme lue puis redirige vers l'élément concerné.
export async function GET(req: Request) {
  const u = await getCurrentUser();
  const url = new URL(req.url);
  if (!u) return NextResponse.redirect(new URL("/login", url));
  const id = url.searchParams.get("id") ?? "";
  const n = await db.notification.findFirst({ where: { id, userId: u.id } });
  if (n && !n.readAt) await db.notification.update({ where: { id }, data: { readAt: new Date() } });
  let to = n?.link || homeFor(u.role);
  // Les liens /admin/... sont réécrits vers /super-admin/... pour l'administrateur technique.
  if (u.role === "SUPER_ADMIN" && to.startsWith("/admin")) to = "/super-admin" + to.slice(6);
  return NextResponse.redirect(new URL(to, url));
}
