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

/** Le score n'a qu'une couleur : l'accent. Sa valeur se lit sur l'échelle, pas dans une teinte. */
export function scoreColor(_n?: number) {
  void _n;
  return "var(--accent)";
}

/**
 * Cadran gradué (moment de la carte) : arc de 0 à 100, graduations tous les 10,
 * aiguille et lecture en chiffres mono — comme un instrument de mesure.
 */
export function ScoreGauge({ score, width = 220 }: { score: number; width?: number }) {
  const h = Math.round(width * 0.56) + 12;
  const cx = width / 2;
  const cy = h - 20;
  const r = width / 2 - 16;
  const pt = (v: number, rad: number) => {
    const a = Math.PI * (1 - v / 100);
    return [cx + rad * Math.cos(a), cy - rad * Math.sin(a)] as const;
  };
  const arc = (from: number, to: number, rad: number) => {
    const [x1, y1] = pt(from, rad);
    const [x2, y2] = pt(to, rad);
    return `M ${x1} ${y1} A ${rad} ${rad} 0 0 1 ${x2} ${y2}`;
  };
  const ticks = Array.from({ length: 21 }, (_, i) => i * 5);
  const [nx, ny] = pt(score, r - 18);
  return (
    <svg width={width} height={h} viewBox={`0 0 ${width} ${h}`} role="img" aria-label={`Compatibilité ${score} sur 100`} className="block">
      <path d={arc(0, 100, r)} fill="none" stroke="var(--border)" strokeWidth={4} strokeLinecap="round" />
      {score > 0 && <path d={arc(0, score, r)} fill="none" stroke="var(--accent)" strokeWidth={4} strokeLinecap="round" />}
      {ticks.map((t) => {
        const major = t % 50 === 0;
        const mid = t % 10 === 0;
        const [x1, y1] = pt(t, r - 8);
        const [x2, y2] = pt(t, r - (major ? 20 : mid ? 15 : 11));
        return <line key={t} x1={x1} y1={y1} x2={x2} y2={y2} stroke={t <= score ? "var(--text-2)" : "var(--muted)"} strokeOpacity={mid ? 0.9 : 0.5} strokeWidth={major ? 1.5 : 1} />;
      })}
      {[0, 50, 100].map((t) => {
        // 0 et 100 sous les extrémités de l'arc, 50 à l'intérieur sous la graduation.
        const [x, y] = t === 50 ? pt(50, r - 32) : [pt(t, r)[0], cy + 14];
        return (
          <text key={t} x={x} y={y} fill="var(--muted)" fontSize={11} fontFamily="var(--font-mono)" textAnchor="middle" dominantBaseline="middle">
            {t}
          </text>
        );
      })}
      <line x1={cx} y1={cy} x2={nx} y2={ny} stroke="var(--text)" strokeWidth={1.5} strokeLinecap="round" />
      <circle cx={cx} cy={cy} r={4} fill="var(--surface)" stroke="var(--text)" strokeWidth={1.5} />
    </svg>
  );
}

/** Signature : petite échelle graduée horizontale avec repère et valeur. */
export function ScoreScale({ score, className }: { score: number; className?: string }) {
  return (
    <div className={cn("flex items-center gap-3", className)} title="Compatibilité avec votre profil (pas une probabilité d'admission)">
      <div className="relative h-3 w-24 shrink-0" aria-hidden>
        <div className="absolute inset-x-0 bottom-0 h-px bg-border" />
        {Array.from({ length: 11 }, (_, i) => (
          <div key={i} className="absolute bottom-0 w-px bg-muted/60" style={{ left: `${i * 10}%`, height: i % 5 === 0 ? 8 : 4 }} />
        ))}
        <div className="absolute bottom-0 h-0.5 bg-accent" style={{ width: `${score}%` }} />
        <div className="absolute -bottom-0.5 h-3 w-0.5 rounded-sm bg-text" style={{ left: `calc(${score}% - 1px)` }} />
      </div>
      <span className="tabular font-mono text-sm text-text">{score}</span>
    </div>
  );
}

/** Lecture compacte du score (anneau monochrome), pour en-têtes et tableaux. */
export function ScoreRing({ score, size = 64 }: { score: number; size?: number }) {
  const r = (size - 6) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} title="Compatibilité avec votre profil (pas une probabilité d'admission)">
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="var(--border)" strokeWidth={3} fill="none" />
        <circle cx={size / 2} cy={size / 2} r={r} stroke="var(--accent)" strokeWidth={3} fill="none" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - score / 100)} />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="tabular font-mono leading-none text-text" style={{ fontSize: Math.round(size * 0.3) }}>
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
