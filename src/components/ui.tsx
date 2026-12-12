import { cn, ORDER_STATUS_LABEL, PAYMENT_STATUS_LABEL, FINANCE_LABEL } from "@/lib/utils";
import type { ReactNode } from "react";

const ORDER_COLORS: Record<string, string> = {
  PENDING_PAYMENT: "bg-amber-100 text-amber-800",
  VALIDATED: "bg-brand-100 text-brand-800",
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
    <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1>{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-gray-600">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function StatCard({ label, value, tone }: { label: string; value: string | number; tone?: "warn" | "ok" | "bad" }) {
  return (
    <div className="card !p-4">
      <p className="text-xs font-medium uppercase tracking-wide text-gray-500">{label}</p>
      <p className={cn("mt-1 text-2xl font-bold", tone === "warn" && "text-amber-600", tone === "ok" && "text-brand-700", tone === "bad" && "text-red-600")}>{value}</p>
    </div>
  );
}

export const Empty = ({ children }: { children: ReactNode }) => (
  <p className="rounded-lg border border-dashed border-gray-300 p-6 text-center text-sm text-gray-500">{children}</p>
);

export const TableWrap = ({ children }: { children: ReactNode }) => (
  <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white shadow-sm">{children}</div>
);
