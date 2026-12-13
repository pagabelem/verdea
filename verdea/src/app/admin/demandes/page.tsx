import { requireUser, NATIONAL } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/utils";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { reviewRequest } from "@/actions/admin";
import { PageHeader, Empty, TableWrap } from "@/components/ui";

export default async function Page() {
  await requireUser(NATIONAL);
  const rows = await db.presidentRequest.findMany({ include: { city: true, reviewedBy: true }, orderBy: [{ status: "asc" }, { createdAt: "desc" }], take: 200 });
  const label = { PENDING: "En attente", APPROVED: "Approuvée", REJECTED: "Rejetée" } as const;
  return (
    <>
      <PageHeader title="Demandes d'inscription des présidents" />
      {rows.length === 0 ? <Empty>Aucune demande.</Empty> : (
        <TableWrap>
          <table className="tbl">
            <thead><tr><th>Date</th><th>Nom</th><th>Contact</th><th>Ville</th><th>Statut</th><th>Décision</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className="whitespace-nowrap">{formatDate(r.createdAt)}</td><td className="font-medium">{r.name}</td><td>{r.email}<br /><span className="text-xs text-gray-500">{r.phone}</span></td><td>{r.city.name}</td>
                  <td>{label[r.status]}{r.reviewedBy && <p className="text-xs text-gray-500">par {r.reviewedBy.name}</p>}{r.comment && <p className="text-xs text-gray-600">{r.comment}</p>}</td>
                  <td>
                    {r.status === "PENDING" ? (
                      <div className="flex flex-col gap-2">
                        <ActionForm action={reviewRequest}><input type="hidden" name="id" value={r.id} /><input type="hidden" name="decision" value="approve" /><SubmitButton className="btn-primary btn-sm" pendingText="…">Approuver</SubmitButton></ActionForm>
                        <ActionForm action={reviewRequest} className="flex gap-1"><input type="hidden" name="id" value={r.id} /><input type="hidden" name="decision" value="reject" /><input name="comment" placeholder="Motif *" required minLength={3} className="input !py-1 text-xs" /><SubmitButton className="btn-danger btn-sm" pendingText="…">Rejeter</SubmitButton></ActionForm>
                      </div>
                    ) : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableWrap>
      )}
    </>
  );
}
