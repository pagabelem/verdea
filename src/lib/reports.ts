import ExcelJS from "exceljs";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { db } from "./db";
import { num } from "./finance";

export type RecapRow = { pack: string; color: string; size: string; quantity: number };
export type Recap = {
  rows: RecapRow[];
  byPack: { label: string; quantity: number }[];
  byColor: { label: string; quantity: number }[];
  bySize: { label: string; quantity: number }[];
  total: number;
  validatedOrders: number;
  pendingOrders: number;
  generatedAt: Date;
  scopeLabel: string;
};

/** Récapitulatif fournisseur : UNIQUEMENT les commandes VALIDÉES (annulées et non validées exclues). */
export async function getRecap(cityId?: string): Promise<Recap> {
  const FINAL = ["VALIDATED", "DELIVERED"] as ("VALIDATED" | "DELIVERED")[];
  const where = { order: { status: { in: FINAL }, ...(cityId ? { cityId } : {}) } };
  const [groups, packs, colors, sizes, validatedOrders, pendingOrders, city] = await Promise.all([
    db.orderItem.groupBy({ by: ["packTypeId", "colorId", "sizeId"], where, _sum: { quantity: true } }),
    db.packType.findMany(), db.color.findMany(), db.size.findMany(),
    db.order.count({ where: { status: { in: FINAL }, ...(cityId ? { cityId } : {}) } }),
    db.order.count({ where: { status: { in: ["PENDING_PAYMENT", "PRESIDENT_VALIDATED"] }, ...(cityId ? { cityId } : {}) } }),
    cityId ? db.city.findUnique({ where: { id: cityId } }) : null,
  ]);
  const P = new Map(packs.map((x) => [x.id, x])), C = new Map(colors.map((x) => [x.id, x])), S = new Map(sizes.map((x) => [x.id, x]));
  const rows = groups
    .map((g) => ({
      pack: P.get(g.packTypeId)!, color: g.colorId ? C.get(g.colorId) : undefined, size: g.sizeId ? S.get(g.sizeId) : undefined, quantity: g._sum.quantity ?? 0,
    }))
    .sort((a, b) => a.pack.sortOrder - b.pack.sortOrder || (a.color?.sortOrder ?? 0) - (b.color?.sortOrder ?? 0) || (a.size?.sortOrder ?? 0) - (b.size?.sortOrder ?? 0))
    .map((r) => ({ pack: r.pack.name, color: r.color?.name ?? "—", size: r.size?.name ?? "—", quantity: r.quantity }));

  const agg = (key: "pack" | "color" | "size") => {
    const m = new Map<string, number>();
    for (const r of rows) m.set(r[key], (m.get(r[key]) ?? 0) + r.quantity);
    return [...m].map(([label, quantity]) => ({ label, quantity }));
  };
  return {
    rows, byPack: agg("pack"), byColor: agg("color"), bySize: agg("size"),
    total: rows.reduce((s, r) => s + r.quantity, 0),
    validatedOrders, pendingOrders, generatedAt: new Date(),
    scopeLabel: city ? `Ville de ${city.name}` : "Récapitulatif national",
  };
}

/** Détail par ville (rapport global). */
export async function getRecapByCity() {
  const items = await db.orderItem.findMany({
    where: { order: { status: { in: ["VALIDATED", "DELIVERED"] } } },
    select: { quantity: true, packType: { select: { name: true, sortOrder: true } }, color: { select: { name: true, sortOrder: true } }, size: { select: { name: true, sortOrder: true } }, order: { select: { city: { select: { name: true } } } } },
  });
  const m = new Map<string, { city: string; pack: string; color: string; size: string; quantity: number; k: number[] }>();
  for (const i of items) {
    const key = [i.order.city.name, i.packType.name, i.color?.name ?? "—", i.size?.name ?? "—"].join("|");
    const cur = m.get(key);
    if (cur) cur.quantity += i.quantity;
    else m.set(key, { city: i.order.city.name, pack: i.packType.name, color: i.color?.name ?? "—", size: i.size?.name ?? "—", quantity: i.quantity, k: [i.packType.sortOrder, i.color?.sortOrder ?? 0, i.size?.sortOrder ?? 0] });
  }
  return [...m.values()].sort((a, b) => a.city.localeCompare(b.city) || a.k[0] - b.k[0] || a.k[1] - b.k[1] || a.k[2] - b.k[2]);
}

export const recapToText = (r: Recap) =>
  [`ECO KIT – ${r.scopeLabel}`, `Généré le ${r.generatedAt.toLocaleString("fr-FR", { timeZone: "Africa/Casablanca" })}`, "", ...r.rows.map((x) => `${x.pack} | ${x.color} | ${x.size} : ${x.quantity}`), "", `TOTAL : ${r.total} packs`].join("\n");

const fmtDate = (d: Date) => new Intl.DateTimeFormat("fr-FR", { dateStyle: "short", timeStyle: "short", timeZone: "Africa/Casablanca" }).format(d);
const pdfSafe = (s: string) => s.replace(/[\u00a0\u202f]/g, " ").replace(/[’‘]/g, "'");

