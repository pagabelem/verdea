import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { getSettings, depositOf } from "@/lib/settings";
import { ORDER_STATUSES } from "@/lib/utils";
import { finance } from "@/lib/finance";
import { formatDate, formatMAD, ORIGIN_LABEL } from "@/lib/utils";
import { OrderBadge, FinanceBadge, Empty, TableWrap } from "./ui";

export type OrderFilters = { q?: string; status?: string; origin?: string; city?: string; from?: string; to?: string; page?: string };
const PAGE_SIZE = 40;

export function OrderFilterForm({ filters, cities }: { filters: OrderFilters; cities?: { id: string; name: string }[] }) {
  return (
    <form method="get" className="card mb-4 grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
      <input name="q" defaultValue={filters.q} placeholder="N°, nom ou WhatsApp" className="input sm:col-span-2" />
      {cities && (
        <select name="city" defaultValue={filters.city ?? ""} className="input">
          <option value="">Toutes les villes</option>
          {cities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      )}
      <select name="status" defaultValue={filters.status ?? ""} className="input">
        <option value="">Tous les statuts</option>
        <option value="PENDING_PAYMENT">En attente de paiement</option>
        <option value="PRESIDENT_VALIDATED">Validée par le président</option>
        <option value="VALIDATED">Validée</option>
        <option value="DELIVERED">Livrée</option>
        <option value="REJECTED">Rejetée</option>
        <option value="CANCELLED">Annulée</option>
      </select>
      <select name="origin" defaultValue={filters.origin ?? ""} className="input">
        <option value="">Toutes origines</option>
        <option value="PUBLIC">Jeune</option>
        <option value="PRESIDENT">Président</option>
      </select>
      <input type="date" name="from" defaultValue={filters.from} className="input" aria-label="Du" />
      <input type="date" name="to" defaultValue={filters.to} className="input" aria-label="Au" />
      <div className="flex gap-2">
        <button className="btn-primary">Filtrer</button>
        <Link href="?" className="btn-outline">Réinitialiser</Link>
      </div>
    </form>
  );
}

export async function OrdersTable({ base, filters, scopeCityId }: { base: string; filters: OrderFilters; scopeCityId?: string }) {
  const where: Prisma.OrderWhereInput = { ...(scopeCityId ? { cityId: scopeCityId } : filters.city ? { cityId: filters.city } : {}) };
  if (filters.status && (ORDER_STATUSES as readonly string[]).includes(filters.status)) where.status = filters.status as Prisma.OrderWhereInput["status"];
  if (filters.origin && ["PUBLIC", "PRESIDENT"].includes(filters.origin)) where.origin = filters.origin as Prisma.OrderWhereInput["origin"];
  if (filters.q) {
    const q = filters.q.trim();
    where.OR = [{ orderNumber: { contains: q, mode: "insensitive" } }, { customerName: { contains: q, mode: "insensitive" } }, { phone: { contains: q.replace(/[\s.\-()]/g, "") } }];
  }
  const createdAt: Prisma.DateTimeFilter = {};
  if (filters.from) createdAt.gte = new Date(`${filters.from}T00:00:00+01:00`);
  if (filters.to) createdAt.lte = new Date(`${filters.to}T23:59:59+01:00`);
  if (filters.from || filters.to) where.createdAt = createdAt;

  const page = Math.max(1, Number(filters.page) || 1);
  const deposit = depositOf(await getSettings());
  const [rows, count] = await Promise.all([
    db.order.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE, include: { city: true, items: true, payments: true } }),
    db.order.count({ where }),
  ]);
  const pages = Math.max(1, Math.ceil(count / PAGE_SIZE));
  const qs = (p: number) => new URLSearchParams({ ...Object.fromEntries(Object.entries(filters).filter(([, v]) => v)), page: String(p) }).toString();

  if (!rows.length) return <Empty>Aucune commande ne correspond à votre recherche.</Empty>;
  return (
    <>
      <TableWrap>
        <table className="tbl">
          <thead><tr><th>N°</th><th>Date</th><th>Ville</th><th>Commanditaire</th><th>WhatsApp</th><th>Packs</th><th>Montant</th><th>Reçu</th><th>Statut</th><th>Paiement</th><th>Origine</th></tr></thead>
          <tbody>
            {rows.map((o) => {
              const f = finance(o, deposit);
              return (
                <tr key={o.id} className="hover:bg-gray-50">
                  <td><Link className="font-medium text-brand-700 hover:underline" href={`${base}/commandes/${o.id}`}>{o.orderNumber}</Link></td>
                  <td className="whitespace-nowrap">{formatDate(o.createdAt)}</td>
                  <td>{o.city.name}</td>
                  <td>{o.customerName}</td>
                  <td className="whitespace-nowrap">{o.phone}</td>
                  <td>{f.packs}</td>
                  <td className="whitespace-nowrap">{formatMAD(f.total)}</td>
                  <td className="whitespace-nowrap">{formatMAD(f.confirmed)}</td>
                  <td><OrderBadge status={o.status} /></td>
                  <td><FinanceBadge status={f.paymentStatus} /></td>
                  <td className="text-xs">{ORIGIN_LABEL[o.origin]}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </TableWrap>
      <div className="mt-3 flex items-center justify-between text-sm text-gray-600">
        <span>{count} commande(s) – page {page}/{pages}</span>
        <div className="flex gap-2">
          {page > 1 && <Link className="btn-outline btn-sm" href={`?${qs(page - 1)}`}>← Précédente</Link>}
          {page < pages && <Link className="btn-outline btn-sm" href={`?${qs(page + 1)}`}>Suivante →</Link>}
        </div>
      </div>
    </>
  );
}
