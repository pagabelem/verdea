import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { AppShell } from "@/components/shell";

export default async function Layout({ children }: { children: React.ReactNode }) {
  const user = await requireUser(["CITY_PRESIDENT"]);
  const path = (await headers()).get("x-pathname") ?? "";
  // Profil obligatoire : sans numéro WhatsApp, le président ne peut rien gérer.
  if (!user.phone && !path.startsWith("/president/profil")) redirect("/president/profil?required=1");
  return <AppShell user={user}>{children}</AppShell>;
}
