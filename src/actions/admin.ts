"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import type { Role } from "@prisma/client";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";
import { NATIONAL, requireUserAction } from "@/lib/auth";
import { fail, AppError, type ActionState } from "@/lib/errors";
import { randomToken, sha256 } from "@/lib/utils";
import { sendInvite, notifyRequestRejected } from "@/lib/notify";
import { setSetting, type SettingKey } from "@/lib/settings";
import { processPending } from "@/lib/email";
import { e164 } from "@/lib/validators";

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const refresh = () => revalidatePath("/", "layout");
const money = (fd: FormData, k: string) => {
  const n = Number(str(fd, k).replace(",", "."));
  if (!isFinite(n) || n < 0) throw new AppError("Montant invalide.");
  return n;
};

// ───────────── Villes ─────────────
export async function saveCity(_: ActionState, fd: FormData): Promise<ActionState> {
  try {
    const u = await requireUserAction(NATIONAL);
    const id = str(fd, "id");
    const name = str(fd, "name");
    if (name.length < 2) throw new AppError("Nom de ville invalide.");
    if (id) {
      const old = await db.city.findUnique({ where: { id } });
      if (!old) throw new AppError("Ville introuvable.");
      const active = fd.has("active") ? str(fd, "active") === "true" : old.active;
      await db.city.update({ where: { id }, data: { name, active } });
      await audit({ userId: u.id, action: "CITY_UPDATED", entity: "City", entityId: id, oldValue: { name: old.name, active: old.active }, newValue: { name, active } });
    } else {
      const c = await db.city.create({ data: { name } });
      await audit({ userId: u.id, action: "CITY_CREATED", entity: "City", entityId: c.id, newValue: { name } });
    }
    refresh();
    return { ok: "Enregistré." };
  } catch (e) {
    return fail(e);
  }
}

// ───────────── Utilisateurs ─────────────
async function issueInvite(userId: string) {
  const token = randomToken();
  await db.user.update({ where: { id: userId }, data: { inviteToken: sha256(token), inviteExpires: new Date(Date.now() + 7 * 86_400_000) } });
  return token;
}

export async function createUser(_: ActionState, fd: FormData): Promise<ActionState> {
  try {
    const actor = await requireUserAction(NATIONAL);
    const role = (str(fd, "role") || "CITY_PRESIDENT") as Role;
    // Le responsable national ne crée que des présidents ; le super admin crée tous les profils.
    if (actor.role !== "SUPER_ADMIN" && role !== "CITY_PRESIDENT") throw new AppError("Vous ne pouvez créer que des présidents de ville.");
    if (!["SUPER_ADMIN", "NATIONAL_MANAGER", "CITY_PRESIDENT"].includes(role)) throw new AppError("Rôle invalide.");
    const name = str(fd, "name"), email = str(fd, "email").toLowerCase(), cityId = str(fd, "cityId");
    const phone = str(fd, "phone") ? e164.parse(str(fd, "phone")) : null;
    if (name.length < 3) throw new AppError("Nom invalide.");
    if (!/^\S+@\S+\.\S+$/.test(email)) throw new AppError("Adresse e-mail invalide.");
    if (role === "CITY_PRESIDENT" && !(await db.city.findUnique({ where: { id: cityId } }))) throw new AppError("Choisissez une ville.");
    const user = await db.user.create({ data: { name, email, phone, role, cityId: role === "CITY_PRESIDENT" ? cityId : null } });
    const token = await issueInvite(user.id);
    await audit({ userId: actor.id, action: "USER_CREATED", entity: "User", entityId: user.id, newValue: { email, role, cityId: user.cityId } });
    after(() => sendInvite(email, name, token));
    refresh();
    return { ok: "Compte créé. Une invitation a été envoyée par e-mail." };
  } catch (e) {
    return fail(e);
  }
}

