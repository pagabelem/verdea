import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

export function Logo({ className = "h-12 w-auto", priority = false }: { className?: string; priority?: boolean }) {
  return <Image src="/logo.png" alt="JEEAM – Jeunesse de l'Église Évangélique au Maroc" width={296} height={325} priority={priority} className={className} />;
}

const KITS = {
  carnet: ["/produits/carnet.jpg", 585, 720],
  stylo: ["/produits/stylo.jpg", 630, 720],
  gourde: ["/produits/gourde.jpg", 221, 825],
  tshirt: ["/produits/tshirt-blanc-photo.jpg", 465, 602],
  polo: ["/produits/polo-noir-photo.jpg", 583, 750],
  pull: ["/produits/pull-blanc-photo.jpg", 645, 757],
  pack: ["/produits/pack-tshirt.jpg", 917, 840],
  pack2: ["/produits/pack-polo.jpg", 917, 840],
  sac: ["/produits/pack-polo.jpg", 917, 840],
} as const;
export type KitName = keyof typeof KITS;

/** Photo « tirage » d'un produit réel (cadre blanc + ombre). */
export function Kit({ name, alt, className, sizes = "(max-width:768px) 50vw, 25vw", priority }: { name: KitName; alt: string; className?: string; sizes?: string; priority?: boolean }) {
  const [src, w, h] = KITS[name];
  return <Image src={src} alt={alt} width={w} height={h} sizes={sizes} priority={priority} className={cn("polaroid h-auto w-full rounded-lg border-[5px] border-white bg-white", className)} />;
}

export function Wordmark({ href = "/", light = false }: { href?: string; light?: boolean }) {
  return (
    <Link href={href} className="group inline-flex items-center gap-2.5">
      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white p-1 shadow-soft ring-1 ring-black/5 transition group-hover:rotate-[-6deg]">
        <Logo className="h-full w-auto" />
      </span>
      <span className="leading-none">
        <span className={cn("block font-display text-xl font-extrabold tracking-tight", light ? "text-white" : "text-ink-800")}>ECO KIT</span>
        <span className={cn("block text-[10px] font-semibold uppercase tracking-[.18em]", light ? "text-white/70" : "text-jeeam-600")}>de la JEEAM</span>
      </span>
    </Link>
  );
}
