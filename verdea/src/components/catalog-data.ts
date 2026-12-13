import { db } from "@/lib/db";
import { num } from "@/lib/finance";
import type { Catalog } from "./order-form";

export async function getCatalog(): Promise<Catalog> {
  const [packTypes, colors, sizes] = await Promise.all([
    db.packType.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } }),
    db.color.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } }),
    db.size.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } }),
  ]);
  return {
    packTypes: packTypes.map((p) => ({ id: p.id, name: p.name, price: num(p.price), minAmount: num(p.minAmount) })),
    colors: colors.map((c) => ({ id: c.id, name: c.name })),
    sizes: sizes.map((s) => ({ id: s.id, name: s.name })),
  };
}