export async function updateUser(_: ActionState, fd: FormData): Promise<ActionState> {
  try {
    const actor = await requireUserAction(NATIONAL);
    const id = str(fd, "id");
    const target = await db.user.findUnique({ where: { id } });
    if (!target) throw new AppError("Utilisateur introuvable.");
    if (actor.role !== "SUPER_ADMIN" && target.role !== "CITY_PRESIDENT") throw new AppError("Action réservée à l'administrateur technique.");
    if (id === actor.id && fd.has("active")) throw new AppError("Vous ne pouvez pas désactiver votre propre compte.");
    const data: { active?: boolean; cityId?: string } = {};
    if (fd.has("active")) data.active = str(fd, "active") === "true";
    if (fd.has("cityId") && target.role === "CITY_PRESIDENT") {
      const c = await db.city.findUnique({ where: { id: str(fd, "cityId") } });
      if (!c) throw new AppError("Ville invalide.");
      data.cityId = c.id;
    }
    await db.user.update({ where: { id }, data });
    await audit({ userId: actor.id, action: "USER_UPDATED", entity: "User", entityId: id, oldValue: { active: target.active, cityId: target.cityId }, newValue: data });
    refresh();
    return { ok: "Compte mis à jour." };
  } catch (e) {
    return fail(e);
  }
}

export async function resendInvite(_: ActionState, fd: FormData): Promise<ActionState> {
  try {
    const actor = await requireUserAction(NATIONAL);
    const user = await db.user.findUnique({ where: { id: str(fd, "id") } });
    if (!user) throw new AppError("Utilisateur introuvable.");
    if (actor.role !== "SUPER_ADMIN" && user.role !== "CITY_PRESIDENT") throw new AppError("Action réservée à l'administrateur technique.");
    const token = await issueInvite(user.id);
    await audit({ userId: actor.id, action: "USER_INVITE_SENT", entity: "User", entityId: user.id });
    after(() => sendInvite(user.email, user.name, token));
    return { ok: "Lien d'activation / réinitialisation envoyé par e-mail." };
  } catch (e) {
    return fail(e);
  }
}

// ───────────── Demandes d'inscription ─────────────
export async function reviewRequest(_: ActionState, fd: FormData): Promise<ActionState> {
  try {
    const actor = await requireUserAction(NATIONAL);
    const id = str(fd, "id");
    const approve = str(fd, "decision") === "approve";
    const comment = str(fd, "comment");
    const r = await db.presidentRequest.findUnique({ where: { id } });
    if (!r || r.status !== "PENDING") throw new AppError("Demande introuvable ou déjà traitée.");
    if (!approve && comment.length < 3) throw new AppError("Indiquez un motif de rejet.");

    if (approve) {
      if (await db.user.findUnique({ where: { email: r.email } })) throw new AppError("Un compte existe déjà avec cet e-mail.");
      const user = await db.user.create({ data: { name: r.name, email: r.email, phone: r.phone, role: "CITY_PRESIDENT", cityId: r.cityId } });
      const token = await issueInvite(user.id);
      after(() => sendInvite(r.email, r.name, token, true));
    } else {
      after(() => notifyRequestRejected(r.email, r.name, comment));
    }
    await db.presidentRequest.update({ where: { id }, data: { status: approve ? "APPROVED" : "REJECTED", reviewedById: actor.id, reviewedAt: new Date(), comment: comment || null } });
    await audit({ userId: actor.id, action: approve ? "REQUEST_APPROVED" : "REQUEST_REJECTED", entity: "PresidentRequest", entityId: id, newValue: { email: r.email, cityId: r.cityId }, reason: comment || null });
    refresh();
    return { ok: approve ? "Demande approuvée : le compte est créé et l'invitation envoyée." : "Demande rejetée." };
  } catch (e) {
    return fail(e);
  }
}

