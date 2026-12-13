import Link from "next/link";
import { getSettings, ordersAreOpen, deadlineDate } from "@/lib/settings";
import { formatDate } from "@/lib/utils";
import { Logo, Kit, Wordmark } from "@/components/brand";
import { Icon } from "@/components/icons";
import { Reveal } from "@/components/reveal";

async function getStatus() {
  try {
    const s = await getSettings();
    const st = ordersAreOpen(s);
    const dl = deadlineDate(s);
    return { open: st.open, label: st.open ? (dl ? `Commandes ouvertes jusqu'au ${formatDate(dl)}` : "Commandes ouvertes") : st.reason };
  } catch {
    return { open: true, label: "Commandes en ligne" };
  }
}

const STEPS = [
  { icon: "orders", title: "Composez votre pack", text: "Choisissez votre ville, puis votre tenue (pull ou t-shirt), la couleur, la taille et la quantité. Ajoutez autant de packs que vous voulez." },
  { icon: "check", title: "Recevez votre numéro", text: "Votre commande est enregistrée avec un numéro unique et rattachée automatiquement à votre ville." },
  { icon: "pay", title: "Réglez le paiement", text: "Le président de votre ville enregistre votre versement. Plusieurs paiements sont possibles pour une même commande." },
  { icon: "truck", title: "Validation & livraison", text: "Le paiement est vérifié au niveau national, puis votre commande est transmise au fournisseur." },
];

