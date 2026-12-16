import { cn, ORDER_STATUS_LABEL, PAYMENT_STATUS_LABEL, FINANCE_LABEL } from "@/lib/utils";
import type { ReactNode } from "react";

const ORDER_COLORS: Record<string, string> = {
  PENDING_PAYMENT: "bg-amber-100 text-amber-800",
  PRESIDENT_VALIDATED: "bg-lagoon-100 text-lagoon-700",
  VALIDATED: "bg-brand-100 text-brand-800",
  DELIVERED: "bg-indigo-100 text-indigo-700",
  REJECTED: "bg-red-100 text-red-700",
  CANCELLED: "bg-gray-200 text-gray-600",
};
const PAY_COLORS: Record<string, string> = {
  PENDING: "bg-amber-100 text-amber-800",
  CONFIRMED: "bg-brand-100 text-brand-800",
  REJECTED: "bg-red-100 text-red-700",
};
const FIN_COLORS: Record<string, string> = {
  UNPAID: "bg-red-100 text-red-700",
  PARTIALLY_PAID: "bg-amber-100 text-amber-800",
  PAID: "bg-brand-100 text-brand-800",
};

export const OrderBadge = ({ status }: { status: string }) => (
  <span className={cn("badge", ORDER_COLORS[status])}>{ORDER_STATUS_LABEL[status] ?? status}</span>
);
export const PaymentBadge = ({ status }: { status: string }) => (
  <span className={cn("badge", PAY_COLORS[status])}>{PAYMENT_STATUS_LABEL[status] ?? status}</span>
);
export const FinanceBadge = ({ status }: { status: string }) => (
  <span className={cn("badge", FIN_COLORS[status])}>{FINANCE_LABEL[status] ?? status}</span>
);

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-3 animate-fade-up">
      <div>
        <h1>{title}</h1>
        <span className="mt-2 block h-1 w-12 rounded-full bg-gradient-to-r from-jeeam-500 to-lagoon-400" />
        {subtitle && <p className="mt-2 max-w-2xl text-sm text-ink-700/70">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function StatCard({ label, value, tone }: { label: string; value: string | number; tone?: "warn" | "ok" | "bad" }) {
  return (
    <div className="card group relative overflow-hidden !p-4 transition duration-300 hover:-translate-y-1 hover:shadow-xl">
      <span className={cn("absolute inset-y-0 left-0 w-1.5", tone === "warn" ? "bg-amber-400" : tone === "ok" ? "bg-brand-600" : tone === "bad" ? "bg-red-500" : "bg-lagoon-400")} />
      <p className="pl-2 text-[11px] font-bold uppercase tracking-wider text-ink-700/60">{label}</p>
      <p className={cn("mt-1 pl-2 font-display text-2xl font-extrabold", tone === "warn" && "text-amber-600", tone === "ok" && "text-brand-700", tone === "bad" && "text-red-600")}>{value}</p>
    </div>
  );
}

export const Empty = ({ children }: { children: ReactNode }) => (
  <p className="rounded-2xl border border-dashed border-ink-800/20 bg-white/60 p-8 text-center text-sm text-ink-700/60">{children}</p>
);

export const TableWrap = ({ children }: { children: ReactNode }) => (
  <div className="overflow-x-auto rounded-2xl border border-ink-800/5 bg-white shadow-soft">{children}</div>
);
