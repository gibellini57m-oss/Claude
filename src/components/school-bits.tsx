"use client";

import { CheckCircle2, CircleHelp, CircleDashed, ExternalLink, FlaskConical } from "lucide-react";
import { DOMAIN_LABEL, WEIGHT_LABEL, CURRENT_ACADEMIC_YEAR } from "@/lib/domains";
import { STATUS_LABEL, hasValue, worstStatus } from "@/lib/sourced";
import type { CompatibilityScore } from "@/lib/scoring";
import type { DomainTag, School, Sourced, VerificationStatus } from "@/lib/types";
import { cn, formatDate } from "@/lib/utils";
import { Badge } from "./ui";

/** Monogramme : on ne reproduit pas les logos officiels des écoles. */
export function SchoolLogo({ school, size = 56 }: { school: School; size?: number }) {
  const clean = school.shortName.replace(/^(DÉMO|DEMO)\s+/i, "");
  const words = clean.replace(/[^\p{L}\p{N} ]/gu, " ").trim().split(/\s+/);
  const letters = (words.length > 1 ? words.map((w) => w[0]).join("") : clean).slice(0, 3).toUpperCase();
  return (
    <div
      className="flex shrink-0 items-center justify-center rounded-2xl font-bold text-white shadow-lg"
      style={{
        width: size,
        height: size,
        fontSize: size * 0.32,
        background: `linear-gradient(135deg, ${school.color}, color-mix(in oklab, ${school.color} 55%, #000))`,
      }}
      aria-hidden
    >
      {letters || "?"}
    </div>
  );
}

const STATUS_STYLE: Record<VerificationStatus, string> = {
  verified: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 ring-emerald-500/30",
  to_confirm: "bg-amber-500/15 text-amber-700 dark:text-amber-400 ring-amber-500/30",
  missing: "bg-zinc-500/15 text-zinc-700 dark:text-zinc-400 ring-zinc-500/30",
  demo: "bg-fuchsia-500/15 text-fuchsia-700 dark:text-fuchsia-400 ring-fuchsia-500/30",
};
const STATUS_ICON: Record<VerificationStatus, React.ReactNode> = {
  verified: <CheckCircle2 className="size-3" />,
  to_confirm: <CircleHelp className="size-3" />,
  missing: <CircleDashed className="size-3" />,
  demo: <FlaskConical className="size-3" />,
};

export function StatusBadge({ status, className }: { status: VerificationStatus; className?: string }) {
  return (
    <Badge className={cn(STATUS_STYLE[status], className)}>
      {STATUS_ICON[status]}
      {STATUS_LABEL[status]}
    </Badge>
  );
}

export function DemoBadge() {
  return <Badge className="bg-fuchsia-500/20 font-semibold text-fuchsia-800 dark:text-fuchsia-300 ring-fuchsia-500/40">DÉMO · fictive</Badge>;
}

/** Fiabilité globale d'une fiche, calculée sur les champs clés. */
export function schoolReliability(s: School): VerificationStatus {
  if (s.isDemo) return "demo";
  const session = s.admissions.find((a) => a.academicYear === CURRENT_ACADEMIC_YEAR);
  const keys = [s.website.status, s.sector.status, s.domains.status, s.ctiAccredited.status];
  if (!session || !session.routes.length) keys.push("missing");
  else keys.push(...session.routes.map((r) => r.butMPEligible.status));
  return worstStatus(keys);
}

/** Affiche une valeur sourcée avec son statut et sa provenance. */
export function SourcedField<T>({
  label,
  field,
  render,
  emptyText = "À vérifier",
}: {
  label: string;
  field: Sourced<T>;
  render?: (v: T) => React.ReactNode;
  emptyText?: string;
}) {
  const ok = hasValue(field);
  return (
    <div className="flex flex-col gap-1 border-b border-border/60 py-3 last:border-0 sm:flex-row sm:items-start sm:gap-4">
      <div className="w-56 shrink-0 text-xs font-medium uppercase tracking-wide text-muted">{label}</div>
      <div className="min-w-0 flex-1 text-sm">
        {ok ? (
          <div>{render ? render(field.value as T) : String(field.value)}</div>
        ) : (
          <div className="italic text-muted">{emptyText}</div>
        )}
        {field.note && <div className="mt-1 text-xs text-muted">{field.note}</div>}
        <Provenance field={field} />
      </div>
    </div>
  );
}

