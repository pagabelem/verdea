import Link from "next/link";
import type { AuthUser } from "@/lib/auth";
import { ROLE_LABEL } from "@/lib/utils";
import { logout } from "@/actions/auth";

type NavItem = { href: string; label: string };

export function navFor(role: AuthUser["role"]): NavItem[] {
  if (role === "CITY_PRESIDENT") {
    return [
      { href: "/president/dashboard", label: "Tableau de bord" },
      { href: "/president/commandes", label: "Commandes" },
      { href: "/president/commandes/nouvelle", label: "Nouvelle commande" },
      { href: "/president/paiements", label: "Paiements" },
      { href: "/president/rapports", label: "Rapports" },
      { href: "/president/profil", label: "Profil" },
    ];
  }
  const b = role === "SUPER_ADMIN" ? "/super-admin" : "/admin";
  const items: NavItem[] = [
    { href: `${b}/dashboard`, label: "Tableau de bord" },
    { href: `${b}/commandes`, label: "Commandes" },
    { href: `${b}/paiements`, label: "Paiements" },
    { href: `${b}/villes`, label: "Villes" },
    { href: `${b}/utilisateurs`, label: "Utilisateurs" },
    { href: `${b}/demandes`, label: "Demandes" },
    { href: `${b}/rapports`, label: "Rapports" },
    { href: `${b}/parametres`, label: "Paramètres" },
  ];
  if (role === "SUPER_ADMIN") {
    items.push({ href: "/super-admin/configuration", label: "Configuration" }, { href: "/super-admin/journaux", label: "Journaux" }, { href: "/super-admin/emails", label: "E-mails" });
  }
  return items;
}

export function AppShell({ user, children }: { user: AuthUser; children: React.ReactNode }) {
  const items = navFor(user.role);
  return (
    <div className="min-h-screen">
      <header className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-3">
          <div className="flex items-center gap-3">
            <span className="rounded-lg bg-brand-700 px-2.5 py-1 text-sm font-bold text-white">VERDÉA</span>
            <span className="hidden text-sm text-gray-500 sm:inline">{ROLE_LABEL[user.role]}{user.city ? ` – ${user.city.name}` : ""}</span>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <span className="text-gray-700">{user.name}</span>
            <form action={logout}>
              <button className="btn-outline btn-sm" type="submit">Déconnexion</button>
            </form>
          </div>
        </div>
        <nav className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 pb-2" aria-label="Navigation principale">
          {items.map((i) => (
            <Link key={i.href} href={i.href} className="whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-brand-50 hover:text-brand-800">
              {i.label}
            </Link>
          ))}
        </nav>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-6">{children}</main>
    </div>
  );
}
