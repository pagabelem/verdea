/* Données initiales : comptes, catalogue et paramètres.  Exécuter : npm run db:seed
   Le script est idempotent (relançable sans doublons). Les prix / villes / tailles ci-dessous
   sont des VALEURS D'EXEMPLE à remplacer dans /admin/parametres et /admin/villes. */
import { PrismaClient, type Role } from "@prisma/client";
import bcrypt from "bcryptjs";

const db = new PrismaClient();

async function ensureUser(email: string | undefined, name: string, password: string | undefined, role: Role) {
  if (!email || !password) return;
  const e = email.toLowerCase();
  const passwordHash = await bcrypt.hash(password, 10);
  await db.user.upsert({ where: { email: e }, update: {}, create: { email: e, name, passwordHash, role, active: true } });
  console.log(`✔ Compte ${role} : ${e}`);
}

async function main() {
  await ensureUser(process.env.SEED_ADMIN_EMAIL, process.env.SEED_ADMIN_NAME ?? "Administrateur", process.env.SEED_ADMIN_PASSWORD, "SUPER_ADMIN");
  await ensureUser(process.env.SEED_NATIONAL_EMAIL || undefined, process.env.SEED_NATIONAL_NAME ?? "Responsable national", process.env.SEED_NATIONAL_PASSWORD || undefined, "NATIONAL_MANAGER");

  for (const name of ["Meknès", "Rabat", "Casablanca"]) await db.city.upsert({ where: { name }, update: {}, create: { name } });

  // 4 produits. PRIX D'EXEMPLE à remplacer dans Paramètres. Le carnet et le stylo sont un seul produit, obligatoire.
  const packs = [
    { name: "Carnet", price: 50, requiresVariant: false, mandatory: false, sortOrder: 1 },
    { name: "Stylo", price: 50, requiresVariant: false, mandatory: false, sortOrder: 2 },
    { name: "Polo", price: 120, requiresVariant: true, mandatory: false, sortOrder: 3 },
    { name: "T-shirt", price: 100, requiresVariant: true, mandatory: false, sortOrder: 4 },
    { name: "Pull", price: 150, requiresVariant: true, mandatory: false, sortOrder: 5 },
    // Option facultative (prix modifiable dans Paramètres → Produits et prix)
    { name: "Gourde", price: 30, requiresVariant: false, mandatory: false, sortOrder: 6 },
  ];
  for (const p of packs) await db.packType.upsert({ where: { name: p.name }, update: {}, create: p });
  // L'ancien produit combiné « Carnet + Stylo » est remplacé par « Carnet » et « Stylo » séparés : on le désactive.
  await db.packType.updateMany({ where: { name: "Carnet + Stylo" }, data: { active: false, mandatory: false } });

  // Vraies couleurs des vêtements (modifiables dans Paramètres). Les anciennes couleurs d'exemple sont désactivées, pas supprimées.
  const colors = [
    { name: "Noir", hex: "#111111", sortOrder: 1 },
    { name: "Rouge", hex: "#c8102e", sortOrder: 2 },
    { name: "Blanc", hex: "#ffffff", sortOrder: 3 },
    { name: "Beige", hex: "#d8c3a0", sortOrder: 4 },
  ];
  await db.color.updateMany({ where: { name: { in: ["Vert", "Bleu"] } }, data: { active: false } });
  for (const c of colors) await db.color.upsert({ where: { name: c.name }, update: {}, create: c });

  for (const [i, name] of ["XS", "S", "M", "L", "XL", "XXL"].entries()) await db.size.upsert({ where: { name }, update: {}, create: { name, sortOrder: i + 1 } });

  for (const [i, name] of ["Espèces", "Virement bancaire", "Paiement mobile"].entries()) await db.paymentMethod.upsert({ where: { name }, update: {}, create: { name, sortOrder: i + 1 } });

  const defaults: Record<string, string> = { ordersOpen: "true", deadline: "", senderName: "ECO KIT – JEEAM", extraNotifyEmail: "", emailMonthlyQuota: "500", depositAmount: "100" };
  for (const [key, value] of Object.entries(defaults)) await db.setting.upsert({ where: { key }, update: {}, create: { key, value } });
  console.log("✔ Catalogue et paramètres initialisés");
}

main().then(() => db.$disconnect()).catch(async (e) => { console.error(e); await db.$disconnect(); process.exit(1); });
