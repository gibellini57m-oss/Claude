"use client";

import { Hydrated } from "@/components/hydrated";
import { Columns3, Plus, X } from "lucide-react";
import Link from "next/link";
import { DemoBadge, ScoreRing, SchoolLogo, StatusBadge, butAdmissionSummary, schoolReliability } from "@/components/school-bits";
import { Button, Card, EmptyState, PageHeader, Select } from "@/components/ui";
import { getSchool } from "@/data";
import { APP_STATUS_LABEL, CURRENT_ACADEMIC_YEAR, DOMAIN_LABEL } from "@/lib/domains";
import { useSchools, useScores } from "@/lib/hooks";
import { useApp } from "@/lib/store";
import type { School, Sourced } from "@/lib/types";
import { cn, formatDate } from "@/lib/utils";

const UNKNOWN = "À vérifier";

function sv<T>(s: Sourced<T>, f: (v: T) => string = String): string {
  return s.value === null || s.status === "missing" ? UNKNOWN : f(s.value);
}

interface Row {
  label: string;
  get: (s: School) => string;
}

function ComparatorPage() {
  const compare = useApp((s) => s.compare);
  const toggle = useApp((s) => s.toggleCompare);
  const clear = useApp((s) => s.clearCompare);
  const applications = useApp((s) => s.applications);
  const schools = useSchools();
  const scores = useScores();
  const selected = compare.map(getSchool).filter((s): s is School => !!s);

  const rows: Row[] = [
    { label: "Compatibilité (profil)", get: (s) => `${scores[s.id].total}/100` },
    { label: "Fiabilité de la fiche", get: (s) => ({ verified: "Vérifiée", to_confirm: "À confirmer", missing: "Incomplète", demo: "Démo" })[schoolReliability(s)] },
    { label: "Localisation", get: (s) => `${s.city}, ${s.region}, ${s.country}` },
    { label: "Statut", get: (s) => sv(s.sector, (v) => (v === "public" ? "Public" : "Privé")) },
    { label: "Accréditation CTI", get: (s) => sv(s.ctiAccredited, (v) => (v ? "Oui" : "Non")) },
    { label: "Domaines scientifiques", get: (s) => sv(s.domains, (v) => v.map((d) => DOMAIN_LABEL[d]).join(", ")) },
    { label: "Spécialités", get: (s) => (s.specialties.length ? s.specialties.map((x) => x.name).join(" · ") : UNKNOWN) },
    { label: "Compatibilité BUT MP", get: (s) => butAdmissionSummary(s).text },
    {
      label: `Conditions d'admission (${CURRENT_ACADEMIC_YEAR})`,
      get: (s) => {
        const r = s.admissions.find((a) => a.academicYear === CURRENT_ACADEMIC_YEAR)?.routes ?? [];
        return r.length ? r.map((x) => `${x.label}${x.prerequisites.value ? " — " + x.prerequisites.value : ""}`).join(" | ") : UNKNOWN;
      },
    },
    { label: "Coût annuel", get: (s) => sv(s.tuition, (v) => v.label) },
    { label: "Apprentissage", get: (s) => sv(s.apprenticeshipAvailable, (v) => (v ? "Oui" : "Non")) },
    { label: "Orientation recherche", get: (s) => sv(s.research.level) },
    { label: "Doctorat", get: (s) => sv(s.research.doctorate) },
    { label: "Débouchés (métiers)", get: (s) => sv(s.careers.jobs, (v) => v.join(", ")) },
    { label: "Organismes de recherche", get: (s) => sv(s.careers.researchOrgs, (v) => v.join(", ")) },
    {
      label: `Calendrier ${CURRENT_ACADEMIC_YEAR}`,
      get: (s) => {
        const sess = s.admissions.find((a) => a.academicYear === CURRENT_ACADEMIC_YEAR);
        if (!sess || !sess.published) return `Calendrier ${CURRENT_ACADEMIC_YEAR.slice(0, 4)} non publié`;
        return sess.routes.map((r) => `${r.fromLevel} : ${r.opensAt.value ? formatDate(r.opensAt.value) : "?"} → ${r.deadline.value ? formatDate(r.deadline.value) : "?"}`).join(" | ") || UNKNOWN;
      },
    },
    { label: "Mon statut", get: (s) => (applications[s.id] ? APP_STATUS_LABEL[applications[s.id].status] : "—") },
  ];

  const candidates = schools.filter((s) => !compare.includes(s.id)).sort((a, b) => Number(!!applications[b.id]) - Number(!!applications[a.id]) || a.name.localeCompare(b.name));

  return (
    <div>
      <PageHeader
        kicker="Écoles d'ingénieurs · comparaison"
        title="Comparateur"
        subtitle="Sélectionnez de 2 à 4 écoles. Les lignes qui diffèrent sont mises en évidence ; les données inconnues restent « À vérifier »."
        actions={selected.length > 0 && <Button variant="ghost" onClick={clear}>Vider</Button>}
      />

      {selected.length < 4 && (
        <Card className="mb-6 flex flex-col gap-2 p-4 sm:flex-row sm:items-center">
          <Plus className="hidden size-4 text-muted sm:block" />
          <Select
            aria-label="Ajouter une école"
            value=""
            onChange={(e) => e.target.value && toggle(e.target.value)}
            className="sm:max-w-md"
          >
            <option value="">Ajouter une école au comparateur ({selected.length}/4)…</option>
            {candidates.map((s) => (
              <option key={s.id} value={s.id}>
                {applications[s.id] ? "♥ " : ""}
                {s.name}
              </option>
            ))}
          </Select>
        </Card>
      )}

      {selected.length < 2 ? (
        <EmptyState icon={<Columns3 className="size-6" />} title="Choisissez au moins 2 écoles">
          Utilisez le menu ci-dessus, ou le bouton « Comparer » depuis <Link href="/favoris" className="text-accent underline">vos favoris</Link>.
        </EmptyState>
      ) : (
        <div className="scrollbar-thin overflow-x-auto rounded-2xl border border-border">
          <table className="w-full min-w-[720px] border-collapse text-sm" data-testid="compare-table">
            <thead>
              <tr className="bg-surface">
                <th className="sticky left-0 z-10 w-48 bg-surface p-3 text-left text-xs font-medium text-muted">Critère</th>
                {selected.map((s) => (
                  <th key={s.id} className="p-3 text-left align-top font-normal">
                    <div className="flex items-start gap-3">
                      <SchoolLogo school={s} size={40} />
                      <div className="min-w-0 flex-1">
                        <Link href={`/ecole/${s.id}`} className="font-medium hover:text-accent">{s.shortName}</Link>
                        <div className="mt-1 flex flex-wrap gap-1">
                          {s.isDemo && <DemoBadge />}
                          <StatusBadge status={schoolReliability(s)} />
                        </div>
                      </div>
                      <ScoreRing score={scores[s.id].total} size={40} />
                      <button onClick={() => toggle(s.id)} aria-label={`Retirer ${s.shortName}`} className="text-muted hover:text-rose-400">
                        <X className="size-4" />
                      </button>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const values = selected.map(row.get);
                const known = values.filter((v) => v !== UNKNOWN);
                const differs = new Set(known).size > 1;
                return (
                  <tr key={row.label} className="border-t border-border">
                    <td className={cn("sticky left-0 z-10 bg-bg p-3 text-xs font-medium text-muted", differs && "border-l-2 border-l-accent text-text")}>
                      {row.label}
                      {differs && <span className="ml-1 text-accent">≠</span>}
                    </td>
                    {values.map((v, i) => (
                      <td key={i} className={cn("p-3 align-top", v === UNKNOWN && "italic text-muted", differs && v !== UNKNOWN && "bg-accent/5")}>
                        {v}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default function Page() {
  return (
    <Hydrated>
      <ComparatorPage />
    </Hydrated>
  );
}
