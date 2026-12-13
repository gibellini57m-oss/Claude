// MISSION CONTROL — accueil. La scène 3D occupe tout le premier écran ;
// en dessous, la journée, le stage et les écoles, écrits comme des phrases.
// Toutes les valeurs viennent des données réelles : rien n'est inventé.
import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowRight } from "lucide-react";
import { ALL_SCHOOLS, getSchool } from "@/data";
import { collectDeadlines } from "@/lib/deadlines";
import { APP_STATUS_LABEL, CURRENT_ACADEMIC_YEAR } from "@/lib/domains";
import { useHydrated } from "@/lib/hooks";
import { useApp } from "@/lib/store";
import type { ApplicationStatus } from "@/lib/types";
import { cn } from "@/lib/utils";
import { AtomStage } from "./atom-stage";
import { SegmentBar, type Segment } from "./ds";
import { STAGE_SENT, STAGE_STATUSES, needRelance, shortName, stageActions, useStage, type StageItem } from "./stage";
import { STAGE_COLOR } from "./stage-space";

const SCHOOL_PHASES: { label: string; statuses: ApplicationStatus[]; color: string }[] = [
  { label: "Repérées", statuses: ["favori", "prioritaire", "a_etudier", "a_contacter"], color: "var(--muted)" },
  { label: "Dossier en cours", statuses: ["a_preparer"], color: "var(--violet)" },
  { label: "Envoyées", statuses: ["envoyee", "entretien"], color: "var(--accent)" },
  { label: "Admis", statuses: ["admis"], color: "var(--positive)" },
];

