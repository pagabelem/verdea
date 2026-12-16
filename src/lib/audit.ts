import type { Prisma, PrismaClient } from "@prisma/client";
import { db } from "./db";

type Client = PrismaClient | Prisma.TransactionClient;

export async function audit(
  e: {
    userId?: string | null;
    action: string;
    entity: string;
    entityId?: string | null;
    orderId?: string | null;
    oldValue?: unknown;
    newValue?: unknown;
    reason?: string | null;
  },
  client: Client = db,
) {
  await client.auditLog.create({
    data: {
      userId: e.userId ?? null,
      action: e.action,
      entity: e.entity,
      entityId: e.entityId ?? null,
      orderId: e.orderId ?? null,
      oldValue: (e.oldValue ?? undefined) as Prisma.InputJsonValue | undefined,
      newValue: (e.newValue ?? undefined) as Prisma.InputJsonValue | undefined,
      reason: e.reason ?? null,
    },
  });
}

export const ACTION_LABEL: Record<string, string> = {
  ORDER_CREATED: "Commande créée",
  ORDER_UPDATED: "Commande modifiée",
  ORDER_CANCELLED: "Commande annulée",
  ORDER_STATUS_CHANGED: "Statut de commande modifié",
  PAYMENT_RECORDED: "Paiement enregistré",
  PAYMENT_CANCELLED: "Paiement annulé",
  ORDER_PRESIDENT_VALIDATED: "Commande validée par le président",
  ORDER_VALIDATED: "Commande validée définitivement",
  ORDER_REJECTED: "Commande rejetée",
  ORDER_DELIVERED: "Commande livrée",
  BROADCAST_SENT: "Message / relance envoyé(e)",
  CITY_CREATED: "Ville créée",
  CITY_UPDATED: "Ville modifiée",
  USER_CREATED: "Compte créé",
  USER_UPDATED: "Compte modifié",
  USER_INVITE_SENT: "Invitation renvoyée",
  USER_ACTIVATED: "Compte activé par l'utilisateur",
  REQUEST_APPROVED: "Demande d'inscription approuvée",
  REQUEST_REJECTED: "Demande d'inscription rejetée",
  SETTINGS_UPDATED: "Paramètres modifiés",
  CATALOG_UPDATED: "Catalogue / tarifs modifiés",
  LOGIN: "Connexion",
};