// ───────────── Catalogue & tarifs ─────────────
export async function savePackType(_: ActionState, fd: FormData): Promise<ActionState> {
  try {
    const u = await requireUserAction(NATIONAL);
    const id = str(fd, "id"), name = str(fd, "name");
    const price = money(fd, "price");
    if (name.length < 2) throw new AppError("Nom invalide.");
    const active = str(fd, "active") !== "false";
    const requiresVariant = fd.get("requiresVariant") === "on";
    const mandatory = fd.get("mandatory") === "on";
    if (id) {
      const old = await db.packType.findUnique({ where: { id } });
      await db.packType.update({ where: { id }, data: { name, price, active, requiresVariant, mandatory } });
      await audit({ userId: u.id, action: "CATALOG_UPDATED", entity: "PackType", entityId: id, oldValue: { name: old?.name, price: Number(old?.price), active: old?.active }, newValue: { name, price, active, requiresVariant, mandatory } });
    } else {
      const count = await db.packType.count();
      const c = await db.packType.create({ data: { name, price, requiresVariant, mandatory, sortOrder: count + 1 } });
      await audit({ userId: u.id, action: "CATALOG_UPDATED", entity: "PackType", entityId: c.id, newValue: { name, price, requiresVariant, mandatory } });
    }
    refresh();
    return { ok: "Enregistré (les commandes existantes gardent leur ancien prix)." };
  } catch (e) {
    return fail(e);
  }
}

type SimpleModel = "color" | "size" | "paymentMethod";
export async function saveSimple(_: ActionState, fd: FormData): Promise<ActionState> {
  try {
    const u = await requireUserAction(NATIONAL);
    const model = str(fd, "model") as SimpleModel;
    if (!["color", "size", "paymentMethod"].includes(model)) throw new AppError("Type invalide.");
    const id = str(fd, "id"), name = str(fd, "name");
    if (name.length < 1) throw new AppError("Nom invalide.");
    const hex = str(fd, "hex") || null;
    const active = str(fd, "active") !== "false";
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const m = db[model] as any;
    if (id) {
      await m.update({ where: { id }, data: { name, active, ...(model === "color" ? { hex } : {}) } });
    } else {
      const sortOrder = (await m.count()) + 1;
      await m.create({ data: { name, sortOrder, ...(model === "color" ? { hex } : {}) } });
    }
    await audit({ userId: u.id, action: "CATALOG_UPDATED", entity: model, entityId: id || null, newValue: { name, active } });
    refresh();
    return { ok: "Enregistré." };
  } catch (e) {
    return fail(e);
  }
}

// ───────────── Paramètres ─────────────
export async function saveSettings(_: ActionState, fd: FormData): Promise<ActionState> {
  try {
    const u = await requireUserAction(NATIONAL);
    const updates: Partial<Record<SettingKey, string>> = {};
    const allowed: SettingKey[] = ["ordersOpen", "deadline", "senderName", "extraNotifyEmail", "depositAmount"];
    for (const k of allowed) if (fd.has(k)) updates[k] = str(fd, k);
    // Le quota d'e-mails est un paramètre technique réservé au SUPER_ADMIN.
    if (fd.has("emailMonthlyQuota")) {
      if (u.role !== "SUPER_ADMIN") throw new AppError("Paramètre réservé à l'administrateur technique.");
      const q = Number(str(fd, "emailMonthlyQuota"));
      if (!Number.isInteger(q) || q < 1) throw new AppError("Quota invalide.");
      updates.emailMonthlyQuota = String(q);
    }
    if (updates.depositAmount !== undefined && (!isFinite(Number(updates.depositAmount)) || Number(updates.depositAmount) < 0)) throw new AppError("Montant de confirmation invalide.");
    if (updates.extraNotifyEmail && !/^\S+@\S+\.\S+$/.test(updates.extraNotifyEmail)) throw new AppError("Adresse e-mail de notification invalide.");
    if (updates.deadline && isNaN(new Date(`${updates.deadline}:00+01:00`).getTime())) throw new AppError("Date limite invalide.");
    for (const [k, v] of Object.entries(updates)) await setSetting(k as SettingKey, v);
    await audit({ userId: u.id, action: "SETTINGS_UPDATED", entity: "Setting", newValue: updates });
    refresh();
    return { ok: "Paramètres enregistrés." };
  } catch (e) {
    return fail(e);
  }
}

export async function retryEmails(): Promise<ActionState> {
  try {
    await requireUserAction(["SUPER_ADMIN"]);
    await db.emailLog.updateMany({ where: { status: "FAILED", attempts: { lt: 5 } }, data: { nextAttemptAt: null } });
    const n = await processPending(25);
    refresh();
    return { ok: `${n} e-mail(s) traité(s).` };
  } catch (e) {
    return fail(e);
  }
}
