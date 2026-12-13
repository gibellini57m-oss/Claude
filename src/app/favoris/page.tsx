"use client";

import { Hydrated } from "@/components/hydrated";
import { Columns3, Download, Heart, Trash2 } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { StatusSelect } from "@/components/application-editor";
import { SchoolTile } from "@/components/school-tile";
import { Button, ConfirmButton, EmptyState, PageHeader, buttonVariants } from "@/components/ui";
import { ALL_SCHOOLS, getSchool } from "@/data";
import { APP_STATUS_LABEL, STATUS_ORDER } from "@/lib/domains";
import { applicationsToCsv, downloadText } from "@/lib/csv";
import { useScores } from "@/lib/hooks";
import { useApp } from "@/lib/store";
import type { ApplicationStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

function FavoritesPage() {
  const applications = useApp((s) => s.applications);
  const compare = useApp((s) => s.compare);
  const removeApplication = useApp((s) => s.removeApplication);
  const scores = useScores();
  const [tab, setTab] = useState<"tous" | ApplicationStatus>("tous");

  const apps = useMemo(
    () =>
      Object.values(applications)
        .filter((a) => getSchool(a.schoolId))
        .sort((a, b) => STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status) || scores[b.schoolId].total - scores[a.schoolId].total),
    [applications, scores],
  );
  const counts = useMemo(() => {
    const c: Partial<Record<ApplicationStatus, number>> = {};
    for (const a of apps) c[a.status] = (c[a.status] ?? 0) + 1;
    return c;
  }, [apps]);
  const shown = tab === "tous" ? apps : apps.filter((a) => a.status === tab);
  const orphan = Object.keys(applications).filter((id) => !getSchool(id));

  return (
    <div>
      <PageHeader
        kicker="Écoles d'ingénieurs · sélection"
        title="Mes favoris"
        subtitle={`${apps.length} école${apps.length > 1 ? "s" : ""} retenue${apps.length > 1 ? "s" : ""} · modifiez le statut sans perdre vos informations`}
        actions={
          <>
            <Link href="/comparateur" className={buttonVariants({ variant: compare.length >= 2 ? "default" : "secondary" })}>
              <Columns3 className="size-4" /> Comparer ({compare.length})
            </Link>
            <Button variant="secondary" disabled={!apps.length} onClick={() => downloadText(`favoris-${new Date().toISOString().slice(0, 10)}.csv`, applicationsToCsv(apps, scores))}>
              <Download className="size-4" /> Export CSV
            </Button>
          </>
        }
      />

      {orphan.length > 0 && (
        <p className="mb-4 rounded-xl bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-400">
          {orphan.length} favori(s) concernent des écoles retirées du catalogue : leurs données sont conservées et restent exportables.
        </p>
      )}

      <div className="scrollbar-thin -mx-4 mb-6 flex gap-2 overflow-x-auto px-4 pb-1 sm:flex-wrap sm:overflow-visible">
        <TabBtn active={tab === "tous"} onClick={() => setTab("tous")}>
          Tous · {apps.length}
        </TabBtn>
        {STATUS_ORDER.map((s) => (
          <TabBtn key={s} active={tab === s} onClick={() => setTab(s)}>
            {APP_STATUS_LABEL[s]} · {counts[s] ?? 0}
          </TabBtn>
        ))}
      </div>

      {shown.length ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {shown.map((a) => {
            const school = getSchool(a.schoolId)!;
            return (
              <SchoolTile
                key={a.schoolId}
                school={school}
                score={scores[a.schoolId]}
                footer={
                  <div className="flex items-center gap-2 border-t border-border bg-surface-2/40 px-3 py-2">
                    <StatusSelect schoolId={a.schoolId} value={a.status} className="flex-1" />
                    <Link href={`/candidatures?ecole=${a.schoolId}`} className={buttonVariants({ variant: "ghost", size: "sm" })}>
                      Suivi
                    </Link>
                    <ConfirmButton
                      aria-label="Retirer des favoris"
                      title="Retirer des favoris (supprime notes et checklist)"
                      variant="ghost"
                      size="sm"
                      confirmLabel="Retirer ?"
                      onConfirm={() => removeApplication(a.schoolId)}
                    >
                      <Trash2 className="size-4" />
                    </ConfirmButton>
                  </div>
                }
              />
            );
          })}
        </div>
      ) : (
        <EmptyState icon={<Heart className="size-6" />} title={apps.length ? "Aucune école avec ce statut" : "Pas encore de favoris"}>
          {apps.length ? (
            "Changez d'onglet ou modifiez le statut d'une école."
          ) : (
            <>
              Glissez des cartes vers la droite dans <Link className="text-accent underline" href="/">Découvrir</Link> ou aimez des écoles
              depuis <Link className="text-accent underline" href="/explorer">Explorer</Link> ({ALL_SCHOOLS.length} au catalogue).
            </>
          )}
        </EmptyState>
      )}
    </div>
  );
}

function TabBtn({ active, children, onClick }: { active: boolean; children: React.ReactNode; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={cn("shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors", active ? "bg-accent text-accent-ink" : "bg-surface-2 text-text-2 hover:text-text")}
    >
      {children}
    </button>
  );
}

export default function Page() {
  return (
    <Hydrated>
      <FavoritesPage />
    </Hydrated>
  );
}