export function Provenance({ field }: { field: Sourced<unknown> }) {
  return (
    <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-muted">
      <StatusBadge status={field.status} />
      {field.academicYear && <span>Année {field.academicYear}</span>}
      {field.checkedAt && <span>Consulté le {formatDate(field.checkedAt)}</span>}
      {field.sourceUrl && (
        <a href={field.sourceUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-accent hover:underline">
          Source <ExternalLink className="size-3" />
        </a>
      )}
    </div>
  );
}

export function DomainChips({ domains, highlight, max }: { domains: DomainTag[]; highlight?: Set<DomainTag>; max?: number }) {
  const shown = max ? domains.slice(0, max) : domains;
  return (
    <div className="flex flex-wrap gap-1.5">
      {shown.map((d) => (
        <Badge key={d} className={highlight?.has(d) ? "bg-accent/15 text-accent ring-accent/30" : ""}>
          {DOMAIN_LABEL[d]}
        </Badge>
      ))}
      {max && domains.length > max && <Badge>+{domains.length - max}</Badge>}
    </div>
  );
}

export function scoreColor(n: number) {
  if (n >= 75) return "#10b981";
  if (n >= 55) return "#22d3ee";
  if (n >= 40) return "#f59e0b";
  return "#f43f5e";
}

export function ScoreRing({ score, size = 64 }: { score: number; size?: number }) {
  const r = (size - 8) / 2;
  const c = 2 * Math.PI * r;
  const col = scoreColor(score);
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} title="Compatibilité avec votre profil (pas une probabilité d'admission)">
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="currentColor" className="text-border" strokeWidth={6} fill="none" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={col}
          strokeWidth={6}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - score / 100)}
          style={{ transition: "stroke-dashoffset .6s ease" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-bold leading-none" style={{ fontSize: size * 0.28, color: col }}>
          {score}
        </span>
      </div>
    </div>
  );
}

export function ScoreBreakdown({ score }: { score: CompatibilityScore }) {
  return (
    <div className="space-y-4">
      <p className="text-xs text-muted">
        Score de <strong>compatibilité</strong> avec votre profil et vos priorités. Ce n&apos;est <strong>pas</strong> une
        probabilité d&apos;admission. Fiabilité du calcul : <strong>{score.confidence}</strong> (dépend des données renseignées).
      </p>
      {score.components.map((c) => (
        <div key={c.key}>
          <div className="mb-1 flex items-center justify-between text-sm">
            <span>{WEIGHT_LABEL[c.key]}</span>
            <span className="font-mono text-muted">{Math.round(c.value * 100)}%</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-surface-2">
            <div className="h-full rounded-full" style={{ width: `${c.value * 100}%`, background: scoreColor(c.value * 100) }} />
          </div>
          <ul className="mt-1.5 space-y-0.5 text-xs">
            {c.reasons.map((r, i) => (
              <li key={i} className={r.kind === "plus" ? "text-emerald-700 dark:text-emerald-400" : r.kind === "minus" ? "text-rose-700 dark:text-rose-400" : "text-amber-700 dark:text-amber-400"}>
                {r.kind === "plus" ? "+ " : r.kind === "minus" ? "− " : "? "}
                {r.text}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

/** Résumé de l'admission après BUT pour l'année en cours, sans rien inventer. */
export function butAdmissionSummary(s: School): { text: string; status: VerificationStatus } {
  const session = s.admissions.find((a) => a.academicYear === CURRENT_ACADEMIC_YEAR);
  if (!session) return { text: "À vérifier", status: "missing" };
  const eligible = session.routes.filter((r) => r.butMPEligible.value === true);
  if (eligible.length) {
    const levels = [...new Set(eligible.map((r) => r.fromLevel))].join(" / ");
    return { text: `Après ${levels}`, status: worstStatus(eligible.map((r) => r.butMPEligible.status)) };
  }
  if (session.routes.some((r) => r.butMPEligible.value === false)) return { text: "Non prévue pour le BUT MP", status: worstStatus(session.routes.map((r) => r.butMPEligible.status)) };
  return { text: "À vérifier", status: "missing" };
}
