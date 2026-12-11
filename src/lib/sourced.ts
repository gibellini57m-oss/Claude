import type { Sourced, VerificationStatus } from "./types";

/** Donnée absente : s'affiche « À vérifier ». */
export function missing<T>(note?: string): Sourced<T> {
  return { value: null, status: "missing", note };
}

/** Donnée trouvée mais à confirmer sur la source officielle. */
export function toConfirm<T>(value: T, sourceUrl?: string, opts: Partial<Sourced<T>> = {}): Sourced<T> {
  return { value, status: "to_confirm", sourceUrl, ...opts };
}

/** Donnée vérifiée — exige une URL, une date et (si pertinent) une année. */
export function verified<T>(
  value: T,
  sourceUrl: string,
  checkedAt: string,
  academicYear?: string,
  note?: string,
): Sourced<T> {
  return { value, status: "verified", sourceUrl, checkedAt, academicYear, note };
}

/** Donnée fictive d'une école de démonstration. */
export function demo<T>(value: T): Sourced<T> {
  return { value, status: "demo", note: "Donnée fictive (école de démonstration)" };
}

export const STATUS_LABEL: Record<VerificationStatus, string> = {
  verified: "Vérifié",
  to_confirm: "À confirmer",
  missing: "Non renseigné",
  demo: "Fictif (démo)",
};

export function hasValue<T>(s: Sourced<T> | undefined): s is Sourced<T> & { value: T } {
  return !!s && s.value !== null && s.value !== undefined && s.status !== "missing";
}

/** Statut global d'une fiche : le plus faible des statuts clés. */
export function worstStatus(list: VerificationStatus[]): VerificationStatus {
  if (list.includes("demo")) return "demo";
  if (list.includes("missing")) return "missing";
  if (list.includes("to_confirm")) return "to_confirm";
  return "verified";
}
