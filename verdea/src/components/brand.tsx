import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

export function Logo({ className = "h-12 w-auto", priority = false }: { className?: string; priority?: boolean }) {
  return <Image src="/logo.png" alt="JEEAM – Jeunesse de l'Église Évangélique au Maroc" width={296} height={325} priority={priority} className={className} />;
}

export function Kit({ name, alt, className, sizes = "(max-width:768px) 50vw, 25vw", priority }: { name: "carnet" | "tshirt" | "stylo" | "sac"; alt: string; className?: string; sizes?: string; priority?: boolean }) {
  const dims = { carnet: [435, 480], tshirt: [360, 468], stylo: [435, 411], sac: [345, 448] }[name];
  return <Image src={`/kits/${name}.png`} alt={alt} width={dims[0]} height={dims[1]} sizes={sizes} priority={priority} className={cn("polaroid h-auto w-full", className)} />;
}

export function Wordmark({ href = "/", light = false }: { href?: string; light?: boolean }) {
  return (
    <Link href={href} className="group inline-flex items-center gap-2.5">
      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white p-1 shadow-soft ring-1 ring-black/5 transition group-hover:rotate-[-6deg]">
        <Logo className="h-full w-auto" />
      </span>
      <span className="leading-none">
        <span className={cn("block font-display text-xl font-extrabold tracking-tight", light ? "text-white" : "text-ink-800")}>VERDÉA</span>
        <span className={cn("block text-[10px] font-semibold uppercase tracking-[.18em]", light ? "text-white/70" : "text-jeeam-600")}>CEVAA × JEEAM</span>
      </span>
    </Link>
  );
}
