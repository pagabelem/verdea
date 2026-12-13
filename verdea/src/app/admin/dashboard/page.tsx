import { requireUser, NATIONAL, basePathFor } from "@/lib/auth";
import { Dashboard } from "@/components/dashboard";
import { PageHeader } from "@/components/ui";

export default async function Page() {
  const user = await requireUser(NATIONAL);
  return (
    <>
      <PageHeader title="Tableau de bord national" />
      <Dashboard base={basePathFor(user.role)} />
    </>
  );
}
