// MISSION CONTROL — accueil. Synthèse réelle des deux espaces, sans donnée inventée.
import Link from "next/link";
import { ArrowRight, Briefcase, CalendarClock, GraduationCap } from "lucide-react";
import { ALL_SCHOOLS, getSchool } from "@/data";
import { collectDeadlines } from "@/lib/deadlines";
import { APP_STATUS_LABEL, CURRENT_ACADEMIC_YEAR } from "@/lib/domains";
import { useHydrated } from "@/lib/hooks";
import { useApp } from "@/lib/store";
import type { ApplicationStatus } from "@/lib/types";
import { AtomStage } from "./atom-stage";
import { Empty, HeadLink, Meter, Panel, PanelHead, Row, SegmentBar, SpaceTag, Stat, type Segment } from "./ds";
import { STAGE_SENT, STAGE_STATUSES, needRelance, shortName, stageActions, useStage, type StageItem } from "./stage";

export const STAGE_URL = "https://claude.ai/artifact/1USXtXKgiYdELyz3Hmj9vi";

const STAGE_COLOR: Record<string, string> = {
  "À étudier": "color-mix(in oklab, var(--muted) 45%, transparent)",
  "À postuler": "var(--muted)",
  "LM prête": "var(--violet)",
  Envoyée: "color-mix(in oklab, var(--accent) 55%, transparent)",
  Relance: "var(--warn)",
  Entretien: "var(--accent)",
  Accepté: "var(--positive)",
  Refus: "color-mix(in oklab, var(--negative) 60%, transparent)",
};

const SCHOOL_PHASES: { label: string; statuses: ApplicationStatus[]; color: string }[] = [
  { label: "Repérées", statuses: ["favori", "prioritaire", "a_etudier", "a_contacter"], color: "var(--muted)" },
  { label: "Dossier en cours", statuses: ["a_preparer"], color: "var(--violet)" },
  { label: "Envoyées", statuses: ["envoyee", "entretien"], color: "var(--accent)" },
  { label: "Admis", statuses: ["admis"], color: "var(--positive)" },
];

function dayLabel(d: Date) {
  const n = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(d).setHours(0, 0, 0, 0)) / 864e5);
  if (n <= 0) return "aujourd'hui";
  if (n === 1) return "hier";
  return `il y a ${n} j`;
}

function parseLocal(s?: string) {
  if (!s) return null;
  const [y, m, d] = s.slice(0, 10).split("-").map(Number);
  return y ? new Date(y, (m || 1) - 1, d || 1) : null;
}

