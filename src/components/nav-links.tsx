"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "./icons";
import { cn } from "@/lib/utils";

export type NavItem = { href: string; label: string; icon: string; badge?: number };

export function NavLinks({ items, variant }: { items: NavItem[]; variant: "side" | "top" }) {
  const path = usePathname();
  // Un lien est actif s'il correspond exactement ou s'il est le préfixe le plus long de l'URL courante.
  const best = items.filter((i) => path === i.href || path.startsWith(i.href + "/")).sort((a, b) => b.href.length - a.href.length)[0];
  return (
    <nav aria-label="Navigation principale" className={variant === "side" ? "flex flex-col gap-1" : "flex gap-1 overflow-x-auto px-3 pb-2"}>
      {items.map((i) => {
        const active = best?.href === i.href;
        return (
          <Link
            key={i.href}
            href={i.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-3 whitespace-nowrap rounded-xl text-sm font-medium transition",
              variant === "side" ? "px-3 py-2.5" : "px-3 py-2",
              active
                ? variant === "side" ? "bg-white text-ink-800 shadow-lg" : "bg-ink-800 text-white"
                : variant === "side" ? "text-white/75 hover:bg-white/10 hover:text-white" : "text-ink-700 hover:bg-cream-200",
            )}
          >
            <Icon name={i.icon} className={cn("h-[18px] w-[18px]", active && variant === "side" && "text-jeeam-600")} />
            {i.label}
            {!!i.badge && <span className="ml-auto inline-flex min-w-[1.35rem] justify-center rounded-full bg-jeeam-500 px-1.5 py-0.5 text-[11px] font-bold text-white animate-pop">{i.badge > 99 ? "99+" : i.badge}</span>}
          </Link>
        );
      })}
    </nav>
  );
}
