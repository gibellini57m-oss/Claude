"use client";

import { ArrowLeft, Columns3, ExternalLink, Heart, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ApplicationEditor } from "@/components/application-editor";
import {
  DemoBadge,
  DomainChips,
  Provenance,
  ScoreBreakdown,
  ScoreRing,
  SchoolLogo,
  SourcedField,
  StatusBadge,
  schoolReliability,
} from "@/components/school-bits";
import { Badge, Button, Card, EmptyState } from "@/components/ui";
import { getSchool } from "@/data";
import { CURRENT_ACADEMIC_YEAR } from "@/lib/domains";
import { useScores } from "@/lib/hooks";
import { useApp } from "@/lib/store";
import type { AdmissionRoute, SelectionMode } from "@/lib/types";
import { cn, formatDate } from "@/lib/utils";

const MODE_LABEL: Record<SelectionMode, string> = {
  dossier: "Sur dossier",
  dossier_entretien: "Dossier + entretien",
  concours: "Concours",
  inconnu: "À vérifier",
};

const SECTIONS = [
  ["presentation", "Présentation"],
  ["formations", "Formations"],
  ["admission", "Admission"],
  ["debouches", "Débouchés"],
  ["infos", "Infos pratiques"],
  ["compatibilite", "Compatibilité"],
  ["candidature", "Ma candidature"],
] as const;

const list = (v: string[]) => (v.length ? <ul className="list-inside list-disc space-y-0.5">{v.map((x) => <li key={x}>{x}</li>)}</ul> : <span className="italic text-muted">Aucun</span>);

