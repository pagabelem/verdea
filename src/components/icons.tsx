import type { SVGProps } from "react";

const P: Record<string, string> = {
  dashboard: "M4 4h7v7H4zM13 4h7v4h-7zM13 10h7v10h-7zM4 13h7v7H4z",
  orders: "M8 4h8a2 2 0 0 1 2 2v14H6V6a2 2 0 0 1 2-2zM9 9h6M9 13h6M9 17h4",
  plus: "M12 5v14M5 12h14",
  pay: "M3 7h18v11H3zM3 11h18M7 15h3",
  city: "M4 20V8l6-3v15M10 20V10l6 2v8M3 20h18M7 11h.01M7 14h.01M13 14h.01M13 17h.01",
  users: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M17 5a3 3 0 0 1 0 6M18 14c2 .6 3 2.4 3 4.5",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4 3.6-7 8-7s8 3 8 7",
  inbox: "M4 13l2-7h12l2 7v6H4zM4 13h5l1 2h4l1-2h5",
  chart: "M5 20V10M12 20V4M19 20v-7",
  sliders: "M4 7h10M18 7h2M4 17h2M10 17h10M14 5v4M6 15v4",
  shield: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z M9 12l2 2 4-4",
  log: "M7 3h8l4 4v14H7zM15 3v4h4M10 12h6M10 16h6",
  mail: "M3 6h18v12H3zM3 7l9 6 9-6",
  logout: "M9 4H5v16h4M16 8l4 4-4 4M20 12H9",
  arrow: "M5 12h14M13 6l6 6-6 6",
  check: "M5 12.5l4.5 4.5L19 7.5",
  menu: "M4 7h16M4 12h16M4 17h16",
  sparkle: "M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z",
  pen: "M4 20l4-1 11-11-3-3L5 16zM14 6l3 3",
  shirt: "M8 4l-5 3 2 4 3-1v10h8V10l3 1 2-4-5-3c-.5 1.5-2 2.5-4 2.5S8.5 5.5 8 4z",
  book: "M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11",
  leaf: "M5 19c0-8 5-14 15-14 0 10-6 15-14 15M5 19c3-5 6-8 10-10",
  bell: "M6 9a6 6 0 0 1 12 0c0 6 2 7 2 7H4s2-1 2-7zM10 20a2 2 0 0 0 4 0",
  megaphone: "M4 10v4h3l7 4V6L7 10zM17 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12",
  truck: "M3 6h11v10H3zM14 10h4l3 3v3h-7zM7 19a1.8 1.8 0 1 0 0-.01zM17 19a1.8 1.8 0 1 0 0-.01z",
};

export function Icon({ name, className = "h-5 w-5", ...rest }: { name: keyof typeof P | string; className?: string } & SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden {...rest}>
      <path d={P[name] ?? P.sparkle} />
    </svg>
  );
}
