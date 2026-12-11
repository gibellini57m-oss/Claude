"use client";

import { AlertTriangle, CalendarCheck, ChevronDown, ChevronLeft, ChevronRight, Clock, Download } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState } from "react";
import { Hydrated } from "@/components/hydrated";
import { ApplicationEditor } from "@/components/application-editor";
import { SchoolLogo } from "@/components/school-bits";
import { Badge, Button, Card, EmptyState, PageHeader } from "@/components/ui";
import { getSchool } from "@/data";
import { APP_STATUS_COLOR, APP_STATUS_LABEL, STATUS_ORDER } from "@/lib/domains";
import { applicationsToCsv, downloadText } from "@/lib/csv";
import { collectDeadlines, urgency, type DeadlineEvent, type Urgency } from "@/lib/deadlines";
import { useScores } from "@/lib/hooks";
import { STATUS_LABEL } from "@/lib/sourced";
import { useApp } from "@/lib/store";
import { cn, formatDate } from "@/lib/utils";

const URG_STYLE: Record<Urgency, string> = {
  past: "bg-zinc-500/15 text-zinc-700 dark:text-zinc-400 ring-zinc-500/30",
  urgent: "bg-rose-500/15 text-rose-700 dark:text-rose-400 ring-rose-500/30",
  soon: "bg-amber-500/15 text-amber-700 dark:text-amber-400 ring-amber-500/30",
  later: "bg-sky-500/15 text-sky-700 dark:text-sky-400 ring-sky-500/30",
};
const KIND_LABEL: Record<DeadlineEvent["kind"], string> = {
  ouverture: "Ouverture",
  limite: "Date limite",
  entretien: "Entretien",
  envoi: "Envoi",
};

function relDays(d: number) {
  if (d < 0) return `dépassée de ${-d} j`;
  if (d === 0) return "aujourd'hui";
  return `dans ${d} j`;
}

export default function ApplicationsPage() {
  return (
    <Suspense>
      <Hydrated>
        <ApplicationsInner />
      </Hydrated>
    </Suspense>
  );
}

