import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { ACTION_LABEL } from "@/lib/audit";
import { formatDate } from "@/lib/utils";
import { PageHeader, TableWrap } from "@/components/ui";

export default async function Page({ searchParams }: { searchParams: Promise<{ action?: string; entity?: string }> }) {
  await requireUser(["SUPER_ADMIN"]);
  const sp = await searchParams;
  const logs = await db.auditLog.findMany({
    where: { ...(sp.action ? { action: sp.action } : {}), ...(sp.entity ? { entity: sp.entity } : {}) },
    include: { user: true }, orderBy: { createdAt: "desc" }, take: 300,
  });
  return (
    <>
      <PageHeader title="Journal d'activité" subtitle="300 derniers événements." />
      <form className="mb-3 flex gap-2">
        <select name="action" defaultValue={sp.action ?? ""} className="input !w-auto"><option value="">Toutes les actions</option>{Object.entries(ACTION_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        <button className="btn-outline">Filtrer</button>
      </form>
      <TableWrap>
        <table className="tbl">
          <thead><tr><th>Date</th><th>Utilisateur</th><th>Action</th><th>Élément</th><th>Détails</th></tr></thead>
          <tbody>
            {logs.map((l) => (
              <tr key={l.id}>
                <td className="whitespace-nowrap">{formatDate(l.createdAt)}</td><td>{l.user?.name ?? "Système"}</td><td>{ACTION_LABEL[l.action] ?? l.action}</td>
                <td className="text-xs">{l.entity}{l.entityId ? ` · ${l.entityId.slice(0, 8)}` : ""}</td>
                <td className="max-w-md text-xs">{l.reason && <p>Motif : {l.reason}</p>}{(l.oldValue || l.newValue) && <details><summary className="cursor-pointer">Voir</summary><pre className="whitespace-pre-wrap">{JSON.stringify({ avant: l.oldValue, apres: l.newValue }, null, 1)}</pre></details>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableWrap>
    </>
  );
}
