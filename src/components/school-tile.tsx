"use client";

import { Columns3, Heart, X } from "lucide-react";
import Link from "next/link";
import { APP_STATUS_LABEL } from "@/lib/domains";
import { useApp } from "@/lib/store";
import type { CompatibilityScore } from "@/lib/scoring";
import type { School } from "@/lib/types";
import { cn } from "@/lib/utils";
import { DemoBadge, DomainChips, ScoreScale, SchoolLogo, StatusBadge, butAdmissionSummary, schoolReliability } from "./school-bits";
import { Card } from "./ui";

const tileAction =
  "flex h-8 items-center gap-2 rounded-md px-2 text-xs transition-colors duration-150 ease-out hover:bg-surface-2 hover:text-text disabled:opacity-40";

export function SchoolTile({ school, score, footer }: { school: School; score: CompatibilityScore; footer?: React.ReactNode }) {
  const decision = useApp((s) => s.decisions[school.id]?.decision);
  const app = useApp((s) => s.applications[school.id]);
  const inCompare = useApp((s) => s.compare.includes(school.id));
  const compareFull = useApp((s) => s.compare.length >= 4);
  const setDecision = useApp((s) => s.setDecision);
  const toggleCompare = useApp((s) => s.toggleCompare);
  const adm = butAdmissionSummary(school);

  return (
    <Card data-testid="school-tile" className="group relative flex flex-col overflow-hidden transition-colors duration-150 ease-out hover:border-[color-mix(in_oklab,var(--text)_16%,transparent)]">
      <Link href={`/ecole/${school.id}`} className="flex flex-1 flex-col gap-4 p-5">
        <div className="flex items-start gap-3">
          <SchoolLogo school={school} size={40} />
          <div className="min-w-0 flex-1">
            <h3 className="line-clamp-2 font-medium leading-snug text-text">{school.name}</h3>
            <p className="mt-1 text-sm text-text-2">
              {school.city} · {school.region}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3">
          <ScoreScale score={score.total} />
          <span className="text-xs text-muted">compatibilité</span>
        </div>

        <DomainChips domains={school.domains.value ?? []} max={4} />

        <div className="mt-auto flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-border pt-3 text-sm">
          <span className="text-text-2">
            Admission <span className="text-text">{adm.text.charAt(0).toLowerCase() + adm.text.slice(1)}</span>
          </span>
          {school.isDemo ? <DemoBadge /> : <StatusBadge status={schoolReliability(school)} />}
        </div>
        {app && (
          <p className="-mt-2 text-xs text-text-2">
            Statut <span className="text-text">{APP_STATUS_LABEL[app.status]}</span>
          </p>
        )}
      </Link>

      <div className="flex items-center gap-1 border-t border-border px-2 py-2">
        <button
          onClick={() => setDecision(school.id, decision === "like" ? null : "like")}
          className={cn(tileAction, decision === "like" ? "text-accent" : "text-text-2")}
          aria-label="Aimer"
          aria-pressed={decision === "like"}
        >
          <Heart className={cn("size-4", decision === "like" && "fill-current")} strokeWidth={1.5} /> {decision === "like" ? "Aimée" : "Aimer"}
        </button>
        <button
          onClick={() => setDecision(school.id, decision === "dislike" ? null : "dislike")}
          className={cn(tileAction, decision === "dislike" ? "text-text" : "text-text-2")}
          aria-label="Rejeter"
          aria-pressed={decision === "dislike"}
        >
          <X className="size-4" strokeWidth={1.5} /> {decision === "dislike" ? "Écartée" : "Écarter"}
        </button>
        <button
          onClick={() => toggleCompare(school.id)}
          disabled={!inCompare && compareFull}
          className={cn(tileAction, "ml-auto", inCompare ? "text-accent" : "text-text-2")}
          title={!inCompare && compareFull ? "4 écoles maximum" : "Ajouter au comparateur"}
          aria-pressed={inCompare}
        >
          <Columns3 className="size-4" strokeWidth={1.5} /> {inCompare ? "Comparée" : "Comparer"}
        </button>
      </div>
      {footer}
    </Card>
  );
}
