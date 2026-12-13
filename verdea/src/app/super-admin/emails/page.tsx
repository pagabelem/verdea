import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { sentThisMonth } from "@/lib/email";
import { getSettings } from "@/lib/settings";
import { formatDate } from "@/lib/utils";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { retryEmails } from "@/actions/admin";
import { PageHeader, TableWrap } from "@/components/ui";

export default async function Page() {
  await requireUser(["SUPER_ADMIN"]);
  const [logs, sent, s] = await Promise.all([db.emailLog.findMany({ orderBy: { createdAt: "desc" }, take: 200, select: { id: true, to: true, subject: true, status: true, attempts: true, lastError: true, createdAt: true, sentAt: true, template: true } }), sentThisMonth(), getSettings()]);
  const color = { SENT: "bg-brand-100 text-brand-800", PENDING: "bg-amber-100 text-amber-800", FAILED: "bg-red-100 text-red-700" } as const;
  return (
    <>
      <PageHeader title="Suivi des e-mails (SMTP)" subtitle={`Compteur mensuel : ${sent} / ${s.emailMonthlyQuota} e-mails envoyés.`} />
      <ActionForm action={retryEmails} className="mb-4"><SubmitButton className="btn-outline">Relancer les envois en attente / en échec</SubmitButton></ActionForm>
      <TableWrap>
        <table className="tbl">
          <thead><tr><th>Date</th><th>Destinataire</th><th>Sujet</th><th>Statut</th><th>Essais</th><th>Erreur</th></tr></thead>
          <tbody>
            {logs.map((l) => (
              <tr key={l.id}><td className="whitespace-nowrap">{formatDate(l.createdAt)}</td><td>{l.to}</td><td>{l.subject}</td><td><span className={`badge ${color[l.status]}`}>{l.status}</span></td><td>{l.attempts}</td><td className="max-w-xs text-xs text-red-700">{l.lastError ?? ""}</td></tr>
            ))}
          </tbody>
        </table>
      </TableWrap>
    </>
  );
}