export function MissionHome() {
  const hydrated = useHydrated();
  const apps = useApp((s) => s.applications);
  const profile = useApp((s) => s.profile);
  const stage = useStage();

  const items: StageItem[] = stage.status === "ready" ? stage.items : [];
  const stageOn = stage.status === "ready";
  const goal = Math.max(1, Number(stage.status === "ready" && stage.profil.objectif) || 15);
  const sent = items.filter((c) => STAGE_SENT.includes(c.statut)).length;
  const relances = items.filter(needRelance).length;
  const interviews = items.filter((c) => c.statut === "Entretien" || c.statut === "Accepté").length;

  const appList = hydrated ? Object.values(apps) : [];
  const deadlines = collectDeadlines(appList).filter((e) => e.days >= 0);
  const real = ALL_SCHOOLS.filter((s) => !s.isDemo);
  const published = real.filter((s) => s.admissions.find((a) => a.academicYear === CURRENT_ACADEMIC_YEAR)?.published).length;

  const firstName = (profile.name || String((stage.status === "ready" && stage.profil.nom) || "")).trim().split(/\s+/)[0];
  const today = new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  // ── À faire : actions du stage + échéances d'écoles à 30 jours ──
  const actions = [
    ...stageActions(items).map((a) => ({ space: "stage" as const, title: `${a.kind} · ${shortName(a.item.nom)}`, detail: a.detail, hot: a.hot, href: STAGE_URL, external: true })),
    ...deadlines
      .filter((e) => e.days <= 30)
      .map((e) => ({ space: "ecoles" as const, title: `${e.kind === "limite" ? "Date limite" : e.kind === "ouverture" ? "Ouverture" : e.kind === "entretien" ? "Entretien" : "Envoi"} · ${e.schoolName}`, detail: `Dans ${e.days} j`, hot: e.days <= 7, href: `/candidatures?ecole=${e.schoolId}`, external: false })),
  ].slice(0, 6);

  // ── Candidatures récentes, les deux espaces mêlés ──
  const recent = [
    ...items.map((c) => ({ space: "stage" as const, name: shortName(c.nom), status: c.statut as string, date: parseLocal(c.maj), href: STAGE_URL, external: true })),
    ...appList.map((a) => ({ space: "ecoles" as const, name: getSchool(a.schoolId)?.shortName ?? a.schoolId, status: APP_STATUS_LABEL[a.status], date: a.updatedAt ? new Date(a.updatedAt) : null, href: `/ecole/${a.schoolId}`, external: false })),
  ]
    .filter((r) => r.date)
    .sort((a, b) => b.date!.getTime() - a.date!.getTime())
    .slice(0, 5);

  const summary: string[] = [];
  if (relances) summary.push(`${relances} relance${relances > 1 ? "s" : ""} de stage à faire`);
  if (deadlines[0]) summary.push(`prochaine échéance d'école dans ${deadlines[0].days} jours`);
  if (stageOn && !relances) summary.push(`${sent} candidature${sent > 1 ? "s" : ""} de stage envoyée${sent > 1 ? "s" : ""} sur ${goal}`);

  const stageSegments: Segment[] = STAGE_STATUSES.map((s) => ({ label: s, value: items.filter((c) => c.statut === s).length, color: STAGE_COLOR[s] }));
  const schoolSegments: Segment[] = SCHOOL_PHASES.map((p) => ({ label: p.label, value: appList.filter((a) => p.statuses.includes(a.status)).length, color: p.color }));

  const stageNote =
    stage.status === "loading"
      ? "Connexion aux données de stage…"
      : stage.status === "ready"
        ? null
        : "Données de stage non connectées sur cette page. Elles restent dans l'application de stage actuelle.";

  return (
    <div className="mx-auto max-w-[1240px] space-y-5 px-4 pt-5 pb-10 sm:px-6 lg:space-y-6 lg:px-10 lg:pt-8">
      {/* ── Bandeau signature ── */}
      <Panel className="relative grid overflow-hidden lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
        <div className="relative z-10 order-2 flex flex-col justify-between gap-8 p-6 sm:p-8 lg:order-1 lg:p-10">
          <div>
            <p className="text-[13px] text-muted first-letter:uppercase">{today}</p>
            <h1 className="mt-4 text-[38px] leading-[1.04] font-medium tracking-[-0.025em] text-balance sm:text-[48px]">
              {firstName ? `Bonjour ${firstName}.` : "Bonjour."}
              <span className="block text-text-2">Où en est votre parcours&nbsp;?</span>
            </h1>
            <p className="mt-4 max-w-[46ch] text-[15px] leading-relaxed text-text-2">
              {summary.length ? summary.join(" · ") + "." : stageOn ? "Rien d'urgent aujourd'hui." : "Les données de stage ne sont pas encore connectées à cette page."}
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1 2xl:grid-cols-2">
            <SpaceCard
              href="/stage"
              icon={<Briefcase className="size-[18px]" strokeWidth={1.6} />}
              space="stage"
              title="Recherche de stage"
              line={stageOn ? `${items.length} piste${items.length > 1 ? "s" : ""} · ${sent} envoyée${sent > 1 ? "s" : ""}` : "BUT3 · Mesures Physiques"}
            />
            <SpaceCard
              href="/"
              icon={<GraduationCap className="size-[18px]" strokeWidth={1.6} />}
              space="ecoles"
              title="Écoles d'ingénieurs"
              line={`${appList.length} favorite${appList.length > 1 ? "s" : ""} · ${real.length} au catalogue`}
            />
          </div>
        </div>
        <div className="relative order-1 h-[300px] border-b border-border sm:h-[360px] lg:order-2 lg:h-auto lg:min-h-[480px] lg:border-b-0 lg:border-l">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_55%_at_55%_50%,color-mix(in_oklab,var(--accent)_7%,transparent),transparent_70%)]" />
          <AtomStage className="absolute inset-0" />
          <p className="absolute bottom-4 left-5 text-[12px] text-muted">Atome stylisé · nuage d&apos;une orbitale 2p</p>
        </div>
      </Panel>

      {/* ── Aujourd'hui ── */}
      <div className="grid gap-5 lg:grid-cols-3 lg:gap-6">
        <Panel>
          <PanelHead title="À faire" hint="Relances, lettres et échéances proches" />
          {actions.length ? (
            <div className="divide-y divide-border border-t border-border pb-1">
              {actions.map((a, i) => (
                <Row key={i} href={a.href} external={a.external}>
                  <span className={`size-1.5 shrink-0 rounded-full ${a.hot ? "bg-warn" : "bg-border"}`} aria-hidden />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[14px] text-text">{a.title}</div>
                    <div className="text-[12.5px] text-muted">{a.detail}</div>
                  </div>
                  <SpaceTag space={a.space} />
                </Row>
              ))}
            </div>
          ) : (
            <Empty>{stageNote ?? "Aucune action en attente. Les relances apparaissent ici 14 jours après un envoi."}</Empty>
          )}
        </Panel>

        <Panel>
          <PanelHead title="Prochaines échéances" hint={`Écoles · rentrée ${CURRENT_ACADEMIC_YEAR.slice(0, 4)}`} action={<HeadLink href="/candidatures">Calendrier</HeadLink>} />
          {deadlines.length ? (
            <div className="divide-y divide-border border-t border-border pb-1">
              {deadlines.slice(0, 5).map((e, i) => (
                <Row key={i} href={`/candidatures?ecole=${e.schoolId}`}>
                  <CalendarClock className="size-4 shrink-0 text-muted" strokeWidth={1.6} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[14px]">{e.schoolName}</div>
                    <div className="text-[12.5px] text-muted">
                      {new Date(e.date).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}
                      {e.origin === "perso" ? " · saisie personnelle" : ""}
                    </div>
                  </div>
                  <span className={`tabular shrink-0 text-[13px] ${e.days <= 7 ? "text-warn" : "text-text-2"}`}>J−{e.days}</span>
                </Row>
              ))}
            </div>
          ) : (
            <Empty>
              Aucune échéance saisie. Calendrier {CURRENT_ACADEMIC_YEAR.slice(0, 4)} publié pour {published} école{published > 1 ? "s" : ""} sur {real.length} : ajoutez vos dates dans le suivi des candidatures.
            </Empty>
          )}
        </Panel>

        <Panel>
          <PanelHead title="Candidatures récentes" hint="Dernières mises à jour, stage et écoles" />
          {recent.length ? (
            <div className="divide-y divide-border border-t border-border pb-1">
              {recent.map((r, i) => (
                <Row key={i} href={r.href} external={r.external}>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[14px]">{r.name}</div>
                    <div className="text-[12.5px] text-muted">
                      {r.status} · {dayLabel(r.date!)}
                    </div>
                  </div>
                  <SpaceTag space={r.space} />
                </Row>
              ))}
            </div>
          ) : (
            <Empty>{stageNote ?? "Aucune candidature pour l'instant. Aimez une école dans Découvrir pour commencer son suivi."}</Empty>
          )}
        </Panel>
      </div>

      {/* ── Progression ── */}
      <div className="grid gap-5 lg:grid-cols-2 lg:gap-6">
        <Panel className="pb-5">
          <PanelHead title="Progression · stage" action={<HeadLink href={STAGE_URL} external>Ouvrir</HeadLink>} />
          {stageOn ? (
            <div className="space-y-6 px-5">
              <div className="grid grid-cols-3 gap-4">
                <Stat value={items.length} label="pistes" />
                <Stat value={interviews} label="entretiens" tone={interviews ? "accent" : undefined} />
                <Stat value={relances} label="relances dues" tone={relances ? "warn" : undefined} />
              </div>
              <Meter value={sent} max={goal} label="Candidatures envoyées, objectif" />
              <SegmentBar segments={stageSegments} empty="Aucune piste enregistrée." />
            </div>
          ) : (
            <Empty>{stageNote}</Empty>
          )}
        </Panel>

        <Panel className="pb-5">
          <PanelHead title="Progression · écoles" action={<HeadLink href="/favoris">Favoris</HeadLink>} />
          <div className="space-y-6 px-5">
            <div className="grid grid-cols-3 gap-4">
              <Stat value={appList.length} label="favorites" />
              <Stat value={appList.filter((a) => a.status === "envoyee" || a.status === "entretien").length} label="dossiers envoyés" />
              <Stat value={`${published}/${real.length}`} label={`calendriers ${CURRENT_ACADEMIC_YEAR.slice(0, 4)} publiés`} />
            </div>
            <SegmentBar segments={schoolSegments} empty="Aucune école en favori pour l'instant." />
            <p className="text-[12.5px] leading-relaxed text-muted">
              Les fiches des {real.length} écoles réelles restent « à confirmer » tant qu&apos;elles n&apos;ont pas été vérifiées sur le site officiel.
            </p>
          </div>
        </Panel>
      </div>
    </div>
  );
}

function SpaceCard({ href, icon, space, title, line }: { href: string; icon: React.ReactNode; space: "stage" | "ecoles"; title: string; line: string }) {
  return (
    <Link
      href={href}
      className="group flex items-center gap-3 rounded-xl border border-border bg-surface-2/50 p-3.5 transition-[background-color,border-color,transform] duration-150 ease-out hover:border-[color-mix(in_oklab,var(--text)_16%,transparent)] hover:bg-surface-2 active:scale-[0.985]"
    >
      <span className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${space === "stage" ? "bg-violet/14 text-violet" : "bg-accent/14 text-accent"}`}>{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[14.5px] font-medium">{title}</span>
        <span className="tabular block truncate text-[12.5px] text-muted">{line}</span>
      </span>
      <ArrowRight className="size-4 shrink-0 text-muted transition-transform duration-150 ease-out group-hover:translate-x-0.5 group-hover:text-text" />
    </Link>
  );
}
