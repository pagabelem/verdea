import Link from "next/link";
import { Wordmark, Logo, Kit } from "./brand";

/** Écran partagé login / inscription / activation : panneau de marque + formulaire. */
export function AuthLayout({ title, subtitle, children, footer }: { title: string; subtitle?: string; children: React.ReactNode; footer?: React.ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      <aside className="bg-night grain relative hidden flex-col justify-between overflow-hidden p-10 text-white lg:flex">
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 animate-blob rounded-full bg-lagoon-400/20 blur-3xl" />
        <Wordmark light />
        <div className="relative mx-auto my-8 h-[440px] w-full max-w-md">
          <div className="absolute left-0 top-0 w-[52%] animate-float [--r:-6deg] [transform:rotate(-6deg)]"><Kit name="tshirt" alt="" /></div>
          <div className="absolute right-0 top-10 w-[54%] animate-float-slow [--r:5deg] [transform:rotate(5deg)]"><Kit name="carnet" alt="" /></div>
          <div className="absolute bottom-0 left-[18%] w-[56%] animate-float-slow [--r:3deg] [animation-delay:-4s] [transform:rotate(3deg)]"><Kit name="stylo" alt="" /></div>
        </div>
        <div>
          <p className="font-display text-4xl font-bold leading-tight">Habitons autrement <span className="italic text-lagoon-300">la création.</span></p>
          <p className="mt-3 max-w-md text-white/70">Plateforme de gestion des commandes des packs VERDÉA · CEVAA 2026/2027</p>
        </div>
      </aside>

      <main className="bg-hero relative flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-md">
          <Link href="/" className="mb-6 flex items-center justify-center gap-3 lg:hidden"><Logo className="h-16 w-auto" /></Link>
          <div className="animate-fade-up rounded-3xl border border-ink-800/5 bg-white/90 p-6 shadow-2xl backdrop-blur sm:p-8">
            <h1 className="!text-3xl">{title}</h1>
            {subtitle && <p className="mb-6 mt-2 text-sm text-ink-700/80">{subtitle}</p>}
            {!subtitle && <div className="mb-6" />}
            {children}
          </div>
          {footer && <div className="mt-5 text-center text-sm text-ink-700/80">{footer}</div>}
          <p className="mt-6 text-center"><Link href="/" className="text-xs font-medium text-ink-700/60 hover:text-jeeam-600">← Retour à l&apos;accueil</Link></p>
        </div>
      </main>
    </div>
  );
}