// ───────────────────────── EXCEL ─────────────────────────
function styleHeader(row: ExcelJS.Row) {
  row.font = { bold: true, color: { argb: "FFFFFFFF" } };
  row.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF15803D" } };
}

export async function recapToExcel(r: Recap, byCity?: Awaited<ReturnType<typeof getRecapByCity>>) {
  const wb = new ExcelJS.Workbook();
  wb.creator = "ECO KIT";
  const ws = wb.addWorksheet("Récapitulatif");
  ws.addRow([`ECO KIT – ${r.scopeLabel}`]).font = { bold: true, size: 14 };
  ws.addRow([`Généré le ${fmtDate(r.generatedAt)} – commandes validées uniquement (${r.validatedOrders})`]);
  ws.addRow([]);
  styleHeader(ws.addRow(["Type de pack", "Couleur", "Taille", "Quantité"]));
  r.rows.forEach((x) => ws.addRow([x.pack, x.color, x.size, x.quantity]));
  const t = ws.addRow(["TOTAL", "", "", r.total]);
  t.font = { bold: true };
  ws.columns = [{ width: 22 }, { width: 16 }, { width: 12 }, { width: 12 }];

  const ws2 = wb.addWorksheet("Totaux");
  for (const [title, list] of [["Par type de pack", r.byPack], ["Par couleur", r.byColor], ["Par taille", r.bySize]] as const) {
    styleHeader(ws2.addRow([title, "Quantité"]));
    list.forEach((x) => ws2.addRow([x.label, x.quantity]));
    ws2.addRow([]);
  }
  ws2.columns = [{ width: 24 }, { width: 12 }];

  if (byCity) {
    const ws3 = wb.addWorksheet("Par ville");
    styleHeader(ws3.addRow(["Ville", "Type de pack", "Couleur", "Taille", "Quantité"]));
    byCity.forEach((x) => ws3.addRow([x.city, x.pack, x.color, x.size, x.quantity]));
    ws3.columns = [{ width: 20 }, { width: 20 }, { width: 14 }, { width: 10 }, { width: 10 }];
  }
  return Buffer.from(await wb.xlsx.writeBuffer());
}

export async function paymentsExcel(cityId?: string) {
  const rows = await db.payment.findMany({
    where: { order: cityId ? { cityId } : {} },
    include: { order: { include: { city: true } }, method: true, recordedBy: true, validatedBy: true },
    orderBy: { createdAt: "desc" },
  });
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("Paiements");
  styleHeader(ws.addRow(["Commande", "Ville", "Commanditaire", "Téléphone", "Montant (MAD)", "Mode", "Date paiement", "Référence", "Statut", "Encaissé par", "Annulé par", "Date annulation", "Commentaire"]));
  const st: Record<string, string> = { PENDING: "En attente", CONFIRMED: "Encaissé", REJECTED: "Annulé" };
  rows.forEach((p) =>
    ws.addRow([p.order.orderNumber, p.order.city.name, p.order.customerName, p.order.phone, num(p.amount), p.method.name, fmtDate(p.paidAt), p.reference ?? "", st[p.status], p.recordedBy.name, p.validatedBy?.name ?? "", p.validatedAt ? fmtDate(p.validatedAt) : "", p.comment ?? ""]),
  );
  ws.columns = [14, 16, 24, 16, 14, 16, 18, 18, 12, 20, 20, 18, 30].map((width) => ({ width }));
  return Buffer.from(await wb.xlsx.writeBuffer());
}

// ───────────────────────── PDF ─────────────────────────
export function recapToPdf(r: Recap): Buffer {
  const doc = new jsPDF();
  doc.setFontSize(18);
  doc.setTextColor(21, 128, 61);
  doc.text("ECO KIT - Recapitulatif fournisseur", 14, 18);
  doc.setFontSize(11);
  doc.setTextColor(40);
  doc.text(pdfSafe(r.scopeLabel), 14, 26);
  doc.setFontSize(9);
  doc.text(pdfSafe(`Genere le ${fmtDate(r.generatedAt)} - commandes validees : ${r.validatedOrders} - en attente : ${r.pendingOrders}`), 14, 32);

  const head = { fillColor: [21, 128, 61] as [number, number, number] };
  autoTable(doc, {
    startY: 38,
    head: [["Type de pack", "Couleur", "Taille", "Quantite"]],
    body: [...r.rows.map((x) => [pdfSafe(x.pack), pdfSafe(x.color), pdfSafe(x.size), String(x.quantity)]), [{ content: "TOTAL", colSpan: 3, styles: { fontStyle: "bold" } }, { content: String(r.total), styles: { fontStyle: "bold" } }]],
    headStyles: head,
    styles: { fontSize: 10 },
  });
  let y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 10;
  for (const [title, list] of [["Par type de pack", r.byPack], ["Par couleur", r.byColor], ["Par taille", r.bySize]] as const) {
    if (y > 250) { doc.addPage(); y = 20; }
    autoTable(doc, { startY: y, head: [[title, "Quantite"]], body: list.map((x) => [pdfSafe(x.label), String(x.quantity)]), headStyles: head, styles: { fontSize: 10 }, tableWidth: 90 });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;
  }
  return Buffer.from(doc.output("arraybuffer"));
}
