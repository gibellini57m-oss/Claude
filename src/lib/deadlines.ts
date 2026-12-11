import { getSchool } from "@/data";
import { daysUntil } from "./utils";
import type { Application } from "./types";

export interface DeadlineEvent {
  schoolId: string;
  schoolName: string;
  date: string;
  kind: "ouverture" | "limite" | "entretien" | "envoi";
  /** "perso" = saisi par l'utilisateur ; "officiel" = issu d'une fiche (avec statut). */
  origin: "perso" | "officiel";
  status?: string;
  academicYear?: string;
  days: number;
}

export type Urgency = "past" | "urgent" | "soon" | "later";

export function urgency(days: number): Urgency {
  if (days < 0) return "past";
  if (days <= 7) return "urgent";
  if (days <= 30) return "soon";
  return "later";
}

export function collectDeadlines(apps: Application[]): DeadlineEvent[] {
  const out: DeadlineEvent[] = [];
  for (const a of apps) {
    const school = getSchool(a.schoolId);
    const name = school?.shortName ?? a.schoolId;
    const push = (date: string | undefined, kind: DeadlineEvent["kind"]) => {
      if (date) out.push({ schoolId: a.schoolId, schoolName: name, date, kind, origin: "perso", days: daysUntil(date) });
    };
    push(a.opensAt, "ouverture");
    push(a.deadline, "limite");
    push(a.interviewAt, "entretien");
    // Dates issues des fiches (jamais inventées : seulement si une valeur existe).
    for (const session of school?.admissions ?? []) {
      for (const r of session.routes) {
        for (const [field, kind] of [
          [r.opensAt, "ouverture"],
          [r.deadline, "limite"],
        ] as const) {
          if (field.value && field.status !== "missing") {
            const already = out.some((e) => e.schoolId === a.schoolId && e.kind === kind && e.date === field.value);
            if (!already)
              out.push({
                schoolId: a.schoolId,
                schoolName: name,
                date: field.value,
                kind,
                origin: "officiel",
                status: field.status,
                academicYear: session.academicYear,
                days: daysUntil(field.value),
              });
          }
        }
      }
    }
  }
  return out.sort((x, y) => x.date.localeCompare(y.date));
}
