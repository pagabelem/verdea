// Importable côté client ET serveur (aucune dépendance serveur ici).
import { z } from "zod";

export const itemSchema = z.object({
  packTypeId: z.string().min(1, "Choisissez un type de pack"),
  colorId: z.string().min(1, "Choisissez une couleur"),
  sizeId: z.string().min(1, "Choisissez une taille"),
  quantity: z.number({ invalid_type_error: "Quantité invalide" }).int("Quantité invalide").min(1, "Quantité minimale : 1").max(50, "Quantité maximale : 50"),
});

export const orderSchema = z.object({
  cityId: z.string().optional(),
  customerName: z.string().trim().min(3, "Nom et prénom obligatoires").max(120),
  phone: z.string().trim().regex(/^\+?[0-9\s.\-()]{8,20}$/, "Numéro de téléphone invalide"),
  email: z.string().trim().email("Adresse e-mail invalide").optional().or(z.literal("")),
  items: z.array(itemSchema).min(1, "Ajoutez au moins un pack").max(30, "Trop de lignes dans la commande"),
  website: z.string().optional(), // champ piège anti-robots (doit rester vide)
  confirmDuplicate: z.boolean().optional(),
  reason: z.string().trim().max(300).optional(),
});
export type OrderInput = z.infer<typeof orderSchema>;

export const paymentSchema = z.object({
  orderId: z.string().min(1),
  amount: z.number({ invalid_type_error: "Montant invalide" }).positive("Le montant doit être positif").max(1_000_000),
  methodId: z.string().min(1, "Choisissez un mode de paiement"),
  paidAt: z.string().min(1, "Date obligatoire"),
  reference: z.string().trim().max(100).optional(),
  proofUrl: z.string().trim().url("Lien de justificatif invalide").max(500).optional().or(z.literal("")),
});

export const passwordSchema = z
  .string()
  .min(10, "Le mot de passe doit contenir au moins 10 caractères")
  .max(100)
  .regex(/[a-zA-Z]/, "Le mot de passe doit contenir une lettre")
  .regex(/[0-9]/, "Le mot de passe doit contenir un chiffre");
