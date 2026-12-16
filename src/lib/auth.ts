import { cache } from "react";
import { redirect } from "next/navigation";
import type { Role } from "@prisma/client";
import { db } from "./db";
import { readSession } from "./session";
import { ForbiddenError } from "./errors";

export const NATIONAL: Role[] = ["SUPER_ADMIN", "NATIONAL_MANAGER"];

export const getCurrentUser = cache(async () => {
  const s = await readSession();
  if (!s) return null;
  const u = await db.user.findUnique({ where: { id: s.uid }, include: { city: true } });
  // Le compte est relu en base à chaque requête : une désactivation est immédiate.
  if (!u || !u.active) return null;
  return u;
});

export type AuthUser = NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>;

export const isNational = (role: Role) => role === "SUPER_ADMIN" || role === "NATIONAL_MANAGER";

export function homeFor(role: Role) {
  if (role === "SUPER_ADMIN") return "/super-admin/dashboard";
  if (role === "NATIONAL_MANAGER") return "/admin/dashboard";
  return "/president/dashboard";
}

export const basePathFor = (role: Role) => (role === "SUPER_ADMIN" ? "/super-admin" : "/admin");

/** Pour les pages / layouts : redirige si non connecté ou rôle non autorisé. */
export async function requireUser(roles?: Role[]): Promise<AuthUser> {
  const u = await getCurrentUser();
  if (!u) redirect("/login");
  if (roles && !roles.includes(u.role)) redirect(homeFor(u.role));
  if (u.role === "CITY_PRESIDENT" && !u.cityId) redirect("/login?e=nocity");
  return u;
}

/** Pour les Server Actions / routes API : lève une erreur au lieu de rediriger. */
export async function requireUserAction(roles?: Role[], opts?: { allowIncompleteProfile?: boolean }): Promise<AuthUser> {
  const u = await getCurrentUser();
  if (!u) throw new ForbiddenError("Session expirée. Veuillez vous reconnecter.");
  if (roles && !roles.includes(u.role)) throw new ForbiddenError();
  if (u.role === "CITY_PRESIDENT" && !u.cityId) throw new ForbiddenError("Aucune ville n'est associée à votre compte.");
  // Un président doit avoir renseigné son numéro WhatsApp avant de gérer quoi que ce soit.
  if (u.role === "CITY_PRESIDENT" && !u.phone && !opts?.allowIncompleteProfile) throw new ForbiddenError("Complétez d'abord votre profil : ajoutez votre numéro WhatsApp.");
  return u;
}

/** Isolation par ville : un président ne voit que sa ville. */
export function cityWhere(u: AuthUser): { cityId?: string } {
  return u.role === "CITY_PRESIDENT" ? { cityId: u.cityId! } : {};
}

export function assertCityAccess(u: AuthUser, cityId: string) {
  if (u.role === "CITY_PRESIDENT" && u.cityId !== cityId) throw new ForbiddenError("Cette ville n'est pas la vôtre.");
}