function ApplicationsInner() {
  const params = useSearchParams();
  const applications = useApp((s) => s.applications);
  const scores = useScores();
  const [openId, setOpenId] = useState<string | null>(params.get("ecole"));

  const apps = useMemo(
    () => Object.values(applications).filter((a) => getSchool(a.schoolId)).sort((a, b) => STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status)),
    [applications],
  );
  const events = useMemo(() => collectDeadlines(apps), [apps]);
  // Alertes : uniquement les échéances « limite » des candidatures non encore envoyées.
  const pending = new Set(apps.filter((a) => !["envoyee", "entretien", "admis", "refuse"].includes(a.status)).map((a) => a.schoolId));
  const alerts = events.filter((e) => e.kind === "limite" && pending.has(e.schoolId) && urgency(e.days) !== "later");

  if (!apps.length)
    return (
      <div>
        <PageHeader title="Candidatures" />
        <EmptyState icon={<CalendarCheck className="size-6" />} title="Aucune candidature suivie">
          Chaque école aimée apparaît ici automatiquement. Commencez par <Link href="/" className="text-accent underline">découvrir des écoles</Link>.
        </EmptyState>
      </div>
    );

  return (
    <div>
      <PageHeader
        title="Candidatures"
        subtitle="Suivi des dossiers, checklists et échéances — rentrée 2027"
        actions={
          <Button variant="secondary" onClick={() => downloadText(`candidatures-${new Date().toISOString().slice(0, 10)}.csv`, applicationsToCsv(apps, scores))}>
            <Download className="size-4" /> Export CSV
          </Button>
        }
      />

      {alerts.length > 0 && (
        <div className="mb-6 space-y-2" data-testid="alerts">
          {alerts.map((e, i) => (
            <div key={i} className={cn("flex items-center gap-3 rounded-xl px-4 py-3 text-sm ring-1", URG_STYLE[urgency(e.days)])}>
              <AlertTriangle className="size-4 shrink-0" />
              <span className="flex-1">
                <strong>{e.schoolName}</strong> — date limite {formatDate(e.date)} ({relDays(e.days)})
                {e.origin === "officiel" && <span className="opacity-75"> · fiche {e.academicYear}, {STATUS_LABEL[e.status as keyof typeof STATUS_LABEL]}</span>}
              </span>
              <button className="text-xs underline" onClick={() => setOpenId(e.schoolId)}>
                Ouvrir
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <div className="space-y-3">
          {apps.map((a) => {
            const school = getSchool(a.schoolId)!;
            const open = openId === a.schoolId;
            const done = a.checklist.filter((c) => c.done).length;
            const next = events.find((e) => e.schoolId === a.schoolId && e.days >= 0);
            return (
              <Card key={a.schoolId} className={cn("overflow-hidden transition-colors", open && "border-accent/40")}>
                <button className="flex w-full items-center gap-3 p-4 text-left" onClick={() => setOpenId(open ? null : a.schoolId)} aria-expanded={open}>
                  <SchoolLogo school={school} size={40} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-medium">{school.name}</div>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted">
                      <Badge className={cn("ring-1", APP_STATUS_COLOR[a.status])}>{APP_STATUS_LABEL[a.status]}</Badge>
                      <span>Checklist {done}/{a.checklist.length}</span>
                      {next && (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="size-3" /> {KIND_LABEL[next.kind]} {formatDate(next.date)}
                        </span>
                      )}
                    </div>
                  </div>
                  <ChevronDown className={cn("size-5 text-muted transition-transform", open && "rotate-180")} />
                </button>
                {open && (
                  <div className="border-t border-border p-4">
                    <div className="mb-4 text-xs">
                      <Link href={`/ecole/${school.id}`} className="text-accent hover:underline">
                        Voir la fiche détaillée et les informations d&apos;admission →
                      </Link>
                    </div>
                    <ApplicationEditor app={a} school={school} />
                  </div>
                )}
              </Card>
            );
          })}
        </div>

        <div className="space-y-6">
          <MonthCalendar events={events} />
          <Card className="p-4">
            <h3 className="mb-3 font-medium">Toutes les échéances</h3>
            {events.length ? (
              <ul className="space-y-2" data-testid="deadline-list">
                {events.map((e, i) => (
                  <li key={i} className="flex items-start gap-3 text-sm">
                    <Badge className={cn("mt-0.5 w-20 justify-center ring-1", URG_STYLE[urgency(e.days)])}>{relDays(e.days)}</Badge>
                    <div className="min-w-0">
                      <div className="truncate">
                        {KIND_LABEL[e.kind]} · <strong>{e.schoolName}</strong>
                      </div>
                      <div className="text-xs text-muted">
                        {formatDate(e.date)} · {e.origin === "perso" ? "saisie personnelle" : `fiche ${e.academicYear} (${STATUS_LABEL[e.status as keyof typeof STATUS_LABEL]})`}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted">Aucune date renseignée. Saisissez les dates dans chaque candidature dès qu&apos;elles sont publiées.</p>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}

function MonthCalendar({ events }: { events: DeadlineEvent[] }) {
  const [cursor, setCursor] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const y = cursor.getFullYear();
  const m = cursor.getMonth();
  const first = (new Date(y, m, 1).getDay() + 6) % 7; // lundi = 0
  const days = new Date(y, m + 1, 0).getDate();
  const today = new Date().toISOString().slice(0, 10);
  const byDay = new Map<string, DeadlineEvent[]>();
  for (const e of events) byDay.set(e.date.slice(0, 10), [...(byDay.get(e.date.slice(0, 10)) ?? []), e]);
  const cells = [...Array(first).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];

  return (
    <Card className="p-4">
      <div className="mb-3 flex items-center justify-between">
        <Button variant="ghost" size="icon" onClick={() => setCursor(new Date(y, m - 1, 1))} aria-label="Mois précédent">
          <ChevronLeft className="size-4" />
        </Button>
        <div className="font-medium capitalize">{cursor.toLocaleDateString("fr-FR", { month: "long", year: "numeric" })}</div>
        <Button variant="ghost" size="icon" onClick={() => setCursor(new Date(y, m + 1, 1))} aria-label="Mois suivant">
          <ChevronRight className="size-4" />
        </Button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-[11px] text-muted">
        {["L", "M", "M", "J", "V", "S", "D"].map((d, i) => (
          <div key={i}>{d}</div>
        ))}
        {cells.map((d, i) => {
          if (!d) return <div key={i} />;
          const key = `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
          const evs = byDay.get(key) ?? [];
          const worst = evs.length ? urgency(Math.min(...evs.map((e) => e.days))) : null;
          return (
            <div
              key={i}
              title={evs.map((e) => `${KIND_LABEL[e.kind]} · ${e.schoolName}`).join("\n")}
              className={cn(
                "flex aspect-square flex-col items-center justify-center rounded-lg text-xs",
                key === today && "ring-1 ring-accent",
                worst ? cn("font-semibold ring-1", URG_STYLE[worst]) : "text-text",
              )}
            >
              {d}
              {evs.length > 0 && <span className="mt-0.5 size-1 rounded-full bg-current" />}
            </div>
          );
        })}
      </div>
      <div className="mt-3 flex flex-wrap gap-2 text-[10px]">
        <Badge className={URG_STYLE.urgent}>≤ 7 jours</Badge>
        <Badge className={URG_STYLE.soon}>≤ 30 jours</Badge>
        <Badge className={URG_STYLE.later}>plus tard</Badge>
        <Badge className={URG_STYLE.past}>dépassée</Badge>
      </div>
    </Card>
  );
}
