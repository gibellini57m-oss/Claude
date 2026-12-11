"use client";

import { Columns3, Heart, MapPin, X } from "lucide-react";
import Link from "next/link";
import { APP_STATUS_COLOR, APP_STATUS_LABEL } from "@/lib/domains";
import { useApp } from "@/lib/store";
import type { CompatibilityScore } from "@/lib/scoring";
import type { School } from "@/lib/types";
import { cn } from "@/lib/utils";
import { DemoBadge, DomainChips, ScoreRing, SchoolLogo, StatusBadge, butAdmissionSummary, schoolReliability } from "./school-bits";
import { Badge, Card } from "./ui";

export function SchoolTile({ school, score, footer }: { school: School; score: CompatibilityScore; footer?: React.ReactNode }) {
  const decision = useApp((s) => s.decisions[school.id]?.decision);
  const app = useApp((s) => s.applications[school.id]);
  const inCompare = useApp((s) => s.compare.includes(school.id));
  const compareFull = useApp((s) => s.compare.length >= 4);
  const setDecision = useApp((s) => s.setDecision);
  const toggleCompare = useApp((s) => s.toggleCompare);
  const adm = butAdmissionSummary(school);

  return (
    <Card data-testid="school-tile" className="group relative flex flex-col overflow-hidden transition-all hover:-translate-y-0.5 hover:border-accent/40 hover:shadow-xl hover:shadow-black/20">
      <div className="h-1.5" style={{ background: school.color }} />
      <Link href={`/ecole/${school.id}`} className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex items-start gap-3">
          <SchoolLogo school={school} size={48} />
          <div className="min-w-0 flex-1">
            <h3 className="line-clamp-2 font-semibold leading-snug group-hover:text-accent">{school.name}</h3>
            <div className="mt-0.5 flex items-center gap-1 text-xs text-muted">
              <MapPin className="size-3" /> {school.city} · {school.region}
            </div>
          </div>
          <ScoreRing score={score.total} size={44} />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {school.isDemo ? <DemoBadge /> : <StatusBadge status={schoolReliability(school)} />}
          {app && <Badge className={cn("ring-1", APP_STATUS_COLOR[app.status])}>{APP_STATUS_LABEL[app.status]}</Badge>}
        </div>
        <DomainChips domains={school.domains.value ?? []} max={4} />
        <div className="mt-auto text-xs text-muted">
          Après BUT : <span className="text-text">{adm.text}</span>
        </div>
      </Link>
      <div className="flex items-center gap-1 border-t border-border px-2 py-1.5">
        <button
          onClick={() => setDecision(school.id, decision === "like" ? null : "like")}
          className={cn("flex items-center gap-1 rounded-lg px-2 py-1 text-xs hover:bg-surface-2", decision === "like" ? "text-emerald-700 dark:text-emerald-400" : "text-muted")}
          aria-label="Aimer"
        >
          <Heart className={cn("size-3.5", decision === "like" && "fill-current")} /> {decision === "like" ? "Aimée" : "Aimer"}
        </button>
        <button
          onClick={() => setDecision(school.id, decision === "dislike" ? null : "dislike")}
          className={cn("flex items-center gap-1 rounded-lg px-2 py-1 text-xs hover:bg-surface-2", decision === "dislike" ? "text-rose-700 dark:text-rose-400" : "text-muted")}
          aria-label="Rejeter"
        >
          <X className="size-3.5" /> {decision === "dislike" ? "Écartée" : "Écarter"}
        </button>
        <button
          onClick={() => toggleCompare(school.id)}
          disabled={!inCompare && compareFull}
          className={cn("ml-auto flex items-center gap-1 rounded-lg px-2 py-1 text-xs hover:bg-surface-2 disabled:opacity-40", inCompare ? "text-accent" : "text-muted")}
          title={!inCompare && compareFull ? "4 écoles maximum" : "Ajouter au comparateur"}
        >
          <Columns3 className="size-3.5" /> {inCompare ? "Comparée" : "Comparer"}
        </button>
      </div>
      {footer}
    </Card>
  );
}
