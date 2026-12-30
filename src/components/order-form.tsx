"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm, useFieldArray, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { orderSchema, type OrderInput } from "@/lib/validators";
import { submitPublicOrder, createPresidentOrder, updateOrder, type OrderSuccess } from "@/actions/orders";
import { formatMAD } from "@/lib/utils";
import { PhoneInput } from "./phone-input";
import { OrderSuccessModal } from "./success-modal";
import { KitRulesModal } from "./kit-rules-modal";
import { kindsOf, kitStatus, missingText, KIT_RULE, type KitKind } from "@/lib/kit";
import { Icon } from "./icons";
import Image from "next/image";
import { productImage, isGourde, colorKey, COLOR_HEX, GOURDE_TEXT } from "@/lib/visuals";

export type Catalog = {
  packTypes: { id: string; name: string; price: number; requiresVariant: boolean; mandatory: boolean }[];
  colors: { id: string; name: string; hex?: string | null }[];
  sizes: { id: string; name: string }[];
  deposit: number;
};

type Props = {
  mode: "public" | "president" | "edit";
  catalog: Catalog;
  cities?: { id: string; name: string }[];
  cityName?: string; // ville fixe (président)
  orderId?: string;
  defaults?: Partial<OrderInput>;
};

export function OrderForm({ mode, catalog, cities = [], cityName, orderId, defaults }: Props) {
  const router = useRouter();
  const [step, setStep] = useState<"form" | "review">("form");
  const [serverError, setServerError] = useState<string | null>(null);
  const [duplicate, setDuplicate] = useState(false);
  const [success, setSuccess] = useState<OrderSuccess | null>(null);
  const [pending, start] = useTransition();

  const [rules, setRules] = useState(mode !== "edit"); // modal d'explication à l'ouverture
  const mandatory = catalog.packTypes.filter((p) => p.mandatory);
  const firstItem = { packTypeId: mandatory[0]?.id ?? "", colorId: "", sizeId: "", quantity: 1 };
  // Lignes pré-remplies : 1 carnet, 1 stylo, et une ligne vide pour choisir le vêtement.
  const only = (k: KitKind) => catalog.packTypes.find((p) => { const ks = kindsOf(p); return ks.length === 1 && ks[0] === k; });
  const prefill = [only("CARNET"), only("STYLO")].filter(Boolean).map((p) => ({ packTypeId: p!.id, colorId: "", sizeId: "", quantity: 1 }));
  const initialItems = prefill.length === 2 ? [...prefill, { packTypeId: "", colorId: "", sizeId: "", quantity: 1 }] : [firstItem];

  const { register, control, handleSubmit, watch, getValues, setError, formState: { errors } } = useForm<OrderInput>({
    resolver: zodResolver(orderSchema),
    defaultValues: { cityId: "", customerName: "", phone: "", email: "", website: "", reason: "", items: initialItems, ...defaults },
  });
  const { fields, append, remove } = useFieldArray({ control, name: "items" });
  const items = watch("items");

  const pack = (id: string) => catalog.packTypes.find((p) => p.id === id);
  const name = (list: { id: string; name: string }[], id?: string | null) => list.find((x) => x.id === id)?.name ?? "—";
  const total = items.reduce((s, i) => s + (Number(i.quantity) || 0) * (pack(i.packTypeId)?.price ?? 0), 0);
  const toPay = Math.min(total, catalog.deposit);
  const count = items.reduce((s, i) => s + (Number(i.quantity) || 0), 0);
  const kit = kitStatus(items.map((i) => ({ product: pack(i.packTypeId), quantity: Number(i.quantity) || 0 })));
  const gourde = catalog.packTypes.find((p) => isGourde(p.name));
  const gIdx = items.findIndex((i) => i.packTypeId === gourde?.id);
  const toggleGourde = () => (gIdx >= 0 ? remove(gIdx) : append({ packTypeId: gourde!.id, colorId: "", sizeId: "", quantity: 1 }));
  const kitMsg = kit.ok ? "" : `Commande non valide. ${KIT_RULE} ${missingText(kit.missing)}`;

  /** Contrôles qui dépendent du catalogue : variantes (couleur/taille) et produit obligatoire. */
  const catalogChecks = (): boolean => {
    let ok = true;
    getValues("items").forEach((it, idx) => {
      const p = pack(it.packTypeId);
      if (p?.requiresVariant) {
        if (!it.colorId) { setError(`items.${idx}.colorId`, { message: "Choisissez une couleur" }); ok = false; }
        if (!it.sizeId) { setError(`items.${idx}.sizeId`, { message: "Choisissez une taille" }); ok = false; }
      }
    });
    for (const m of mandatory) {
      if (!getValues("items").some((i) => i.packTypeId === m.id) && mode !== "edit") { setError("items", { message: `« ${m.name} » est obligatoire dans toute commande.` }); ok = false; }
    }
    return ok;
  };

  const toReview = handleSubmit(() => {
    if (mode === "public" && !getValues("cityId")) { setError("cityId", { message: "Choisissez votre ville" }); return; }
    if (!kit.ok) { setError("items", { message: kitMsg }); return; }
    if (!catalogChecks()) return;
    setServerError(null);
    setDuplicate(false);
    setStep("review");
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  const submit = (confirmDuplicate = false) =>
    start(async () => {
      setServerError(null);
      const values = { ...getValues(), confirmDuplicate };
      const res = mode === "edit" ? await updateOrder(orderId!, values) : mode === "president" ? await createPresidentOrder(values) : await submitPublicOrder(values);
      if (res.duplicate) { setDuplicate(true); setServerError(res.error ?? null); return; }
      if (res.error) { setServerError(res.error); return; }
      if (res.success) { setSuccess(res.success); return; }
      if (res.redirectTo) { router.push(res.redirectTo); router.refresh(); }
    });

  const selectedCity = cities.find((c) => c.id === watch("cityId"))?.name;

  const Stepper = (
    <ol className="mb-6 flex items-center justify-center gap-3 text-xs font-semibold" aria-label="Étapes">
      {["Ma commande", "Vérification", "Paiement au président"].map((t, i) => {
        const cur = (step === "form" ? 0 : 1) === i, done = (step === "form" ? 0 : 1) > i;
        return (
          <li key={t} className="flex items-center gap-2">
            <span className={`flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-bold ${done ? "bg-brand-600 text-white" : cur ? "bg-jeeam-600 text-white shadow-glow" : "bg-ink-800/10 text-ink-700/60"}`}>{done ? "✓" : i + 1}</span>
            <span className={`hidden sm:inline ${cur ? "text-ink-800" : "text-ink-700/50"}`}>{t}</span>
            {i < 2 && <span className="mx-1 hidden h-px w-6 bg-ink-800/15 sm:block" />}
          </li>
        );
      })}
    </ol>
  );

  const payBox = (
    <div className="rounded-2xl bg-gradient-to-r from-jeeam-50 to-lagoon-50 p-4 text-sm">
      <p>Articles : <b>{count}</b> · Total : <b>{formatMAD(total)}</b></p>
      <p className="mt-1 text-ink-700">
        À régler auprès de votre président pour confirmer : <b className="text-jeeam-600">{formatMAD(toPay)}</b>
        {total > toPay && <span className="text-ink-700/70"> (le solde se règle ensuite avec lui)</span>}
      </p>
    </div>
  );

  if (step === "review") {
    return (
      <div className="space-y-4">
        {Stepper}
        <div className="card space-y-3">
          <h2>Vérifiez votre commande</h2>
          <dl className="grid gap-2 text-sm sm:grid-cols-2">
            <div><dt className="text-gray-500">Ville</dt><dd className="font-medium">{cityName ?? selectedCity ?? "—"}</dd></div>
            <div><dt className="text-gray-500">Nom et prénom</dt><dd className="font-medium">{getValues("customerName")}</dd></div>
            <div><dt className="text-gray-500">Numéro WhatsApp</dt><dd className="font-medium">{getValues("phone")}</dd></div>
            <div><dt className="text-gray-500">E-mail</dt><dd className="font-medium">{getValues("email")}</dd></div>
          </dl>
          <div className="overflow-x-auto">
            <table className="tbl">
              <thead><tr><th>Produit</th><th>Couleur</th><th>Taille</th><th>Qté</th><th className="text-right">Montant</th></tr></thead>
              <tbody>
                {items.map((i, k) => (
                  <tr key={k}>
                    <td>{name(catalog.packTypes, i.packTypeId)}</td><td>{name(catalog.colors, i.colorId)}</td><td>{name(catalog.sizes, i.sizeId)}</td><td>{i.quantity}</td>
                    <td className="text-right">{formatMAD(i.quantity * (pack(i.packTypeId)?.price ?? 0))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {payBox}
          {mode === "edit" && (
            <div>
              <label className="label" htmlFor="reason">Motif de la modification (facultatif)</label>
              <input id="reason" className="input" {...register("reason")} />
            </div>
          )}
        </div>
        {serverError && <p className="msg-error" role="alert">{serverError}</p>}
        <div className="flex flex-wrap gap-2">
          <button className="btn-outline" type="button" onClick={() => setStep("form")} disabled={pending}>← Modifier</button>
          {duplicate ? (
            <button className="btn-danger" type="button" onClick={() => submit(true)} disabled={pending}>Confirmer quand même</button>
          ) : (
            <button className="btn-red" type="button" onClick={() => submit(false)} disabled={pending || !kit.ok}>
              {pending ? "Envoi…" : mode === "edit" ? "Enregistrer les modifications" : "Valider la commande"}
            </button>
          )}
        </div>
        {success && <OrderSuccessModal data={success} email={getValues("email")} />}
      </div>
    );
  }

  return (
    <form onSubmit={toReview} className="space-y-5" noValidate>
      {Stepper}
      {/* champ piège anti-robots : invisible pour les humains */}
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>Site web<input tabIndex={-1} autoComplete="off" {...register("website")} /></label>
      </div>

      <div className="card space-y-4">
        <h2 className="flex items-center gap-2"><span className="flex h-7 w-7 items-center justify-center rounded-full bg-jeeam-600 text-xs font-bold text-white">1</span>Vos informations</h2>
        {mode === "public" ? (
          <div>
            <label className="label" htmlFor="cityId">Ville *</label>
            <select id="cityId" className="input" {...register("cityId")}>
              <option value="">— Choisissez votre ville —</option>
              {cities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            {errors.cityId && <p className="err">{errors.cityId.message}</p>}
          </div>
        ) : (
          <p className="text-sm text-gray-600">Ville : <b>{cityName}</b></p>
        )}
        <div>
          <label className="label" htmlFor="customerName">Nom et prénom *</label>
          <input id="customerName" className="input" autoComplete="name" {...register("customerName")} />
          {errors.customerName && <p className="err">{errors.customerName.message}</p>}
        </div>
        <div>
          <label className="label" htmlFor="phone">Numéro WhatsApp * <span className="font-normal text-gray-500">(choisissez le pays)</span></label>
          <Controller control={control} name="phone" render={({ field }) => <PhoneInput id="phone" value={field.value} onChange={field.onChange} />} />
          {errors.phone && <p className="err">{errors.phone.message}</p>}
        </div>
        <div>
          <label className="label" htmlFor="email">Adresse e-mail *</label>
          <input id="email" type="email" inputMode="email" className="input" autoComplete="email" placeholder="vous@exemple.com" {...register("email")} />
          {errors.email && <p className="err">{errors.email.message}</p>}
          <p className="mt-1 text-xs text-gray-500">Vous y recevrez la confirmation et le suivi de votre commande.</p>
        </div>
      </div>

      <div className="card space-y-4">
        <h2 className="flex items-center gap-2"><span className="flex h-7 w-7 items-center justify-center rounded-full bg-jeeam-600 text-xs font-bold text-white">2</span>Composition de la commande</h2>
        <p className="text-sm text-gray-600">Un kit minimal = <b>1 carnet</b> + <b>1 stylo</b> + <b>1 vêtement</b> (polo, t-shirt ou pull). Vous pouvez en commander plusieurs de chaque. Le tout est livré dans un <b>sac</b>.</p>
        <div className={`rounded-2xl border-2 p-3 transition ${kit.ok ? "border-brand-500 bg-brand-50" : "border-amber-400 bg-amber-50"}`} aria-live="polite">
          <ul className="flex flex-wrap gap-2 text-sm font-semibold">
            {([["Carnet", kit.carnet], ["Stylo", kit.stylo], ["Vêtement", kit.textile]] as const).map(([label, n]) => (
              <li key={label} className={`flex items-center gap-1.5 rounded-full px-3 py-1 ${n > 0 ? "bg-brand-600 text-white" : "bg-white text-amber-700 ring-1 ring-amber-300"}`}>
                {n > 0 ? <Icon name="check" className="h-4 w-4" strokeWidth={3} /> : <span aria-hidden>✗</span>}{label} × {n}
              </li>
            ))}
          </ul>
          <p className={`mt-2 text-sm font-medium ${kit.ok ? "text-brand-800" : "text-amber-800"}`}>
            {kit.ok ? "Votre kit est complet ✓" : `${missingText(kit.missing)} Ajoutez-le pour pouvoir commander.`}
          </p>
          <button type="button" onClick={() => setRules(true)} className="mt-1 text-xs font-semibold text-jeeam-600 underline">Rappel des conditions de commande</button>
        </div>
        {fields.map((f, idx) => {
          const e = errors.items?.[idx];
          const p = pack(items[idx]?.packTypeId);
          const colorName = catalog.colors.find((c) => c.id === items[idx]?.colorId)?.name;
          const thumb = productImage(p?.name, colorName);
          return (
            <div key={f.id} className="flex gap-3 rounded-2xl border border-ink-800/10 bg-cream-50 p-3 sm:p-4">
              {thumb && <Image src={thumb.src} alt={p?.name ?? ""} width={thumb.w} height={thumb.h} sizes="80px" className="hidden h-24 w-auto shrink-0 self-start rounded-lg border-2 border-white bg-white shadow sm:block" />}
              <div className="min-w-0 flex-1 space-y-3">
                <div className="grid grid-cols-[1fr_6rem] gap-3">
                  <div>
                    <label className="label" htmlFor={`p${idx}`}>Produit</label>
                    <select id={`p${idx}`} className="input" {...register(`items.${idx}.packTypeId`)}>
                      <option value="">Choisir…</option>
                      {catalog.packTypes.map((x) => <option key={x.id} value={x.id}>{x.name} – {formatMAD(x.price)}</option>)}
                    </select>
                    {e?.packTypeId && <p className="err">{e.packTypeId.message}</p>}
                  </div>
                  <div>
                    <label className="label" htmlFor={`q${idx}`}>Quantité</label>
                    <input id={`q${idx}`} type="number" min={1} max={50} inputMode="numeric" className="input" {...register(`items.${idx}.quantity`, { valueAsNumber: true })} />
                    {e?.quantity && <p className="err">{e.quantity.message}</p>}
                  </div>
                </div>
                {p?.requiresVariant && (
                  <div className="grid gap-3 sm:grid-cols-[1fr_9rem]">
                    <div>
                      <span className="label">Couleur</span>
                      <div role="radiogroup" aria-label="Couleur" className="flex flex-wrap gap-2">
                        {catalog.colors.map((c) => (
                          <label key={c.id} className="cursor-pointer">
                            <input type="radio" value={c.id} className="peer sr-only" {...register(`items.${idx}.colorId`)} />
                            <span className="flex items-center gap-2 rounded-full bg-white px-2.5 py-1.5 text-xs font-semibold shadow-sm ring-1 ring-gray-200 transition peer-checked:ring-2 peer-checked:ring-jeeam-600 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-jeeam-600">
                              <i className="h-4 w-4 rounded-full ring-1 ring-black/25" style={{ background: c.hex || COLOR_HEX[colorKey(c.name) ?? "noir"] }} />{c.name}
                            </span>
                          </label>
                        ))}
                      </div>
                      {e?.colorId && <p className="err">{e.colorId.message}</p>}
                    </div>
                    <div>
                      <label className="label" htmlFor={`s${idx}`}>Taille</label>
                      <select id={`s${idx}`} className="input" {...register(`items.${idx}.sizeId`)}>
                        <option value="">Choisir…</option>
                        {catalog.sizes.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                      </select>
                      {e?.sizeId && <p className="err">{e.sizeId.message}</p>}
                    </div>
                  </div>
                )}
                {p && !p.requiresVariant && <p className="text-xs text-gray-500">Aucune couleur ni taille à choisir.</p>}
                {!p && <p className="text-xs text-gray-500">Choisissez d&apos;abord un produit.</p>}
                {fields.length > 1 && (
                  <button type="button" className="text-xs font-medium text-red-600 hover:underline" onClick={() => remove(idx)}>Retirer cette ligne</button>
                )}
              </div>
            </div>
          );
        })}
        {gourde && (
          <div className={`flex items-center gap-4 rounded-2xl border-2 border-dashed p-3 transition sm:p-4 ${gIdx >= 0 ? "border-brand-500 bg-brand-50" : "border-lagoon-500/50 bg-lagoon-50/60"}`}>
            <Image src="/produits/gourde.jpg" alt="Gourde" width={221} height={825} sizes="56px" className="h-20 w-auto shrink-0 rounded-lg border-2 border-white bg-white shadow" />
            <div className="min-w-0 flex-1 text-sm">
              <p className="font-display text-base font-bold">{GOURDE_TEXT.title} · {formatMAD(gourde.price)}</p>
              <p className="mt-0.5">{GOURDE_TEXT.need}</p>
              <p className="text-gray-600">{GOURDE_TEXT.keep}</p>
            </div>
            <button type="button" onClick={toggleGourde} className={gIdx >= 0 ? "btn-outline btn-sm shrink-0" : "btn-primary btn-sm shrink-0"}>{gIdx >= 0 ? "✓ Ajoutée · retirer" : "+ Ajouter"}</button>
          </div>
        )}
        {typeof errors.items?.message === "string" && <p className="err">{errors.items.message}</p>}
        <button type="button" className="btn-outline" onClick={() => append({ packTypeId: "", colorId: "", sizeId: "", quantity: 1 })} disabled={fields.length >= 30}>+ Ajouter un produit</button>
        {payBox}
      </div>

      <button type="submit" disabled={!kit.ok} className="btn-red btn-lg w-full">Vérifier ma commande →</button>
      {!kit.ok && <p className="msg-error text-center" role="alert">{KIT_RULE} {missingText(kit.missing)}</p>}
      {rules && <KitRulesModal onClose={() => setRules(false)} gourdePrice={gourde?.price ?? null} />}
    </form>
  );
}
