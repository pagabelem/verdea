import { requireUser } from "@/lib/auth";
import { getRecap } from "@/lib/reports";
import { RecapView } from "@/components/recap-view";
import { PageHeader } from "@/components/ui";

export default async function Page() {
  const user = await requireUser(["CITY_PRESIDENT"]);
  const recap = await getRecap(user.cityId!);
  return (
    <>
      <PageHeader title="Récapitulatif de ma ville" subtitle="Calculé à partir des commandes validées uniquement." />
      <RecapView recap={recap} exportQuery="kind=recap" />
    </>
  );
}