export default async function Home() {
  const status = await getStatus();
  return (
    <div className="overflow-x-clip">
      {/* ───────── Barre de navigation ───────── */}
      <header className="sticky top-0 z-50 border-b border-ink-800/5 bg-cream-50/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3">
          <Wordmark />
          <nav className="hidden items-center gap-7 text-sm font-medium text-ink-700 md:flex" aria-label="Sections">
            <a href="#pack" className="hover:text-jeeam-600">Le pack</a>
            <a href="#etapes" className="hover:text-jeeam-600">Comment ça marche</a>
            <a href="#galerie" className="hover:text-jeeam-600">Galerie</a>
          </nav>
          <div className="flex items-center gap-2">
            <Link href="/login" className="btn-outline btn-sm hidden sm:inline-flex">Connexion</Link>
            <Link href="/commander" className="btn-red btn-sm">Commander</Link>
          </div>
        </div>
      </header>

      {/* ───────── HERO ───────── */}
      <section className="bg-hero grain relative isolate">
        <div className="pointer-events-none absolute -left-24 top-24 -z-10 h-72 w-72 animate-blob rounded-full bg-jeeam-500/15 blur-3xl" />
        <div className="pointer-events-none absolute -right-20 bottom-0 -z-10 h-80 w-80 animate-blob rounded-full bg-lagoon-400/25 blur-3xl [animation-delay:-6s]" />
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 pb-20 pt-12 lg:grid-cols-[1.05fr_.95fr] lg:pb-28 lg:pt-20">
          <div>
            <div className="animate-fade-up inline-flex items-center gap-2 rounded-full border border-ink-800/10 bg-white/80 px-3.5 py-1.5 text-xs font-semibold text-ink-700 shadow-soft backdrop-blur">
              <span className="relative flex h-2.5 w-2.5">
                <span className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-60 ${status.open ? "bg-brand-500" : "bg-red-500"}`} />
                <span className={`relative inline-flex h-2.5 w-2.5 rounded-full ${status.open ? "bg-brand-600" : "bg-red-600"}`} />
              </span>
              {status.label}
            </div>

            <h1 className="animate-fade-up mt-6 !text-5xl !leading-[1.02] [animation-delay:.1s] sm:!text-6xl lg:!text-7xl">
              Habitons <span className="text-shine italic">autrement</span>
              <br /> la création.
            </h1>
            <p className="animate-fade-up mt-6 max-w-xl text-lg leading-relaxed text-ink-700/90 [animation-delay:.2s]">
              Le <b>pack VERDÉA</b> de la <b>Jeunesse de l&apos;Église Évangélique au Maroc</b>, en partenariat avec <b>CEVAA</b> : un carnet de méditation, deux stylos écologiques et une tenue à vos couleurs, pour agir ensemble en faveur de l&apos;écologie.
            </p>

            <div className="animate-fade-up mt-9 flex flex-col gap-3 [animation-delay:.3s] sm:flex-row sm:flex-wrap sm:items-center">
              <Link href="/commander" className="btn-red btn-lg group">
                Commander mon pack
                <Icon name="arrow" className="h-5 w-5 transition group-hover:translate-x-1" />
              </Link>
              <Link href="/login" className="btn-outline btn-lg">Connexion</Link>
              <Link href="/inscription" className="btn btn-lg border-2 border-dashed border-lagoon-500/60 text-lagoon-700 hover:bg-lagoon-50">Créer un compte</Link>
            </div>
            <p className="animate-fade-up mt-4 text-sm text-ink-700/70 [animation-delay:.4s]">
              Pas besoin de compte pour commander. <b>Connexion</b> et <b>création de compte</b> sont réservées aux présidents de ville.
            </p>

            <ul className="animate-fade-up mt-10 flex flex-wrap gap-x-6 gap-y-3 text-sm font-medium text-ink-700 [animation-delay:.5s]">
              {["Formulaire simple sur téléphone", "Numéro de commande unique", "Paiement suivi et validé"].map((t) => (
                <li key={t} className="flex items-center gap-2"><span className="flex h-5 w-5 items-center justify-center rounded-full bg-brand-600 text-white"><Icon name="check" className="h-3 w-3" strokeWidth={3} /></span>{t}</li>
              ))}
            </ul>
          </div>

          {/* Collage de polaroïds */}
          <div className="relative mx-auto h-[540px] w-full max-w-[560px] sm:h-[620px]">
            <div className="absolute left-1/2 top-1/2 -z-10 h-[88%] w-[88%] -translate-x-1/2 -translate-y-1/2 rounded-[3rem] bg-gradient-to-br from-lagoon-300/50 via-white/40 to-jeeam-100 blur-2xl" />
            <div className="absolute left-[2%] top-[2%] z-20 w-[47%] animate-float [--r:-6deg] [transform:rotate(-6deg)]"><Kit name="tshirt" alt="T-shirt « Habitons autrement la création »" priority sizes="(max-width:1024px) 45vw, 260px" /></div>
            <div className="absolute right-0 top-[7%] z-10 w-[50%] animate-float-slow [--r:5deg] [transform:rotate(5deg)]"><Kit name="carnet" alt="Carnet de méditation CEVAA" priority sizes="(max-width:1024px) 48vw, 280px" /></div>
            <div className="absolute bottom-[1%] left-0 z-30 w-[52%] animate-float-slow [--r:4deg] [animation-delay:-3s] [transform:rotate(4deg)]"><Kit name="stylo" alt="Stylo écologique en fibres de blé" sizes="(max-width:1024px) 50vw, 290px" /></div>
            <div className="absolute bottom-[4%] right-[2%] z-20 w-[38%] animate-float [--r:-4deg] [animation-delay:-5s] [transform:rotate(-4deg)]"><Kit name="sac" alt="Sac en coton « Habitons autrement la création »" sizes="(max-width:1024px) 38vw, 210px" /></div>
            <div className="absolute left-1/2 top-[50%] z-40 flex h-24 w-24 -translate-x-1/2 -translate-y-1/2 animate-pop items-center justify-center rounded-full bg-white p-2.5 shadow-2xl ring-8 ring-white/60 [animation-delay:.6s] sm:h-28 sm:w-28">
              <Logo className="h-full w-auto" priority />
            </div>
          </div>
        </div>

        {/* Bandeau défilant */}
        <div className="border-y border-ink-800/10 bg-ink-800 py-3 text-cream-100" aria-hidden>
          <div className="flex w-max animate-marquee gap-10 whitespace-nowrap font-display text-lg italic">
            {Array.from({ length: 2 }).map((_, k) => (
              <div key={k} className="flex gap-10">
                {["Habitons autrement la création", "Partager pour agir", "JEEAM", "CEVAA 2026/2027", "Une Église plus verte", "Un avenir durable"].map((t) => (
                  <span key={t + k} className="flex items-center gap-10">{t}<Icon name="leaf" className="h-5 w-5 text-lagoon-400" /></span>
                ))}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ───────── LE PACK ───────── */}
      <section id="pack" className="mx-auto max-w-7xl scroll-mt-20 px-4 py-20 lg:py-28">
        <Reveal className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-bold uppercase tracking-[.2em] text-jeeam-600">Le pack VERDÉA</p>
          <h2 className="mt-3 !text-4xl !leading-tight sm:!text-5xl">Tout ce qu&apos;il faut pour agir, dans un seul pack</h2>
          <p className="mt-4 text-ink-700/80">Chaque pack comprend automatiquement un carnet de méditation, un stylo simple et un stylo de marque, avec la tenue de votre choix.</p>
        </Reveal>

        <div className="mt-14 grid gap-6 md:grid-cols-3">
          {[
            { k: "carnet" as const, icon: "book", t: "Carnet de méditation", d: "Prière, réflexion, défi du jour et engagement : l'Église éco-agissante, de la conscience à l'action durable.", tone: "from-lagoon-100 to-white" },
            { k: "stylo" as const, icon: "pen", t: "Deux stylos", d: "Un stylo simple et un stylo de marque, écologiques, pour noter vos méditations et vos engagements.", tone: "from-cream-200 to-white" },
            { k: "tshirt" as const, icon: "shirt", t: "Pull ou t-shirt", d: "Choisissez votre type de tenue, la couleur (vert ou bleu) et votre taille.", tone: "from-jeeam-100 to-white" },
          ].map((c, i) => (
            <Reveal key={c.k} delay={i * 120}>
              <article className={`group relative h-full overflow-hidden rounded-3xl border border-ink-800/5 bg-gradient-to-b ${c.tone} p-6 shadow-soft transition duration-500 hover:-translate-y-2 hover:shadow-2xl`}>
                <div className="mx-auto flex h-60 items-center justify-center transition duration-500 group-hover:scale-105 group-hover:[transform:rotate(-2deg)]"><Kit name={c.k} alt={c.t} className="!h-full !w-auto" /></div>
                <div className="mt-5 flex items-center gap-2 text-jeeam-600"><Icon name={c.icon} /><h3 className="font-display text-xl font-bold text-ink-800">{c.t}</h3></div>
                <p className="mt-2 text-sm leading-relaxed text-ink-700/80">{c.d}</p>
              </article>
            </Reveal>
          ))}
        </div>

        <Reveal className="mt-8">
          <div className="grid gap-4 rounded-3xl bg-ink-800 p-6 text-cream-100 sm:grid-cols-3 sm:p-8">
            <div><p className="text-xs font-bold uppercase tracking-widest text-lagoon-400">Types</p><p className="mt-1 font-display text-2xl">Pull · T-shirt</p></div>
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-lagoon-400">Couleurs</p>
              <p className="mt-2 flex items-center gap-3"><span className="flex items-center gap-2"><i className="h-6 w-6 rounded-full bg-[#15803d] ring-2 ring-white/40" />Vert</span><span className="flex items-center gap-2"><i className="h-6 w-6 rounded-full bg-[#1d4ed8] ring-2 ring-white/40" />Bleu</span></p>
            </div>
            <div><p className="text-xs font-bold uppercase tracking-widest text-lagoon-400">Tailles</p><p className="mt-1 font-display text-2xl">XS → XXL</p></div>
          </div>
        </Reveal>
      </section>

      {/* ───────── ÉTAPES ───────── */}
      <section id="etapes" className="bg-cream-100 py-20 lg:py-28 scroll-mt-16">
        <div className="mx-auto max-w-7xl px-4">
          <Reveal className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-bold uppercase tracking-[.2em] text-jeeam-600">Comment ça marche</p>
            <h2 className="mt-3 !text-4xl !leading-tight sm:!text-5xl">De la commande à la livraison, en 4 étapes</h2>
          </Reveal>
          <ol className="relative mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            <div className="absolute left-[12%] right-[12%] top-9 hidden border-t-2 border-dashed border-jeeam-500/30 lg:block" aria-hidden />
            {STEPS.map((s, i) => (
              <Reveal key={s.title} delay={i * 110}>
                <li className="relative h-full rounded-3xl bg-white p-6 shadow-soft transition duration-300 hover:-translate-y-1.5 hover:shadow-xl">
                  <span className="relative z-10 flex h-[4.5rem] w-[4.5rem] items-center justify-center rounded-2xl bg-gradient-to-br from-jeeam-500 to-jeeam-700 text-white shadow-glow"><Icon name={s.icon} className="h-8 w-8" /></span>
                  <span className="absolute right-5 top-4 font-display text-6xl font-black text-ink-800/5">{i + 1}</span>
                  <h3 className="mt-5 font-display text-xl font-bold">{s.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-700/80">{s.text}</p>
                </li>
              </Reveal>
            ))}
          </ol>
          <Reveal className="mt-12 text-center">
            <Link href="/commander" className="btn-red btn-lg">Je commande maintenant <Icon name="arrow" className="h-5 w-5" /></Link>
          </Reveal>
        </div>
      </section>

      {/* ───────── GALERIE ───────── */}
      <section id="galerie" className="mx-auto max-w-7xl scroll-mt-16 px-4 py-20 lg:py-28">
        <Reveal className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-bold uppercase tracking-[.2em] text-jeeam-600">Galerie</p>
          <h2 className="mt-3 !text-4xl !leading-tight sm:!text-5xl">Un kit pensé pour la création</h2>
          <p className="mt-4 text-ink-700/80">Les visuels CEVAA × JEEAM de la campagne « Habitons autrement la création ».</p>
        </Reveal>
        <div className="mt-14 grid grid-cols-2 gap-4 sm:gap-8 lg:grid-cols-4">
          {([["tshirt", "T-shirt", -3], ["carnet", "Carnet de méditation", 2], ["stylo", "Stylo écologique", -2], ["sac", "Sac en coton", 3]] as const).map(([k, label, r], i) => (
            <Reveal key={k} delay={i * 100}>
              <figure className="group text-center">
                <div className="transition duration-500 group-hover:scale-105 group-hover:!rotate-0" style={{ transform: `rotate(${r}deg)` }}><Kit name={k} alt={label} /></div>
                <figcaption className="mt-3 font-display text-lg italic text-ink-700">{label}</figcaption>
              </figure>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ───────── ESPACE PRÉSIDENTS ───────── */}
      <section className="px-4 pb-20">
        <Reveal>
          <div className="bg-night grain relative mx-auto max-w-7xl overflow-hidden rounded-[2rem] px-6 py-14 text-center text-white sm:px-12 lg:py-20">
            <div className="mx-auto mb-6 flex h-24 w-24 items-center justify-center rounded-full bg-white p-3 shadow-2xl"><Logo className="h-full w-auto" /></div>
            <h2 className="!text-3xl !text-white sm:!text-5xl">Vous êtes président de ville&nbsp;?</h2>
            <p className="mx-auto mt-4 max-w-2xl text-white/80">Accédez à votre espace sécurisé : enregistrez les commandes des jeunes, suivez les paiements, consultez les statistiques et téléchargez vos récapitulatifs en Excel et PDF.</p>
            <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link href="/login" className="btn btn-lg bg-white text-ink-800 shadow-xl hover:-translate-y-1 hover:bg-cream-100">Connexion</Link>
              <Link href="/inscription" className="btn-ghost-light btn-lg rounded-2xl px-7 py-4 text-base">Créer un compte</Link>
            </div>
          </div>
        </Reveal>
      </section>

      {/* ───────── PIED DE PAGE ───────── */}
      <footer className="border-t border-ink-800/10 bg-cream-100">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-8 text-sm text-ink-700/80 sm:flex-row">
          <Wordmark />
          <p className="text-center">Projet CEVAA 2026/2027 · Jeunesse de l&apos;Église Évangélique au Maroc</p>
          <div className="flex gap-4 font-medium"><Link href="/commander" className="hover:text-jeeam-600">Commander</Link><Link href="/login" className="hover:text-jeeam-600">Connexion</Link><Link href="/inscription" className="hover:text-jeeam-600">Créer un compte</Link></div>
        </div>
      </footer>
    </div>
  );
}
