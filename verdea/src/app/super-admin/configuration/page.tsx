import { requireUser } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { smtpConfigured, sentThisMonth } from "@/lib/email";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { saveSettings } from "@/actions/admin";
import { PageHeader } from "@/components/ui";

const yes = (b: boolean) => (b ? <span className="badge bg-brand-100 text-brand-800">Défini</span> : <span className="badge bg-red-100 text-red-700">Manquant</span>);

export default async function Page() {
  await requireUser(["SUPER_ADMIN"]);
  const [s, sent] = await Promise.all([getSettings(), sentThisMonth()]);
  const env = process.env;
  const rows: [string, boolean][] = [
    ["DATABASE_URL", !!env.DATABASE_URL], ["DIRECT_URL", !!env.DIRECT_URL], ["AUTH_SECRET", !!env.AUTH_SECRET], ["CRON_SECRET", !!env.CRON_SECRET], ["APP_URL", !!env.APP_URL],
    ["SMTP_HOST", !!env.SMTP_HOST], ["SMTP_PORT", !!env.SMTP_PORT], ["SMTP_USER", !!env.SMTP_USER], ["SMTP_PASS", !!env.SMTP_PASS], ["SMTP_FROM", !!env.SMTP_FROM],
  ];
  return (
    <div className="max-w-2xl space-y-6">
      <PageHeader title="Configuration technique" subtitle="Les secrets (SMTP, base de données…) se définissent uniquement dans les variables d'environnement Vercel : ils ne sont jamais affichés ni accessibles depuis le navigateur." />
      <section className="card">
        <h2 className="mb-3">Variables d'environnement</h2>
        <ul className="grid gap-2 sm:grid-cols-2">{rows.map(([k, v]) => <li key={k} className="flex items-center justify-between rounded border px-3 py-1.5 text-sm"><code>{k}</code>{yes(v)}</li>)}</ul>
        <p className="mt-3 text-sm">SMTP : {smtpConfigured() ? "configuré" : "non configuré"} · APP_URL : <code>{env.APP_URL ?? "—"}</code></p>
      </section>
      <section className="card">
        <h2 className="mb-3">Quota d'e-mails</h2>
        <p className="mb-3 text-sm text-gray-600">Envoyés ce mois : <b>{sent}</b>. Au-delà du quota, les e-mails restent en file d'attente jusqu'au mois suivant.</p>
        <ActionForm action={saveSettings} className="flex items-end gap-3">
          <div><label className="label">Quota mensuel</label><input name="emailMonthlyQuota" type="number" min={1} defaultValue={s.emailMonthlyQuota} className="input !w-32" /></div>
          <SubmitButton>Enregistrer</SubmitButton>
        </ActionForm>
      </section>
    </div>
  );
}
