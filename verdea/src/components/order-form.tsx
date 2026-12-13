"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { orderSchema, type OrderInput } from "@/lib/validators";
import { submitPublicOrder, createPresidentOrder, updateOrder } from "@/actions/orders";
import { formatMAD } from "@/lib/utils";

export type Catalog = {
  packTypes: { id: string; name: string; price: number; minAmount: number }[];
  colors: { id: string; name: string }[];
  sizes: { id: string; name: string }[];
};

type Props = {
  mode: "public" | "president" | "edit";
  catalog: Catalog;
  cities?: { id: string; name: string }[];
  cityName?: string; // ville fixe (président)
  orderId?: string;
  defaults?: Partial<OrderInput>;
};

const EMPTY_ITEM = { packTypeId: "", colorId: "", sizeId: "", quantity: 1 };

export function OrderForm({ mode, catalog, cities = [], cityName, orderId, defaults }: Props) {
  const router = useRouter();
  const [step, setStep] = useState<"form" | "review">("form");
  const [serverError, setServerError] = useState<string | null>(null);
  const [duplicate, setDuplicate] = useState(false);
  const [pending, start] = useTransition();

  const { register, control, handleSubmit, watch, getValues, setError, formState: { errors } } = useForm<OrderInput>({
    resolver: zodResolver(orderSchema),
    defaultValues: { cityId: "", customerName: "", phone: "", email: "", website: "", reason: "", items: [{ ...EMPTY_ITEM }], ...defaults },
  });
  const { fields, append, remove } = useFieldArray({ control, name: "items" });
  const items = watch("items");

  const pack = (id: string) => catalog.packTypes.find((p) => p.id === id);
  const label = (list: { id: string; name: string }[], id: string) => list.find((x) => x.id === id)?.name ?? "—";
  const total = items.reduce((s, i) => s + (Number(i.quantity) || 0) * (pack(i.packTypeId)?.price ?? 0), 0);
  const minTotal = items.reduce((s, i) => s + (Number(i.quantity) || 0) * (pack(i.packTypeId)?.minAmount ?? 0), 0);
  const packsCount = items.reduce((s, i) => s + (Number(i.quantity) || 0), 0);

  const toReview = handleSubmit(() => {
    if (mode === "public" && !getValues("cityId")) {
      setError("cityId", { message: "Choisissez votre ville" });
      return;
    }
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
      if (res.redirectTo) { router.push(res.redirectTo); router.refresh(); }
    });

  const selectedCity = cities.find((c) => c.id === watch("cityId"))?.name;

  const Stepper = (
    <ol className="mb-6 flex items-center justify-center gap-3 text-xs font-semibold" aria-label="Étapes">
      {["Ma commande", "Vérification", "Confirmation"].map((t, i) => {
        const cur = (step === "form" ? 0 : 1) === i, done = (step === "form" ? 0 : 1) > i;
        return (
          <li key={t} className="flex items-center gap-2">
            <span className={`flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-bold ${done ? "bg-brand-600 text-white" : cur ? "bg-jeeam-600 text-white shadow-glow" : "bg-ink-800/10 text-ink-700/60"}`}>{done ? "✓" : i + 1}</span>
            <span className={cur ? "text-ink-800" : "text-ink-700/50"}>{t}</span>
            {i < 2 && <span className="mx-1 hidden h-px w-8 bg-ink-800/15 sm:block" />}
          </li>
        );
      })}
    </ol>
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
            <div><dt className="text-gray-500">Téléphone</dt><dd className="font-medium">{getValues("phone")}</dd></div>
            <div><dt className="text-gray-500">E-mail</dt><dd className="font-medium">{getValues("email") || "—"}</dd></div>
          </dl>
          <div className="overflow-x-auto">
            <table className="tbl">
              <thead><tr><th>Pack</th><th>Couleur</th><th>Taille</th><th>Qté</th><th className="text-right">Montant</th></tr></thead>
              <tbody>
                {items.map((i, k) => (
                  <tr key={k}>
                    <td>{label(catalog.packTypes, i.packTypeId)}</td><td>{label(catalog.colors, i.colorId)}</td><td>{label(catalog.sizes, i.sizeId)}</td><td>{i.quantity}</td>
                    <td className="text-right">{formatMAD(i.quantity * (pack(i.packTypeId)?.price ?? 0))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-sm text-gray-600">Chaque pack comprend : 1 carnet, 1 stylo simple et 1 stylo de marque.</p>
          <p className="text-right text-lg font-bold">Total : {formatMAD(total)}</p>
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
            <button className="btn-red" type="button" onClick={() => submit(false)} disabled={pending}>
              {pending ? "Envoi…" : mode === "edit" ? "Enregistrer les modifications" : "Valider la commande"}
            </button>
          )}
        </div>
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
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="phone">Numéro de téléphone *</label>
            <input id="phone" type="tel" inputMode="tel" className="input" autoComplete="tel" {...register("phone")} />
            {errors.phone && <p className="err">{errors.phone.message}</p>}
          </div>
          <div>
            <label className="label" htmlFor="email">Adresse e-mail (facultatif)</label>
            <input id="email" type="email" inputMode="email" className="input" autoComplete="email" {...register("email")} />
            {errors.email && <p className="err">{errors.email.message}</p>}
          </div>
        </div>
      </div>

      <div className="card space-y-4">
        <h2 className="flex items-center gap-2"><span className="flex h-7 w-7 items-center justify-center rounded-full bg-jeeam-600 text-xs font-bold text-white">2</span>Composition de la commande</h2>
        <p className="text-sm text-gray-600">Chaque pack comprend automatiquement un carnet, un stylo simple et un stylo de marque.</p>
        {fields.map((f, idx) => {
          const e = errors.items?.[idx];
          return (
            <div key={f.id} className="rounded-lg border border-gray-200 p-3">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div>
                  <label className="label" htmlFor={`p${idx}`}>Type</label>
                  <select id={`p${idx}`} className="input" {...register(`items.${idx}.packTypeId`)}>
                    <option value="">Choisir…</option>
                    {catalog.packTypes.map((p) => <option key={p.id} value={p.id}>{p.name} – {formatMAD(p.price)}</option>)}
                  </select>
                  {e?.packTypeId && <p className="err">{e.packTypeId.message}</p>}
                </div>
                <div>
                  <label className="label" htmlFor={`c${idx}`}>Couleur</label>
                  <select id={`c${idx}`} className="input" {...register(`items.${idx}.colorId`)}>
                    <option value="">Choisir…</option>
                    {catalog.colors.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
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
                <div>
                  <label className="label" htmlFor={`q${idx}`}>Quantité</label>
                  <input id={`q${idx}`} type="number" min={1} max={50} inputMode="numeric" className="input" {...register(`items.${idx}.quantity`, { valueAsNumber: true })} />
                  {e?.quantity && <p className="err">{e.quantity.message}</p>}
                </div>
              </div>
              {fields.length > 1 && (
                <button type="button" className="mt-2 text-xs font-medium text-red-600 hover:underline" onClick={() => remove(idx)}>Retirer ce pack</button>
              )}
            </div>
          );
        })}
        {typeof errors.items?.message === "string" && <p className="err">{errors.items.message}</p>}
        <button type="button" className="btn-outline" onClick={() => append({ ...EMPTY_ITEM })} disabled={fields.length >= 30}>+ Ajouter un pack</button>

        <div className="rounded-2xl bg-gradient-to-r from-brand-50 to-lagoon-50 p-4 text-sm">
          <p>Packs : <b>{packsCount}</b> · Total : <b>{formatMAD(total)}</b></p>
          <p className="text-gray-600">Montant minimum à payer pour valider la commande : {formatMAD(minTotal)}</p>
        </div>
      </div>

      <button type="submit" className="btn-red btn-lg w-full">Vérifier ma commande →</button>
    </form>
  );
}
