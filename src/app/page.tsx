import Link from "next/link";
import { getSettings, ordersAreOpen, deadlineDate } from "@/lib/settings";
import { getCatalog } from "@/components/catalog-data";
import { formatDate } from "@/lib/utils";
import { Logo, Kit, Wordmark } from "@/components/brand";
import { Icon } from "@/components/icons";
import { Reveal } from "@/components/reveal";
import { TiltStage, Layer } from "@/components/tilt-stage";
import { ScrollProgress } from "@/components/scroll-progress";
import { PackPlayground, type PlayProduct } from "@/components/pack-playground";
import { ColorShowcase } from "@/components/color-showcase";
import { isGourde, GOURDE_TEXT } from "@/lib/visuals";

async function getData() {
  try {
    const [s, cat] = await Promise.all([getSettings(), getCatalog()]);
    const st = ordersAreOpen(s), dl = deadlineDate(s);
    return {
      open: st.open,
      label: st.open ? (dl ? `Commandes ouvertes jusqu'au ${formatDate(dl)}` : "Commandes ouvertes") : st.reason,
      deposit: cat.deposit,
      gourdePrice: cat.packTypes.find((p) => isGourde(p.name))?.price ?? null,
      products: cat.packTypes.map((p) => ({ id: p.id, name: p.name, price: p.price, mandatory: p.mandatory, requiresVariant: p.requiresVariant })) as PlayProduct[],
    };
  } catch {
    return { open: true, label: "Commandes en ligne", deposit: 100, gourdePrice: null as number | null, products: [] as PlayProduct[] };
  }
}

const STEPS = [
  { icon: "orders", title: "Je commande", text: "Je choisis ma ville et je compose mon kit : au minimum 1 carnet + 1 stylo + 1 vêtement (polo, t-shirt ou pull). Je donne mon WhatsApp et mon e-mail." },
  { icon: "pay", title: "Je paie chez mon président", text: "Une fenêtre m'indique le nom de mon président(e) et le montant : 100 MAD pour confirmer, ou le prix réel si c'est moins." },
  { icon: "check", title: "Il valide", text: "Dès qu'il a encaissé, mon président valide ma commande sur la plateforme." },
  { icon: "shield", title: "Le national confirme", text: "Le responsable national valide définitivement, ou m'explique le motif (ex. rupture de stock) si ce n'est pas possible." },
  { icon: "truck", title: "Je suis livré(e)", text: "Je reçois un message dès que ma commande est livrée auprès de mon président, pour la récupérer avec lui/elle." },
];

const LEAVES = [8, 22, 37, 51, 66, 80, 93];

