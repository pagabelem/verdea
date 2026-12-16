import type { AuthUser } from "@/lib/auth";
import { ROLE_LABEL } from "@/lib/utils";
import { logout } from "@/actions/auth";
import { unreadCount } from "@/lib/notifications";
import { Wordmark } from "./brand";
import { Icon } from "./icons";
import { NavLinks, type NavItem } from "./nav-links";

export function navFor(role: AuthUser["role"], unread = 0): NavItem[] {
  if (role === "CITY_PRESIDENT") {
    return [
      { href: "/president/dashboard", label: "Tableau de bord", icon: "dashboard" },
      { href: "/president/commandes", label: "Commandes", icon: "orders" },
      { href: "/president/commandes/nouvelle", label: "Nouvelle commande", icon: "plus" },
      { href: "/president/paiements", label: "Paiements", icon: "pay" },
      { href: "/president/notifications", label: "Notifications", icon: "bell", badge: unread },
      { href: "/president/rapports", label: "Rapports", icon: "chart" },
      { href: "/president/profil", label: "Profil", icon: "user" },
    ];
  }
  const b = role === "SUPER_ADMIN" ? "/super-admin" : "/admin";
  const items: NavItem[] = [
    { href: `${b}/dashboard`, label: "Tableau de bord", icon: "dashboard" },
    { href: `${b}/commandes`, label: "Commandes", icon: "orders" },
    { href: `${b}/paiements`, label: "Paiements", icon: "pay" },
    { href: `${b}/notifications`, label: "Notifications", icon: "bell", badge: unread },
    { href: `${b}/communication`, label: "Communication", icon: "megaphone" },
    { href: `${b}/villes`, label: "Villes", icon: "city" },
    { href: `${b}/utilisateurs`, label: "Utilisateurs", icon: "users" },
    { href: `${b}/demandes`, label: "Demandes", icon: "inbox" },
    { href: `${b}/rapports`, label: "Rapports", icon: "chart" },
    { href: `${b}/parametres`, label: "Paramètres", icon: "sliders" },
  ];
  if (role === "SUPER_ADMIN") {
    items.push(
      { href: "/super-admin/configuration", label: "Configuration", icon: "shield" },
      { href: "/super-admin/journaux", label: "Journaux", icon: "log" },
      { href: "/super-admin/emails", label: "E-mails", icon: "mail" },
    );
  }
  return items;
}

function UserCard({ user }: { user: AuthUser }) {
  const initials = user.name.split(/\s+/).map((p) => p[0]).slice(0, 2).join("").toUpperCase();
  return (
    <div className="flex items-center gap-3">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-jeeam-500 to-lagoon-500 text-sm font-bold text-white">{initials}</span>
      <div className="min-w-0 leading-tight">
        <p className="truncate text-sm font-semibold">{user.name}</p>
        <p className="truncate text-xs opacity-70">{ROLE_LABEL[user.role]}{user.city ? ` · ${user.city.name}` : ""}</p>
      </div>
    </div>
  );
}

export async function AppShell({ user, children }: { user: AuthUser; children: React.ReactNode }) {
  const items = navFor(user.role, await unreadCount(user.id));
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[17rem_1fr]">
      {/* Menu latéral (ordinateur) */}
      <aside className="bg-night sticky top-0 hidden h-screen flex-col justify-between overflow-y-auto p-5 text-white lg:flex">
        <div className="space-y-8">
          <Wordmark href={items[0].href} light />
          <NavLinks items={items} variant="side" />
        </div>
        <div className="space-y-3 rounded-2xl bg-white/10 p-3 backdrop-blur">
          <UserCard user={user} />
          <form action={logout}>
            <button type="submit" className="btn-ghost-light btn-sm w-full"><Icon name="logout" className="h-4 w-4" />Déconnexion</button>
          </form>
        </div>
      </aside>

      <div className="min-w-0">
        {/* Barre du haut (mobile) */}
        <header className="sticky top-0 z-40 border-b border-ink-800/5 bg-cream-50/90 backdrop-blur-xl lg:hidden">
          <div className="flex items-center justify-between gap-2 px-3 py-2.5">
            <Wordmark href={items[0].href} />
            <form action={logout}><button type="submit" className="btn-outline btn-sm" aria-label="Déconnexion"><Icon name="logout" className="h-4 w-4" /></button></form>
          </div>
          <NavLinks items={items} variant="top" />
        </header>
        <main className="bg-hero min-h-screen px-4 py-6 sm:px-8 sm:py-8">
          <div className="mx-auto max-w-6xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
