import { requireUser, NATIONAL } from "@/lib/auth";
import { db } from "@/lib/db";
import { getRecap } from "@/lib/reports";
import { RecapView } from "@/components/recap-view";
import { PageHeader } from "@/components/ui";

export default async function Page({ searchParams }: { searchParams: Promise<{ city?: string }> }) {
  await requireUser(NATIONAL);
  const { city } = await searchParams;
  const [cities, recap] = await Promise.all([db.city.findMany({ orderBy: { name: "asc" } }), getRecap(city || undefined)]);
  return (
    <>
      <PageHeader title="Récapitulatifs fournisseur" subtitle="Calculés à partir des commandes validées uniquement (annulées et non validées exclues)." />
      <form className="mb-4 flex gap-2">
        <select name="city" defaultValue={city ?? ""} className="input !w-auto"><option value="">Global (toutes les villes)</option>{cities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
        <button className="btn-outline">Afficher</button>
      </form>
      <RecapView recap={recap} exportQuery={city ? `kind=recap&cityId=${city}` : "kind=recap"} />
    </>
  );
}
