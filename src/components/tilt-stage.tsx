"use client";
import { useRef, type ReactNode } from "react";

/** Effet de profondeur : les enfants marqués data-depth suivent légèrement la souris / l'inclinaison. */
export function TiltStage({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const move = (e: React.PointerEvent) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--mx", String(((e.clientX - r.left) / r.width - 0.5) * 2));
    el.style.setProperty("--my", String(((e.clientY - r.top) / r.height - 0.5) * 2));
  };
  const reset = () => { ref.current?.style.setProperty("--mx", "0"); ref.current?.style.setProperty("--my", "0"); };
  return <div ref={ref} onPointerMove={move} onPointerLeave={reset} className={className} style={{ ["--mx" as string]: 0, ["--my" as string]: 0 }}>{children}</div>;
}

/** Calque de profondeur (à placer dans TiltStage). */
export function Layer({ depth = 1, className = "", children }: { depth?: number; className?: string; children: ReactNode }) {
  return (
    <div className={`transition-transform duration-200 ease-out ${className}`} style={{ transform: `translate3d(calc(var(--mx) * ${depth * 14}px), calc(var(--my) * ${depth * 10}px), 0)` }}>
      {children}
    </div>
  );
}
