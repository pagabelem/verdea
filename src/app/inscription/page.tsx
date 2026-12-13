import Link from "next/link";
import { db } from "@/lib/db";
import { AuthLayout } from "@/components/auth-layout";
import { RequestAccountForm } from "@/components/auth-forms";

export const metadata = { title: "Créer un compte président" };

export default async function InscriptionPage() {
  const cities = await db.city.findMany({ where: { active: true }, orderBy: { name: "asc" }, select: { id: true, name: true } });
  return (
    <AuthLayout
      title="Créer un compte"
      subtitle="Demande de compte président de ville. Le responsable national l'examinera et vous préviendra par e-mail."
      footer={<>Vous avez déjà un compte ? <Link className="font-semibold text-jeeam-600 hover:underline" href="/login">Connexion</Link></>}
    >
      <RequestAccountForm cities={cities} />
    </AuthLayout>
  );
}
