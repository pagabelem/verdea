import { ZodError } from "zod";
import { Prisma } from "@prisma/client";

export class AppError extends Error {}
export class ForbiddenError extends AppError {
  constructor(msg = "Accès refusé.") {
    super(msg);
  }
}

export type ActionState = { ok?: string; error?: string; fields?: Record<string, string> } | null;

/** Transforme une exception en { error } affichable. Relance les redirections Next.js. */
export function fail(e: unknown): { error: string } {
  if (e && typeof e === "object" && "digest" in e && String((e as { digest: unknown }).digest).startsWith("NEXT_REDIRECT")) {
    throw e;
  }
  if (e instanceof ZodError) return { error: e.issues[0]?.message ?? "Données invalides." };
  if (e instanceof AppError) return { error: e.message };
  if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
    return { error: "Cette valeur existe déjà." };
  }
  console.error(e);
  return { error: "Une erreur est survenue. Veuillez réessayer." };
}