export function SchoolView({ id }: { id: string }) {
  const school = getSchool(id);
  const router = useRouter();
  const scores = useScores();
  const decision = useApp((s) => s.decisions[id]?.decision);
  const app = useApp((s) => s.applications[id]);
  const inCompare = useApp((s) => s.compare.includes(id));
  const setDecision = useApp((s) => s.setDecision);
  const toggleCompare = useApp((s) => s.toggleCompare);

  if (!school)
    return (
      <EmptyState icon={<X className="size-6" />} title="École introuvable">
        <Link href="/explorer" className="text-accent underline">Retour au catalogue</Link>
      </EmptyState>
    );

  const score = scores[school.id];
  const sessions = [...school.admissions].sort((a, b) => b.academicYear.localeCompare(a.academicYear));
  const current = sessions.find((s) => s.academicYear === CURRENT_ACADEMIC_YEAR);

  return (
    <div>
      <button onClick={() => router.back()} className="mb-4 inline-flex items-center gap-1 text-sm text-muted hover:text-text">
        <ArrowLeft className="size-4" /> Retour
      </button>

      {/* En-tête */}
      <Card className="relative mb-6 overflow-hidden">
        <div className="absolute inset-0 opacity-40" style={{ background: `radial-gradient(80% 120% at 0% 0%, ${school.color}aa, transparent 60%)` }} />
        <div className="relative flex flex-col gap-5 p-6 sm:flex-row sm:items-center">
          <SchoolLogo school={school} size={80} />
          <div className="min-w-0 flex-1">
            <div className="mb-2 flex flex-wrap gap-1.5">
              {school.isDemo && <DemoBadge />}
              <StatusBadge status={schoolReliability(school)} />
              {school.parentInstitution && <Badge>{school.parentInstitution}</Badge>}
            </div>
            <h1 className="text-[30px] leading-[1.05] font-light tracking-[-0.025em] text-balance sm:text-[42px]">{school.name}</h1>
            <p className="mt-1 text-sm text-muted">
              {school.city} · {school.region} · {school.country} · fiche revue le {formatDate(school.lastReviewed)}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button variant={decision === "like" ? "default" : "secondary"} onClick={() => setDecision(id, decision === "like" ? null : "like")}>
                <Heart className={cn("size-4", decision === "like" && "fill-current")} /> {decision === "like" ? "Dans mes favoris" : "J'aime"}
              </Button>
              <Button variant={decision === "dislike" ? "danger" : "secondary"} onClick={() => setDecision(id, decision === "dislike" ? null : "dislike")}>
                <X className="size-4" /> {decision === "dislike" ? "Écartée" : "Écarter"}
              </Button>
              <Button variant={inCompare ? "default" : "outline"} onClick={() => toggleCompare(id)}>
                <Columns3 className="size-4" /> {inCompare ? "Dans le comparateur" : "Comparer"}
              </Button>
              {school.website.value && (
                <a href={school.website.value} target="_blank" rel="noreferrer" className="inline-flex h-10 items-center gap-2 rounded-xl px-4 text-sm text-accent hover:bg-surface-2">
                  Site officiel <ExternalLink className="size-4" />
                </a>
              )}
            </div>
          </div>
          <div className="flex flex-col items-center gap-1">
            <ScoreRing score={score.total} size={92} />
            <span className="text-[11px] text-muted">Compatibilité</span>
          </div>
        </div>
      </Card>

      {!school.isDemo && schoolReliability(school) !== "verified" && (
        <div className="mb-6 rounded-xl bg-amber-500/10 p-4 text-sm text-amber-800 dark:text-amber-300 ring-1 ring-amber-500/25">
          <strong>Fiche en cours de vérification.</strong> Les informations marquées « À confirmer » n&apos;ont pas encore été contrôlées sur une source
          officielle récente ; « Non renseigné » signifie qu&apos;aucune information fiable n&apos;a été trouvée. Consultez toujours le site officiel
          avant de candidater.
        </div>
      )}

      {/* Sommaire */}
      <nav className="scrollbar-thin sticky top-0 z-20 -mx-4 mb-6 flex gap-1 overflow-x-auto bg-bg/85 px-4 py-2 backdrop-blur">
        {SECTIONS.map(([k, l]) => (
          <a key={k} href={`#${k}`} className="shrink-0 rounded-full px-3 py-1.5 text-xs text-muted hover:bg-surface-2 hover:text-text">
            {l}
          </a>
        ))}
      </nav>

      <div className="space-y-6">
        <Section id="presentation" title="Présentation">
          <SourcedField label="Adresse" field={school.address} />
          <SourcedField label="Site officiel" field={school.website} render={(v) => <a href={v} target="_blank" rel="noreferrer" className="text-accent hover:underline">{v}</a>} />
          <SourcedField label="Statut" field={school.sector} render={(v) => (v === "public" ? "Établissement public" : "Établissement privé")} />
          <SourcedField label="Accréditation CTI" field={school.ctiAccredited} render={(v) => (v ? "Diplôme accrédité par la CTI" : "Non accrédité CTI (ou hors France)")} />
          <SourcedField label="Domaines" field={school.domains} render={(v) => <DomainChips domains={v} />} />
        </Section>

        <Section id="formations" title="Formations">
          <div className="border-b border-border/60 py-3">
            <div className="mb-2 text-sm font-medium text-text-2">Spécialités d&apos;ingénieur</div>
            {school.specialties.length ? (
              <div className="grid gap-3 md:grid-cols-2">
                {school.specialties.map((sp) => (
                  <div key={sp.name} className="rounded-xl bg-surface-2/60 p-3 text-sm">
                    <div className="font-medium">{sp.name}</div>
                    {sp.tracks && <div className="mt-1 text-xs text-muted">Parcours : {sp.tracks.join(", ")}</div>}
                    <div className="mt-2 flex flex-wrap gap-1.5"><DomainChips domains={sp.domains} /></div>
                    <div className="mt-2 grid gap-1 text-xs">
                      <div>
                        Ouverte en admission parallèle : <strong>{sp.openToParallelAdmission.value === null ? "À vérifier" : sp.openToParallelAdmission.value ? "Oui" : "Non"}</strong>
                      </div>
                      <div>
                        Apprentissage : <strong>{sp.apprenticeship.value === null ? "À vérifier" : sp.apprenticeship.value ? "Oui" : "Non"}</strong>
                      </div>
                    </div>
                    <div className="mt-1"><StatusBadge status={sp.status} /></div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm italic text-muted">Liste des spécialités à vérifier sur le site officiel.</p>
            )}
            <p className="mt-2 text-xs text-muted">Une spécialité de l&apos;école n&apos;est pas forcément accessible en admission parallèle : vérifiez la mention ci-dessus.</p>
          </div>
          <SourcedField label="Programme pédagogique" field={school.program.overview} />
          <SourcedField label="Matières principales" field={school.program.mainSubjects} render={list} />
          <SourcedField label="Projets scientifiques" field={school.program.projects} />
          <SourcedField label="Travaux pratiques" field={school.program.labWork} />
          <SourcedField label="Orientation recherche" field={school.research.level} render={(v) => <span className="capitalize">{v}</span>} />
          <SourcedField label="Laboratoires" field={school.research.labs} render={list} />
          <SourcedField label="Doctorat" field={school.research.doctorate} />
          <SourcedField label="Mobilité internationale" field={school.research.international} />
          <SourcedField label="Apprentissage" field={school.apprenticeshipAvailable} render={(v) => (v ? "Disponible" : "Non")} />
          <SourcedField label="Coût annuel" field={school.tuition} render={(v) => v.label} />
        </Section>

        <Section id="admission" title="Admission après BUT Mesures Physiques">
          {sessions.map((session) => (
            <div key={session.academicYear} className="mb-4 last:mb-0">
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <h3 className="font-medium">Rentrée {session.academicYear}</h3>
                {session.academicYear !== CURRENT_ACADEMIC_YEAR && <Badge>Année passée — à titre indicatif</Badge>}
                {!session.published && <Badge className="bg-amber-500/15 text-amber-700 dark:text-amber-400 ring-amber-500/30">Calendrier {session.academicYear.slice(0, 4)} non publié</Badge>}
              </div>
              {session.routes.length ? (
                <div className="space-y-3">
                  {session.routes.map((r) => <RouteCard key={r.id} r={r} />)}
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-border p-4 text-sm text-muted">
                  <p>
                    Aucune voie d&apos;admission vérifiée pour cette rentrée. L&apos;accessibilité après BUT2 / BUT3 Mesures Physiques est{" "}
                    <strong className="text-text">à vérifier</strong> auprès de l&apos;école (page admissions du site officiel).
                  </p>
                  <p className="mt-2">Vous pouvez saisir vous-même les dates trouvées dans la section « Ma candidature ».</p>
                </div>
              )}
            </div>
          ))}
          {!current && <p className="text-sm text-muted">Données {CURRENT_ACADEMIC_YEAR} absentes — À vérifier.</p>}
        </Section>

        <Section id="debouches" title="Débouchés">
          <SourcedField label="Métiers" field={school.careers.jobs} render={list} />
          <SourcedField label="Secteurs" field={school.careers.sectors} render={list} />
          <SourcedField label="Laboratoires partenaires" field={school.careers.partnerLabs} render={list} />
          <SourcedField label="Entreprises partenaires" field={school.careers.partnerCompanies} render={list} />
          <SourcedField label="Organismes de recherche" field={school.careers.researchOrgs} render={list} />
          <SourcedField label="Poursuite en doctorat" field={school.research.doctorate} />
        </Section>

        <Section id="infos" title="Informations complémentaires">
          <SourcedField label="Logement étudiant" field={school.life.housing} />
          <SourcedField label="Coût de la vie" field={school.life.costOfLiving} />
          <SourcedField label="Transports" field={school.life.transport} />
          <SourcedField label="Vie étudiante" field={school.life.studentLife} />
          <SourcedField label="Associations" field={school.life.associations} />
          <SourcedField label="International" field={school.internationalProgram} render={(v) => (v ? "Parcours international proposé" : "Non")} />
        </Section>

        <Section id="compatibilite" title={`Compatibilité avec votre profil : ${score.total}/100`}>
          <ScoreBreakdown score={score} />
          <p className="mt-4 text-xs text-muted">
            Pondérations modifiables dans <Link href="/profil" className="text-accent underline">Profil &amp; paramètres</Link>.
          </p>
        </Section>

        <Section id="candidature" title="Ma candidature">
          {app ? (
            <ApplicationEditor app={app} school={school} />
          ) : (
            <div className="flex flex-col items-start gap-3 text-sm text-muted">
              Ajoutez cette école à vos favoris pour suivre la candidature (dates, checklist, notes).
              <Button onClick={() => setDecision(id, "like")}>
                <Heart className="size-4" /> Ajouter aux favoris
              </Button>
            </div>
          )}
        </Section>
      </div>
    </div>
  );
}

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <Card id={id} className="scroll-mt-16 p-5 sm:p-6">
      <h2 className="mb-2 text-lg font-medium">{title}</h2>
      {children}
    </Card>
  );
}

function RouteCard({ r }: { r: AdmissionRoute }) {
  const rows: [string, React.ReactNode, AdmissionRoute[keyof AdmissionRoute]][] = [
    ["BUT Mesures Physiques admis", r.butMPEligible.value === null ? null : r.butMPEligible.value ? "Oui" : "Non", r.butMPEligible],
    ["Année intégrée", r.entryYear.value ? `${r.entryYear.value}re/e année du cycle ingénieur` : null, r.entryYear],
    ["Sélection", r.mode.value ? MODE_LABEL[r.mode.value] : null, r.mode],
    ["Apprentissage", r.apprenticeship.value === null ? null : r.apprenticeship.value ? "Oui" : "Non", r.apprenticeship],
    ["Prérequis", r.prerequisites.value, r.prerequisites],
    ["Ouverture", r.opensAt.value ? formatDate(r.opensAt.value) : null, r.opensAt],
    ["Date limite", r.deadline.value ? formatDate(r.deadline.value) : null, r.deadline],
    ["Frais de candidature", r.fee.value, r.fee],
    ["Candidater", r.applyUrl.value ? <a href={r.applyUrl.value} target="_blank" rel="noreferrer" className="text-accent hover:underline">{r.applyUrl.value}</a> : null, r.applyUrl],
  ];
  return (
    <div className="rounded-xl bg-surface-2/50 p-4">
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <Badge className="bg-accent/15 text-accent ring-accent/30">Après {r.fromLevel}</Badge>
        <span className="font-medium">{r.label}</span>
      </div>
      <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
        {rows.map(([label, value, field]) => (
          <div key={label}>
            <dt className="text-xs text-muted">{label}</dt>
            <dd>{value ?? <span className="italic text-muted">À vérifier</span>}</dd>
            {typeof field === "object" && field && "status" in field && <Provenance field={field} />}
          </div>
        ))}
      </dl>
    </div>
  );
}
