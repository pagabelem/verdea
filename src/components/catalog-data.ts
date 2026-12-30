import { db } from "@/lib/db";
import { num } from "@/lib/finance";
import { getSettings, depositOf } from "@/lib/settings";
import type { Catalog } from "./order-form";

export async function getCatalog(): Promise<Catalog> {
  const [packTypes, colors, sizes, settings] = await Promise.all([
    db.packType.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } }),
    db.color.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } }),
    db.size.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } }),
    getSettings(),
  ]);
  return {
    packTypes: packTypes.map((p) => ({ id: p.id, name: p.name, price: num(p.price), requiresVariant: p.requiresVariant, mandatory: p.mandatory })),
    colors: colors.map((c) => ({ id: c.id, name: c.name, hex: c.hex })),
    sizes: sizes.map((s) => ({ id: s.id, name: s.name })),
    deposit: depositOf(settings),
  };
}