export default async function Home() {
  const d = await getData();
  return (
    <div className="overflow-x-clip">
      <ScrollProgress />
      {/* ───────── Navigation ───────── */}
      <header className="sticky top-0 z-50 border-b border-ink-800/5 bg-cream-50/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3">
          <Wordmark />
          <nav className="hidden items-center gap-7 text-sm font-medium text-ink-700 md:flex" aria-label="Sections">
            <a href="#composer" className="hover:text-jeeam-600">Composer mon kit</a>
            <a href="#parcours" className="hover:text-jeeam-600">Le parcours</a>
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
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
          {LEAVES.map((l, i) => (
            <span key={l} className="absolute bottom-0 text-brand-600/40" style={{ left: `${l}%`, animation: `rise ${14 + (i % 4) * 3}s ${i * 1.7}s linear infinite` }}>
              <Icon name="leaf" className={i % 2 ? "h-7 w-7" : "h-10 w-10"} />
            </span>
          ))}
        </div>
        <div className="pointer-events-none absolute -left-24 top-24 -z-10 h-72 w-72 animate-blob rounded-full bg-jeeam-500/15 blur-3xl" />
        <div className="pointer-events-none absolute -right-20 bottom-0 -z-10 h-80 w-80 animate-blob rounded-full bg-lagoon-400/25 blur-3xl [animation-delay:-6s]" />

        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 pb-20 pt-12 lg:grid-cols-[1.05fr_.95fr] lg:pb-28 lg:pt-20">
          <div>
            <div className="animate-fade-up inline-flex items-center gap-2 rounded-full border border-ink-800/10 bg-white/80 px-3.5 py-1.5 text-xs font-semibold text-ink-700 shadow-soft backdrop-blur">
              <span className="relative flex h-2.5 w-2.5">
                <span className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-60 ${d.open ? "bg-brand-500" : "bg-red-500"}`} />
                <span className={`relative inline-flex h-2.5 w-2.5 rounded-full ${d.open ? "bg-brand-600" : "bg-red-600"}`} />
              </span>
              {d.label}
            </div>
            <p className="animate-fade-up mt-6 font-display text-lg font-bold uppercase tracking-[.25em] text-jeeam-600 [animation-delay:.05s]">ECO KIT · JEEAM</p>
            <h1 className="animate-fade-up mt-2 !text-5xl !leading-[1.02] [animation-delay:.1s] sm:!text-6xl lg:!text-7xl">
              Habitons <span className="text-shine italic">autrement</span>
              <br /> la création.
            </h1>
            <p className="animate-fade-up mt-6 max-w-xl text-lg leading-relaxed text-ink-700/90 [animation-delay:.2s]">
              L&apos;<b>Eco Kit de la JEEAM</b>, avec <b>CEVAA</b> : un kit composé d&apos;au minimum <b>1 carnet de méditation</b>, <b>1 stylo écologique</b> et <b>1 vêtement</b> (<b>polo</b>, <b>t-shirt</b> ou <b>pull</b>). Pour agir ensemble en faveur de la création.
            </p>
            <div className="animate-fade-up mt-9 flex flex-col gap-3 [animation-delay:.3s] sm:flex-row sm:flex-wrap sm:items-center">
              <Link href="/commander" className="btn-red btn-lg group">Commander mon Eco Kit <Icon name="arrow" className="h-5 w-5 transition group-hover:translate-x-1" /></Link>
              <Link href="/login" className="btn-outline btn-lg">Connexion</Link>
              <Link href="/inscription" className="btn btn-lg border-2 border-dashed border-lagoon-500/60 text-lagoon-700 hover:bg-lagoon-50">Créer un compte</Link>
            </div>
            <p className="animate-fade-up mt-4 text-sm text-ink-700/70 [animation-delay:.4s]">Pas besoin de compte pour commander. <b>Connexion</b> et <b>création de compte</b> : réservées aux présidents de ville.</p>
          </div>

          <TiltStage className="relative mx-auto h-[540px] w-full max-w-[560px] sm:h-[620px]">
            <div className="absolute left-1/2 top-1/2 -z-10 h-[88%] w-[88%] -translate-x-1/2 -translate-y-1/2 rounded-[3rem] bg-gradient-to-br from-lagoon-300/50 via-white/40 to-jeeam-100 blur-2xl" />
            <div className="absolute left-[2%] top-[2%] z-20 w-[47%]"><Layer depth={1.4}><div className="animate-float [--r:-6deg] [transform:rotate(-6deg)]"><Kit name="pull" alt="Pull « Chaque geste compte ! »" priority sizes="(max-width:1024px) 45vw, 260px" /></div></Layer></div>
            <div className="absolute right-0 top-[7%] z-10 w-[50%]"><Layer depth={0.8}><div className="animate-float-slow [--r:5deg] [transform:rotate(5deg)]"><Kit name="carnet" alt="Carnet « Le jardin confié »" priority sizes="(max-width:1024px) 48vw, 280px" /></div></Layer></div>
            <div className="absolute bottom-[1%] left-0 z-30 w-[52%]"><Layer depth={2}><div className="animate-float-slow [--r:4deg] [animation-delay:-3s] [transform:rotate(4deg)]"><Kit name="stylo" alt="Stylo écologique « Le jardin confié »" sizes="(max-width:1024px) 50vw, 290px" /></div></Layer></div>
            <div className="absolute bottom-[4%] right-[2%] z-20 w-[38%]"><Layer depth={1.1}><div className="animate-float [--r:-4deg] [animation-delay:-5s] [transform:rotate(-4deg)]"><Kit name="pack" alt="Pack complet dans son coffret et son sac" sizes="(max-width:1024px) 38vw, 210px" /></div></Layer></div>
            <div className="absolute left-1/2 top-1/2 z-40 -translate-x-1/2 -translate-y-1/2"><Layer depth={0.4}><div className="flex h-24 w-24 animate-pop items-center justify-center rounded-full bg-white p-2.5 shadow-2xl ring-8 ring-white/60 [animation-delay:.6s] sm:h-28 sm:w-28"><Logo className="h-full w-auto" priority /></div></Layer></div>
          </TiltStage>
        </div>

        <div className="border-y border-ink-800/10 bg-ink-800 py-3 text-cream-100" aria-hidden>
          <div className="flex w-max animate-marquee gap-10 whitespace-nowrap font-display text-lg italic">
            {[0, 1].map((k) => (
              <div key={k} className="flex gap-10">
                {["Habitons autrement la création", "Chaque geste compte !", "Eco Kit de la JEEAM", "Carnet · Stylo · Vêtement", "Polo · T-shirt · Pull", "Partager pour agir", "Une Église plus verte"].map((t) => (
                  <span key={t + k} className="flex items-center gap-10">{t}<Icon name="leaf" className="h-5 w-5 text-lagoon-400" /></span>
                ))}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ───────── SIMULATEUR ───────── */}
      <section id="composer" className="mx-auto max-w-7xl scroll-mt-20 px-4 py-20 lg:py-28">
        <Reveal className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-bold uppercase tracking-[.2em] text-jeeam-600">Composez votre Eco Kit</p>
          <h2 className="mt-3 !text-4xl !leading-tight sm:!text-5xl">Essayez, voyez le prix, puis commandez</h2>
          <p className="mt-4 text-ink-700/80">Un kit valide contient au minimum 1 carnet, 1 stylo et 1 vêtement (polo, t-shirt ou pull). Vous pouvez en prendre plusieurs de chaque.</p>
        </Reveal>
        <Reveal className="mt-12">
          {d.products.length > 0 ? (
            <PackPlayground products={d.products} deposit={d.deposit} />
          ) : (
            <div className="card text-center"><p>Le catalogue sera bientôt disponible.</p><Link href="/commander" className="btn-red mt-4">Aller au formulaire</Link></div>
          )}
        </Reveal>
      </section>

      {/* ───────── Défilé de kits ───────── */}
      <div className="overflow-hidden bg-cream-100 py-10" aria-hidden>
        <div className="flex w-max animate-marquee gap-8 [animation-duration:55s]">
          {[0, 1].map((k) => (
            <div key={k} className="flex items-center gap-8">
              {(["pull", "carnet", "polo", "stylo", "tshirt", "gourde", "pack", "pack2"] as const).map((n, i) => (
                <div key={`${k}${i}`} className="h-44 shrink-0 sm:h-56" style={{ transform: `rotate(${i % 2 ? 3 : -3}deg)` }}><Kit name={n} alt="" sizes="260px" className="!h-full !w-auto" /></div>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* ───────── COULEURS ───────── */}
      <section id="vetements" className="mx-auto max-w-7xl scroll-mt-20 px-4 py-20 lg:py-28">
        <Reveal><ColorShowcase /></Reveal>
      </section>

      {/* ───────── PACK COMPLET + GOURDE ───────── */}
      <section id="pack" className="scroll-mt-16 bg-cream-100 py-20 lg:py-28">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 lg:grid-cols-2">
          <Reveal>
            <div className="relative mx-auto max-w-xl">
              <div className="absolute -inset-4 -z-10 rounded-[2.5rem] bg-gradient-to-br from-brand-200/60 to-lagoon-300/40 blur-2xl" />
              <Kit name="pack" alt="Le pack complet : vêtement, carnet, stylo, gourde, dans son coffret et son sac" sizes="(max-width:1024px) 90vw, 560px" className="[transform:rotate(-2deg)]" />
              <div className="absolute -bottom-6 -right-2 w-[46%] sm:-right-6"><Kit name="pack2" alt="Pack complet avec polo noir" sizes="260px" className="[transform:rotate(4deg)]" /></div>
            </div>
          </Reveal>
          <Reveal delay={120}>
            <p className="text-sm font-bold uppercase tracking-[.2em] text-jeeam-600">Le pack complet</p>
            <h2 className="mt-2 !text-3xl !leading-tight sm:!text-4xl">Tout est livré dans son sac</h2>
            <ul className="mt-5 space-y-3 text-ink-800">
              {[["book", "1 carnet « Le jardin confié »", "notes et méditation"], ["pen", "1 stylo écologique", "bambou et carton"], ["shirt", "1 vêtement au choix", "t-shirt, polo ou pull"]].map(([i, t, d]) => (
                <li key={t} className="flex items-center gap-3"><span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-jeeam-600 shadow-soft"><Icon name={i} className="h-6 w-6" /></span><span><b>{t}</b><span className="block text-sm text-ink-700/70">{d}</span></span></li>
              ))}
            </ul>
            <p className="mt-4 text-sm text-ink-700/80">Le tout est emballé dans un <b>sac</b> « Chaque geste compte ! ».</p>

            <div className="mt-6 flex items-center gap-4 rounded-3xl border-2 border-dashed border-lagoon-500/50 bg-white p-4 shadow-soft">
              <div className="shrink-0"><Kit name="gourde" alt="Gourde" sizes="80px" className="!h-28 !w-auto !border-2" /></div>
              <div className="text-sm">
                <p className="font-display text-lg font-bold">{GOURDE_TEXT.title}{d.gourdePrice != null && <span className="ml-2 rounded-full bg-jeeam-600 px-2.5 py-0.5 align-middle text-xs font-bold text-white">{d.gourdePrice} MAD</span>}</p>
                <p className="mt-1">{GOURDE_TEXT.need}</p>
                <p className="mt-1 text-ink-700/80">{GOURDE_TEXT.keep}</p>
              </div>
            </div>
            <Link href="/commander" className="btn-red btn-lg mt-8">Commander mon pack <Icon name="arrow" className="h-5 w-5" /></Link>
          </Reveal>
        </div>
      </section>

      {/* ───────── PARCOURS ───────── */}
      <section id="parcours" className="scroll-mt-16 py-20 lg:py-28">
        <div className="mx-auto max-w-7xl px-4">
          <Reveal className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-bold uppercase tracking-[.2em] text-jeeam-600">Le parcours</p>
            <h2 className="mt-3 !text-4xl !leading-tight sm:!text-5xl">De la commande à la livraison, en 5 étapes</h2>
          </Reveal>
          <ol className="relative mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
            <div className="absolute left-[10%] right-[10%] top-9 hidden h-0.5 origin-left animate-[drawline_2.4s_ease-out_both] bg-gradient-to-r from-jeeam-500 via-lagoon-400 to-brand-500 lg:block" aria-hidden />
            {STEPS.map((s, i) => (
              <Reveal key={s.title} delay={i * 110}>
                <li className="relative h-full rounded-3xl bg-white p-5 shadow-soft transition duration-300 hover:-translate-y-2 hover:shadow-xl">
                  <span className="relative z-10 flex h-[4.5rem] w-[4.5rem] items-center justify-center rounded-2xl bg-gradient-to-br from-jeeam-500 to-jeeam-700 text-white shadow-glow transition duration-300 group-hover:rotate-6"><Icon name={s.icon} className="h-8 w-8" /></span>
                  <span className="absolute right-4 top-3 font-display text-6xl font-black text-ink-800/5">{i + 1}</span>
                  <h3 className="mt-5 font-display text-lg font-bold">{s.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-700/80">{s.text}</p>
                </li>
              </Reveal>
            ))}
          </ol>
          <Reveal className="mt-12 text-center"><Link href="/commander" className="btn-red btn-lg">Je commande maintenant <Icon name="arrow" className="h-5 w-5" /></Link></Reveal>
        </div>
      </section>

      {/* ───────── GALERIE ───────── */}
      <section id="galerie" className="scroll-mt-16 bg-cream-100 py-20 lg:py-28">
        <div className="mx-auto max-w-7xl px-4">
          <Reveal className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-bold uppercase tracking-[.2em] text-jeeam-600">Galerie</p>
            <h2 className="mt-3 !text-4xl !leading-tight sm:!text-5xl">Un kit pensé pour la création</h2>
            <p className="mt-4 text-ink-700/80">Les vrais produits de la campagne « Chaque geste compte ! » CEVAA × JEEAM.</p>
          </Reveal>
          <div className="mt-14 grid grid-cols-2 gap-4 sm:gap-8 lg:grid-cols-3">
            {([["pull", "Pull", -3], ["polo", "Polo", 2], ["tshirt", "T-shirt", -2], ["carnet", "Carnet « Le jardin confié »", 3], ["stylo", "Stylo écologique", -3], ["gourde", "Gourde (option)", 2]] as const).map(([k, label, r], i) => (
              <Reveal key={k} delay={i * 80}>
                <figure className="group text-center">
                  <div className="mx-auto flex h-64 items-center justify-center transition duration-500 group-hover:-translate-y-3 group-hover:scale-105 group-hover:!rotate-0 sm:h-72" style={{ transform: `rotate(${r}deg)` }}><Kit name={k} alt={label} sizes="300px" className="!h-full !w-auto max-w-full object-contain" /></div>
                  <figcaption className="mt-3 font-display text-lg italic text-ink-700">{label}</figcaption>
                </figure>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ───────── ESPACE PRÉSIDENTS ───────── */}
      <section className="px-4 py-20">
        <Reveal>
          <div className="bg-night grain relative mx-auto max-w-7xl overflow-hidden rounded-[2rem] px-6 py-14 text-center text-white sm:px-12 lg:py-20">
            <div className="mx-auto mb-6 flex h-24 w-24 animate-float items-center justify-center rounded-full bg-white p-3 shadow-2xl [--r:0deg]"><Logo className="h-full w-auto" /></div>
            <h2 className="!text-3xl !text-white sm:!text-5xl">Vous êtes président de ville&nbsp;?</h2>
            <p className="mx-auto mt-4 max-w-2xl text-white/80">Recevez une notification à chaque commande de vos jeunes, encaissez, validez, écrivez-leur sur WhatsApp en un clic et suivez toute votre ville depuis votre espace sécurisé.</p>
            <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link href="/login" className="btn btn-lg bg-white text-ink-800 shadow-xl hover:-translate-y-1 hover:bg-cream-100">Connexion</Link>
              <Link href="/inscription" className="btn-ghost-light btn-lg rounded-2xl px-7 py-4 text-base">Créer un compte</Link>
            </div>
          </div>
        </Reveal>
      </section>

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