const plural = (n: number, one: string, many = one + "s") => `${n} ${n > 1 ? many : one}`;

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
  const heroRef = useRef<HTMLElement>(null);
  const pillsRef = useRef<HTMLElement>(null);
  const [orbiting, setOrbiting] = useState<boolean | null>(null); // null : scène en chargement
  // Pastilles en orbite : éléments lus au montage de la scène, progression = défilement du hero.
  const orbit = useMemo(
    () => ({
      els: () => Array.from(pillsRef.current?.children ?? []) as HTMLElement[],
      progress: () => {
        const el = heroRef.current;
        if (!el) return 0;
        const span = el.offsetHeight - innerHeight;
        return span > 0 ? Math.min(1, Math.max(0, -el.getBoundingClientRect().top / (span * 0.4))) : 1;
      },
    }),
    [],
  );
  const hydrated = useHydrated();
  const apps = useApp((s) => s.applications);
  const profile = useApp((s) => s.profile);
  const stage = useStage();

  const stageOn = stage.status === "ready";
  const items: StageItem[] = stageOn ? stage.items : [];
  const goal = Math.max(1, Number(stageOn && stage.profil.objectif) || 15);
  const sent = items.filter((c) => STAGE_SENT.includes(c.statut)).length;
  const relances = items.filter(needRelance).length;
  const interviews = items.filter((c) => c.statut === "Entretien" || c.statut === "Accepté").length;

  const appList = hydrated ? Object.values(apps) : [];
  const deadlines = collectDeadlines(appList).filter((e) => e.days >= 0);
  const real = ALL_SCHOOLS.filter((s) => !s.isDemo);
  const published = real.filter((s) => s.admissions.find((a) => a.academicYear === CURRENT_ACADEMIC_YEAR)?.published).length;
  const year = CURRENT_ACADEMIC_YEAR.slice(0, 4);

  const firstName = (profile.name || String((stageOn && stage.profil.nom) || "")).trim().split(/\s+/)[0];
  const today = new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });

  const actions = [
    ...stageActions(items).map((a) => ({ space: "stage" as const, verb: a.kind, what: shortName(a.item.nom), detail: a.detail, hot: a.hot, href: a.letter ? `/stage-lettres?piste=${a.item.id}` : `/stage?piste=${a.item.id}` })),
    ...deadlines
      .filter((e) => e.days <= 30)
      .map((e) => ({
        space: "ecoles" as const,
        verb: e.kind === "limite" ? "Date limite" : e.kind === "ouverture" ? "Ouverture" : e.kind === "entretien" ? "Entretien" : "Envoi",
        what: e.schoolName,
        detail: `dans ${e.days} j`,
        hot: e.days <= 7,
        href: `/candidatures?ecole=${e.schoolId}`,
      })),
  ].slice(0, 7);

  const recentStage = [...items]
    .map((c) => ({ c, d: parseLocal(c.maj) }))
    .filter((x) => x.d)
    .sort((a, b) => b.d!.getTime() - a.d!.getTime())
    .slice(0, 4);
  const recentSchools = [...appList].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 4);

  const lead: string[] = [];
  if (relances) lead.push(`${plural(relances, "relance")} de stage à faire`);
  if (deadlines[0]) lead.push(`une échéance d'école dans ${deadlines[0].days} jours`);

  const lmReady = items.filter((c) => c.lm).length;
  const pills = [
    { href: "/stage", label: "Tableau de stage", n: stageOn ? plural(items.length, "piste") : null },
    { href: "/stage-lettres", label: "Lettres", n: stageOn ? `${lmReady} prête${lmReady > 1 ? "s" : ""}` : null },
    { href: "/stage-recherche", label: "Trouver des pistes", n: null },
    { href: "/candidatures", label: "Candidatures d'écoles", n: hydrated ? plural(appList.length, "suivie") : null },
    { href: "/", label: "Découvrir des écoles", n: `${real.length} au catalogue` },
  ];

  return (
    <div>
      {/* ── Premier écran : la scène, fixée pendant qu'on défile ; les pastilles entrent en orbite ── */}
      <section ref={heroRef} className="relative h-[260svh]">
        <div className="sticky top-0 isolate h-[100svh] min-h-[640px] overflow-hidden">
          <div className="absolute inset-0 -z-10 bg-[radial-gradient(55%_50%_at_50%_42%,color-mix(in_oklab,var(--violet)_9%,transparent),transparent_70%)]" />
          <AtomStage className="absolute inset-0 -z-10" orbit={orbit} onOrbit={setOrbiting} />
          <div className="absolute inset-x-0 bottom-0 -z-10 h-40 bg-gradient-to-t from-bg to-transparent" />

          <div className="mx-auto h-full max-w-[1320px] px-4 pt-24 sm:px-6 lg:px-10">
            <p className="text-[14px] text-text-2 first-letter:uppercase">{today}</p>
            <h1 className="mt-3 text-[44px] leading-[0.95] font-light tracking-[-0.045em] sm:text-[60px]">{firstName ? `Bonjour ${firstName}.` : "Bonjour."}</h1>
            <p className="serif mt-2 text-[24px] leading-tight text-text-2 sm:text-[30px]">un stage, une école, un pas après l&apos;autre.</p>
            <p className="mt-4 max-w-[40ch] text-[15px] leading-relaxed text-text-2">
              {lead.length
                ? `Aujourd'hui : ${lead.join(" et ")}.`
                : stageOn
                  ? `${plural(items.length, "piste")} de stage suivie${items.length > 1 ? "s" : ""}, ${plural(appList.length, "école")} en favori. Rien d'urgent aujourd'hui.`
                  : "Votre suivi de stage et vos écoles d'ingénieurs, au même endroit."}
            </p>
          </div>

          {/* Pastilles : de vrais raccourcis avec de vrais chiffres. En orbite quand la 3D tourne,
              sinon en simple rangée. */}
          <nav
            ref={pillsRef}
            aria-label="Raccourcis"
            className={cn(orbiting !== false ? "pointer-events-none absolute inset-0" : "absolute inset-x-0 bottom-16 flex gap-2.5 overflow-x-auto px-4 pb-2 sm:px-6 lg:px-10")}
          >
            {pills.map((x) => (
              <Link key={x.href} href={x.href} className={cn("group shrink-0 rounded-full focus-visible:outline-none", orbiting !== false && "pointer-events-none absolute top-0 left-0 opacity-0 will-change-transform")}>
                <span className="glass glass-lens relative flex h-14 items-center gap-3 rounded-full px-6 whitespace-nowrap transition-transform duration-200 ease-out group-hover:scale-[1.05] group-focus-visible:ring-2 group-focus-visible:ring-accent group-active:scale-[0.97] md:h-16 md:px-7">
                  <span className="text-[15px] text-text">{x.label}</span>
                  {x.n && <span className="mono text-[12.5px] text-muted group-hover:text-accent">{x.n}</span>}
                </span>
              </Link>
            ))}
          </nav>

          <div className="pointer-events-none absolute right-4 bottom-6 hidden items-center gap-3 text-[12px] text-muted sm:flex sm:right-6 lg:right-10">
            <span>Modèle d&apos;atome en points</span>
            <span className="h-3 w-px bg-border" />
            <span className="inline-flex items-center gap-1.5">
              Défiler <ArrowDown className="size-3.5" />
            </span>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-10">
        {/* ── Aujourd'hui ── */}
        <Section title="Aujourd'hui" aside={actions.length ? plural(actions.length, "chose") + " à faire" : undefined}>
          {actions.length ? (
            <ul className="divide-y divide-border border-y border-border">
              {actions.map((a, i) => (
                <li key={i}>
                  <Link href={a.href} className="group grid grid-cols-[auto_minmax(0,1fr)_auto] items-baseline gap-x-4 py-4 transition-colors duration-150 hover:bg-surface-2/40 sm:grid-cols-[150px_minmax(0,1fr)_auto]">
                    <span className={cn("text-[14px]", a.hot ? "text-warn" : "text-text-2")}>{a.verb}</span>
                    <span className="truncate text-[17px] text-text">{a.what}</span>
                    <span className="flex items-center gap-3 text-[13px] text-muted">
                      <span className="hidden sm:inline">{a.detail}</span>
                      <Dot space={a.space} />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="max-w-[60ch] border-y border-border py-6 text-[15px] text-text-2">
              {stage.status === "loading"
                ? "Lecture de vos données…"
                : "Rien d'urgent. Les relances de stage apparaissent ici quatorze jours après un envoi, et les échéances d'écoles un mois avant."}
            </p>
          )}
        </Section>

        {/* ── Stage ── */}
        <Section title="Recherche de stage" space="stage" link={{ href: "/stage", label: "Ouvrir le tableau" }}>
          <div className="grid gap-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-16">
            <div>
              {stageOn ? (
                <>
                  <p className="text-[26px] leading-snug font-light tracking-[-0.02em] text-balance sm:text-[32px]">
                    <Num>{items.length}</Num> pistes, <Num>{sent}</Num> candidatures envoyées sur un objectif de <Num>{goal}</Num>
                    {interviews ? (
                      <>
                        , <Num>{interviews}</Num> entretien{interviews > 1 ? "s" : ""}
                      </>
                    ) : null}
                    .
                  </p>
                  <div className="mt-8">
                    <SegmentBar segments={STAGE_STATUSES.map((s) => ({ label: s, value: items.filter((c) => c.statut === s).length, color: STAGE_COLOR[s] }))} empty="Aucune piste pour l'instant." />
                  </div>
                </>
              ) : (
                <p className="text-[15px] text-text-2">{stage.status === "loading" ? "Lecture de vos données…" : "Données de stage indisponibles pour le moment."}</p>
              )}
            </div>
            <Recent
              title="Dernières mises à jour"
              rows={recentStage.map(({ c, d }) => ({ key: c.id, name: shortName(c.nom), meta: `${c.statut} · ${dayLabel(d!)}`, href: `/stage?piste=${c.id}` }))}
              empty="Aucune piste encore."
            />
          </div>
        </Section>

        {/* ── Écoles ── */}
        <Section title="Écoles d'ingénieurs" space="ecoles" link={{ href: "/favoris", label: "Voir les favoris" }}>
          <div className="grid gap-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-16">
            <div>
              <p className="text-[26px] leading-snug font-light tracking-[-0.02em] text-balance sm:text-[32px]">
                <Num>{appList.length}</Num> école{appList.length > 1 ? "s" : ""} en favori sur <Num>{real.length}</Num> au catalogue. Calendriers {year} publiés : <Num>{published}</Num>.
              </p>
              <div className="mt-8">
                <SegmentBar
                  segments={SCHOOL_PHASES.map((p): Segment => ({ label: p.label, value: appList.filter((a) => p.statuses.includes(a.status)).length, color: p.color }))}
                  empty="Aucune école en favori : commencez par Découvrir."
                />
              </div>
              <p className="mt-6 max-w-[60ch] text-[13.5px] leading-relaxed text-muted">
                Les fiches restent « à confirmer » tant qu&apos;elles n&apos;ont pas été vérifiées sur le site officiel de chaque école.
              </p>
            </div>
            <div className="space-y-10">
              <Recent
                title="Prochaines échéances"
                rows={deadlines.slice(0, 4).map((e) => ({
                  key: e.schoolId + e.kind + e.date,
                  name: e.schoolName,
                  meta: new Date(e.date).toLocaleDateString("fr-FR", { day: "numeric", month: "long" }) + (e.origin === "perso" ? " · saisie personnelle" : ""),
                  right: `J−${e.days}`,
                  href: `/candidatures?ecole=${e.schoolId}`,
                }))}
                empty={`Aucune date saisie. Les calendriers ${year} ne sont pas encore publiés.`}
              />
              {recentSchools.length > 0 && (
                <Recent
                  title="Dernières mises à jour"
                  rows={recentSchools.map((a) => ({ key: a.schoolId, name: getSchool(a.schoolId)?.shortName ?? a.schoolId, meta: `${APP_STATUS_LABEL[a.status]} · ${dayLabel(new Date(a.updatedAt))}`, href: `/ecole/${a.schoolId}` }))}
                  empty=""
                />
              )}
            </div>
          </div>
        </Section>

        <footer className="flex flex-wrap justify-between gap-4 border-t border-border py-8 text-[13px] text-muted">
          <span>Mission Control · BUT Mesures Physiques, parcours vers l&apos;école d&apos;ingénieurs</span>
          <span>{stageOn && stage.offline ? "Données de stage gardées sur cet appareil" : "Données de stage synchronisées"}</span>
        </footer>
      </div>
    </div>
  );
}

function Section({ title, aside, link, space, children }: { title: string; aside?: string; link?: { href: string; label: string }; space?: "stage" | "ecoles"; children: React.ReactNode }) {
  return (
    <section className="grid gap-6 py-14 md:grid-cols-[220px_minmax(0,1fr)] md:gap-10 md:py-20 lg:grid-cols-[280px_minmax(0,1fr)]">
      <div>
        <h2 className="flex items-center gap-2.5 text-[15px] font-medium">
          {space && <span className={cn("size-2 rounded-full", space === "stage" ? "bg-violet" : "bg-accent")} />}
          {title}
        </h2>
        {aside && <p className="mt-1 text-[14px] text-muted">{aside}</p>}
        {link && (
          <Link href={link.href} className="group mt-4 inline-flex items-center gap-1.5 text-[14px] text-text-2 transition-colors duration-150 hover:text-text">
            {link.label}
            <ArrowRight className="size-3.5 transition-transform duration-150 ease-out group-hover:translate-x-0.5" />
          </Link>
        )}
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

function Num({ children }: { children: React.ReactNode }) {
  return <span className="mono text-[0.86em] font-normal text-accent">{children}</span>;
}

function Dot({ space }: { space: "stage" | "ecoles" }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[12.5px]">
      <span className={cn("size-1.5 rounded-full", space === "stage" ? "bg-violet" : "bg-accent")} />
      {space === "stage" ? "Stage" : "Écoles"}
    </span>
  );
}

function Recent({ title, rows, empty }: { title: string; rows: { key: string; name: string; meta: string; right?: string; href: string }[]; empty: string }) {
  return (
    <div>
      <h3 className="text-[14px] text-muted">{title}</h3>
      {rows.length ? (
        <ul className="mt-3 divide-y divide-border border-t border-border">
          {rows.map((r) => (
            <li key={r.key}>
              <Link href={r.href} className="flex items-baseline justify-between gap-4 py-3 transition-colors duration-150 hover:text-accent">
                <span className="min-w-0">
                  <span className="block truncate text-[15px]">{r.name}</span>
                  <span className="block text-[13px] text-muted">{r.meta}</span>
                </span>
                {r.right && <span className="mono shrink-0 text-[13px] text-text-2">{r.right}</span>}
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 border-t border-border pt-3 text-[14px] text-text-2">{empty}</p>
      )}
    </div>
  );
}
