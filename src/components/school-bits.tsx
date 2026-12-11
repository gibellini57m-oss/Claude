"use client";

import { ExternalLink } from "lucide-react";
import { DOMAIN_LABEL, WEIGHT_LABEL, CURRENT_ACADEMIC_YEAR } from "@/lib/domains";
import { STATUS_LABEL, hasValue, worstStatus } from "@/lib/sourced";
import type { CompatibilityScore } from "@/lib/scoring";
import type { DomainTag, School, Sourced, VerificationStatus } from "@/lib/types";
import { cn, formatDate } from "@/lib/utils";
import { Badge } from "./ui";

/** Monogramme en aplat : on ne reproduit pas les logos officiels des écoles. */
export function SchoolLogo({ school, size = 56 }: { school: School; size?: number }) {
  const clean = school.shortName.replace(/^(DÉMO|DEMO)\s+/i, "");
  const words = clean.replace(/[^\p{L}\p{N} ]/gu, " ").trim().split(/\s+/);
  const letters = (words.length > 1 ? words.map((w) => w[0]).join("") : clean).slice(0, 3).toUpperCase();
  return (
    <div
      className="flex shrink-0 items-center justify-center rounded-lg font-medium tracking-normal text-white"
      style={{
        width: size,
        height: size,
        fontSize: Math.round(size * 0.3),
        // Couleur de l'école atténuée vers la surface : un aplat, jamais un dégradé.
        background: `color-mix(in oklab, ${school.color} 72%, #11141c)`,
      }}
      aria-hidden
    >
      {letters || "?"}
    </div>
  );
}

const STATUS_DOT: Record<VerificationStatus, string> = {
  verified: "bg-positive",
  to_confirm: "border border-text-2 bg-transparent",
  missing: "border border-muted bg-transparent",
  demo: "bg-muted",
};

/** Statut de vérification : un point et un mot, sans pilule colorée. */
export function StatusBadge({ status, className }: { status: VerificationStatus; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2 text-xs text-text-2", className)}>
      <span className={cn("size-2 shrink-0 rounded-full", STATUS_DOT[status])} aria-hidden />
      {STATUS_LABEL[status]}
    </span>
  );
}

export function DemoBadge() {
  return (
    <span className="inline-flex h-6 items-center rounded border border-border px-2 font-mono text-xs text-text-2" title="École fictive, pour tester l'application">
      Démo · fictive
    </span>
  );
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
  // Champ vide sans note ni source : une ligne compacte, pour que les informations réelles ressortent.
  if (!ok && field.status === "missing" && !field.note) {
    return (
      <div className="flex items-baseline gap-4 border-b border-border/60 py-2 text-sm last:border-0">
        <div className="w-56 shrink-0 text-text-2">{label}</div>
        <div className="flex items-center gap-2 text-muted">
          <span aria-hidden className="size-1.5 rounded-full border border-muted" />
          {emptyText} <span className="text-xs">· non renseigné</span>
        </div>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-1 border-b border-border/60 py-3 last:border-0 sm:flex-row sm:items-start sm:gap-4">
      <div className="w-56 shrink-0 text-sm text-text-2">{label}</div>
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
    <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-muted">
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
    <div className="flex flex-wrap gap-2">
      {shown.map((d) => (
        <Badge key={d} className={highlight?.has(d) ? "border-[color-mix(in_oklab,var(--text)_22%,transparent)] text-text" : "text-muted"}>
          {DOMAIN_LABEL[d]}
        </Badge>
      ))}
      {max && domains.length > max && <Badge className="font-mono text-muted">+{domains.length - max}</Badge>}
    </div>
  );
}

/** Couleur du score selon sa valeur (anneau d'origine). */
export function scoreColor(n: number) {
  if (n >= 75) return "#10b981";
  if (n >= 55) return "#22d3ee";
  if (n >= 40) return "#f59e0b";
  return "#f43f5e";
}

/** Anneau de score d'origine : arc coloré selon la note, chiffre au centre. */
export function ScoreRing({ score, size = 64 }: { score: number; size?: number }) {
  const r = (size - 8) / 2;
  const c = 2 * Math.PI * r;
  const col = scoreColor(score);
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} title="Compatibilité avec votre profil (pas une probabilité d'admission)">
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="var(--border)" strokeWidth={6} fill="none" />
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
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="tabular font-bold leading-none" style={{ fontSize: size * 0.28, color: col }}>
          {score}
        </span>
      </div>
    </div>
  );
}

export function ScoreBreakdown({ score }: { score: CompatibilityScore }) {
  return (
    <div className="space-y-4">
      <p className="text-sm text-text-2">
        Compatibilité avec votre profil et vos priorités, pas une probabilité d&apos;admission. Fiabilité du calcul : {score.confidence}, selon
        les données renseignées
      </p>
      {score.components.map((c) => (
        <div key={c.key}>
          <div className="mb-2 flex items-center justify-between text-sm">
            <span>{WEIGHT_LABEL[c.key]}</span>
            <span className="tabular font-mono text-text-2">{Math.round(c.value * 100)} %</span>
          </div>
          <div className="h-1 overflow-hidden rounded-sm bg-surface-2">
            <div className="h-full rounded-sm bg-accent" style={{ width: `${c.value * 100}%` }} />
          </div>
          <ul className="mt-2 space-y-1 text-xs">
            {c.reasons.map((r, i) => (
              <li key={i} className={r.kind === "plus" ? "text-text-2" : r.kind === "minus" ? "text-negative" : "text-muted"}>
                <span className="inline-block w-4 font-mono">{r.kind === "plus" ? "+" : r.kind === "minus" ? "−" : "?"}</span>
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
