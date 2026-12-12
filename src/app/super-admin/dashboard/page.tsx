import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { sentThisMonth, smtpConfigured } from "@/lib/email";
import { getSettings } from "@/lib/settings";
import { Dashboard } from "@/components/dashboard";
import { PageHeader, StatCard } from "@/components/ui";

export default async function Page() {
  await requireUser(["SUPER_ADMIN"]);
  const [users, pendingMails, failedMails, sent, s] = await Promise.all([
    db.user.count({ where: { active: true } }),
    db.emailLog.count({ where: { status: "PENDING" } }),
    db.emailLog.count({ where: { status: "FAILED" } }),
    sentThisMonth(),
    getSettings(),
  ]);
  return (
    <div className="space-y-6">
      <PageHeader title="Supervision générale" />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="Comptes actifs" value={users} />
        <StatCard label="E-mails envoyés ce mois" value={`${sent} / ${s.emailMonthlyQuota}`} tone={sent >= Number(s.emailMonthlyQuota) * 0.9 ? "bad" : "ok"} />
        <StatCard label="E-mails en attente" value={pendingMails} tone="warn" />
        <StatCard label="E-mails en échec" value={failedMails} tone={failedMails ? "bad" : undefined} />
        <StatCard label="SMTP" value={smtpConfigured() ? "Configuré" : "Non configuré"} tone={smtpConfigured() ? "ok" : "bad"} />
        <StatCard label="Commandes" value={s.ordersOpen === "true" ? "Ouvertes" : "Fermées"} />
      </div>
      <Dashboard base="/super-admin" />
    </div>
  );
}
