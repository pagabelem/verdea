"use server";

import bcrypt from "bcryptjs";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";
import { requireUserAction, homeFor } from "@/lib/auth";
import { createSession, destroySession } from "@/lib/session";
import { fail, AppError, type ActionState } from "@/lib/errors";
import { rateLimit } from "@/lib/ratelimit";
import { passwordSchema, e164 } from "@/lib/validators";
import { sha256 } from "@/lib/utils";
import { notifyPresidentRequest } from "@/lib/notify";

const DUMMY_HASH = "$2a$10$CwTycUXWue0Thq9StjUM0uJ8.4Z8bK1lq1G0Zr0xk3wY2n5l8m1tO";
const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();

async function clientIp() {
  const h = await headers();
  return (h.get("x-forwarded-for") ?? "unknown").split(",")[0].trim();
}

export async function login(_: ActionState, fd: FormData): Promise<ActionState> {
  const email = str(fd, "email").toLowerCase();
  const password = String(fd.get("password") ?? "");
  const next = str(fd, "next");
  try {
    const ip = await clientIp();
    if (!(await rateLimit(`login:${ip}:${email}`, 8, 15 * 60))) throw new AppError("Trop de tentatives. Réessayez dans quelques minutes.");
    const user = await db.user.findUnique({ where: { email } });
    const ok = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
    if (!user || !user.passwordHash || !ok || !user.active) {
      return { error: "Identifiants incorrects ou compte inactif.", fields: { email } };
    }
    await db.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
    await createSession({ uid: user.id, role: user.role });
    await audit({ userId: user.id, action: "LOGIN", entity: "User", entityId: user.id });
    const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : homeFor(user.role);
    redirect(safeNext);
  } catch (e) {
    return { ...fail(e), fields: { email } };
  }
}

export async function logout() {
  await destroySession();
  redirect("/login");
}

export async function activateAccount(_: ActionState, fd: FormData): Promise<ActionState> {
  try {
    const token = str(fd, "token");
    const password = String(fd.get("password") ?? "");
    if (password !== String(fd.get("confirm") ?? "")) throw new AppError("Les mots de passe ne correspondent pas.");
    passwordSchema.parse(password);
    const user = await db.user.findUnique({ where: { inviteToken: sha256(token) } });
    if (!user || !user.inviteExpires || user.inviteExpires < new Date()) throw new AppError("Lien invalide ou expiré. Demandez une nouvelle invitation.");
    await db.user.update({ where: { id: user.id }, data: { passwordHash: await bcrypt.hash(password, 10), inviteToken: null, inviteExpires: null, active: true } });
    await audit({ userId: user.id, action: "USER_ACTIVATED", entity: "User", entityId: user.id });
    redirect("/login?activated=1");
  } catch (e) {
    return fail(e);
  }
}

export async function requestPresidentAccount(_: ActionState, fd: FormData): Promise<ActionState> {
  const fields = { name: str(fd, "name"), email: str(fd, "email"), phone: str(fd, "phone") };
  try {
    if (str(fd, "website")) return { ok: "Demande envoyée." }; // robot
    const cityId = str(fd, "cityId");
    if (fields.name.length < 3) throw new AppError("Nom et prénom obligatoires.");
    if (!/^\S+@\S+\.\S+$/.test(fields.email)) throw new AppError("Adresse e-mail invalide.");
    e164.parse(fields.phone);
    if (!(await rateLimit(`request:${await clientIp()}`, 5, 3600))) throw new AppError("Trop de demandes. Réessayez plus tard.");
    const city = await db.city.findUnique({ where: { id: cityId } });
    if (!city?.active) throw new AppError("Choisissez une ville valide.");
    const email = fields.email.toLowerCase();
    if (await db.user.findUnique({ where: { email } })) throw new AppError("Un compte existe déjà avec cette adresse e-mail.");
    if (await db.presidentRequest.findFirst({ where: { email, status: "PENDING" } })) throw new AppError("Une demande est déjà en cours pour cette adresse e-mail.");
    const r = await db.presidentRequest.create({ data: { name: fields.name, email, phone: fields.phone, cityId } });
    after(() => notifyPresidentRequest(r.id));
    return { ok: "Votre demande a été envoyée. Vous recevrez un e-mail après examen par le responsable national." };
  } catch (e) {
    return { ...fail(e), fields };
  }
}

export async function updateProfile(_: ActionState, fd: FormData): Promise<ActionState> {
  try {
    const u = await requireUserAction(undefined, { allowIncompleteProfile: true });
    const name = str(fd, "name");
    if (name.length < 3) throw new AppError("Nom invalide.");
    const phone = e164.parse(str(fd, "phone"));
    await db.user.update({ where: { id: u.id }, data: { name, phone } });
    revalidatePath("/", "layout");
    return { ok: "Profil mis à jour." };
  } catch (e) {
    return fail(e);
  }
}

export async function changePassword(_: ActionState, fd: FormData): Promise<ActionState> {
  try {
    const u = await requireUserAction(undefined, { allowIncompleteProfile: true });
    const current = String(fd.get("current") ?? "");
    const next = String(fd.get("password") ?? "");
    if (next !== String(fd.get("confirm") ?? "")) throw new AppError("Les mots de passe ne correspondent pas.");
    passwordSchema.parse(next);
    const me = await db.user.findUnique({ where: { id: u.id } });
    if (!me?.passwordHash || !(await bcrypt.compare(current, me.passwordHash))) throw new AppError("Mot de passe actuel incorrect.");
    await db.user.update({ where: { id: u.id }, data: { passwordHash: await bcrypt.hash(next, 10) } });
    return { ok: "Mot de passe modifié." };
  } catch (e) {
    return fail(e);
  }
}
