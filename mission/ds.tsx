// Composants de base du design system Mission Control.
// Ils s'appuient sur les mêmes jetons que le reste de l'application (bg, surface, accent…).
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

/** Panneau : surface principale, filet fin, rayon 16 px. */
export function Panel({ className, ...p }: React.HTMLAttributes<HTMLElement>) {
  return <section data-card="" className={cn("rounded-2xl border border-border bg-surface", className)} {...p} />;
}

/** En-tête de panneau : titre + action optionnelle. */
export function PanelHead({ title, hint, action }: { title: string; hint?: string; action?: React.ReactNode }) {
  return (
    <header className="flex items-baseline justify-between gap-3 px-5 pt-5 pb-3">
      <div className="min-w-0">
        <h2 className="text-[15px] font-medium text-text">{title}</h2>
        {hint && <p className="mt-0.5 text-[13px] text-muted">{hint}</p>}
      </div>
      {action}
    </header>
  );
}

/** Lien discret en bout d'en-tête. */
export function HeadLink({ href, children, external }: { href: string; children: React.ReactNode; external?: boolean }) {
  const cls = "inline-flex shrink-0 items-center gap-1 rounded-md text-[13px] text-text-2 transition-colors duration-150 hover:text-accent";
  return external ? (
    <a href={href} target="_blank" rel="noopener" className={cls}>
      {children}
      <ArrowUpRight className="size-3.5" />
    </a>
  ) : (
    <Link href={href} className={cls}>
      {children}
      <ArrowUpRight className="size-3.5" />
    </Link>
  );
}

/** Chiffre clé : valeur en chiffres tabulaires + libellé. */
export function Stat({ value, label, tone }: { value: React.ReactNode; label: string; tone?: "accent" | "warn" }) {
  return (
    <div className="min-w-0">
      <div className={cn("tabular text-[28px] leading-none font-medium tracking-tight", tone === "accent" && "text-accent", tone === "warn" && "text-warn")}>{value}</div>
      <div className="mt-1.5 text-[13px] text-muted">{label}</div>
    </div>
  );
}

export interface Segment {
  label: string;
  value: number;
  color: string;
}

/** Barre segmentée (répartition par statut) avec légende alignée. */
export function SegmentBar({ segments, empty }: { segments: Segment[]; empty: string }) {
  const total = segments.reduce((a, s) => a + s.value, 0);
  if (!total) return <p className="text-[13px] text-muted">{empty}</p>;
  return (
    <div className="@container">
      <div className="flex h-2 gap-0.5 overflow-hidden rounded-full" role="img" aria-label={segments.filter((s) => s.value).map((s) => `${s.label} : ${s.value}`).join(", ")}>
        {segments
          .filter((s) => s.value)
          .map((s) => (
            <span key={s.label} className="h-full first:rounded-l-full last:rounded-r-full" style={{ width: `${(s.value / total) * 100}%`, background: s.color }} />
          ))}
      </div>
      <ul className={cn("mt-3 grid grid-cols-2 gap-x-5 gap-y-1.5 text-[13px]", segments.length > 4 && "@lg:grid-cols-4")}>
        {segments.map((s) => (
          <li key={s.label} className={cn("flex items-center gap-2", !s.value && "opacity-45")}>
            <span className="size-2 shrink-0 rounded-full" style={{ background: s.color }} />
            <span className="truncate text-text-2">{s.label}</span>
            <span className="tabular ml-auto text-text">{s.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Jauge simple (objectif). */
export function Meter({ value, max, label }: { value: number; max: number; label: string }) {
  const pct = Math.min(100, (value / Math.max(1, max)) * 100);
  return (
    <div>
      <div className="flex items-baseline justify-between text-[13px]">
        <span className="text-text-2">{label}</span>
        <span className="tabular text-text">
          {value} <span className="text-muted">/ {max}</span>
        </span>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-2" role="progressbar" aria-valuenow={value} aria-valuemax={max} aria-label={label}>
        <div className="h-full rounded-full bg-accent transition-[width] duration-700 ease-out" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

/** Pastille d'espace : distingue Stage (violet) et Écoles (cyan). */
export function SpaceTag({ space }: { space: "stage" | "ecoles" }) {
  return (
    <span className={cn("inline-flex h-5 shrink-0 items-center gap-1.5 rounded-md px-1.5 text-[11.5px]", space === "stage" ? "bg-violet/12 text-violet" : "bg-accent/12 text-accent")}>
      <span className={cn("size-1.5 rounded-full", space === "stage" ? "bg-violet" : "bg-accent")} />
      {space === "stage" ? "Stage" : "Écoles"}
    </span>
  );
}

/** Ligne de liste cliquable (actions, candidatures, échéances). */
export function Row({ href, external, children, className }: { href?: string; external?: boolean; children: React.ReactNode; className?: string }) {
  const cls = cn("flex items-center gap-3 px-5 py-3 transition-colors duration-150", href && "hover:bg-surface-2/60 focus-visible:bg-surface-2/60", className);
  if (!href) return <div className={cls}>{children}</div>;
  return external ? (
    <a href={href} target="_blank" rel="noopener" className={cls}>
      {children}
    </a>
  ) : (
    <Link href={href} className={cls}>
      {children}
    </Link>
  );
}

/** État vide sobre, à l'intérieur d'un panneau. */
export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="px-5 pb-5 text-[13.5px] leading-relaxed text-muted">{children}</p>;
}
