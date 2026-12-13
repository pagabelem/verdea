import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { Dashboard } from "@/components/dashboard";
import { PageHeader } from "@/components/ui";

export default async function Page() {
  const user = await requireUser(["CITY_PRESIDENT"]);
  return (
    <>
      <PageHeader title={`Tableau de bord – ${user.city!.name}`} actions={<Link href="/president/commandes/nouvelle" className="btn-primary">+ Nouvelle commande</Link>} />
      <Dashboard cityId={user.cityId!} />
    </>
  );
}
