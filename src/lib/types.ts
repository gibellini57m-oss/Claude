// ─────────────────────────────────────────────────────────────
// Modèle de données — Engineering Match
// Toute donnée importante est encapsulée dans un `Sourced<T>` qui
// conserve sa provenance (URL, date, année universitaire, statut).
// ─────────────────────────────────────────────────────────────

/** Statut de vérification d'une donnée. */
export type VerificationStatus =
  | "verified" // confirmée par une source officielle récente
  | "to_confirm" // trouvée mais actualité/exactitude incertaine
  | "missing" // aucune information fiable
  | "demo"; // donnée fictive (écoles de démonstration)

export interface Sourced<T> {
  value: T | null;
  status: VerificationStatus;
  sourceUrl?: string;
  /** Date de consultation de la source (ISO yyyy-mm-dd). */
  checkedAt?: string;
  /** Année universitaire concernée, ex. "2026-2027". */
  academicYear?: string;
  note?: string;
}

export type DomainTag =
  | "nucleaire"
  | "fusion"
  | "plasmas"
  | "instrumentation"
  | "diagnostics"
  | "accelerateurs"
  | "physique_fondamentale"
  | "nanotechnologies"
  | "materiaux"
  | "quantique"
  | "electronique_capteurs"
  | "metrologie"
  | "energie"
  | "optique_photonique"
  | "mecanique"
  | "informatique"
  | "chimie";

export type Sector = "public" | "private";

export interface Specialty {
  name: string;
  domains: DomainTag[];
  tracks?: string[];
  /** Cette spécialité est-elle réellement accessible en admission parallèle ? */
  openToParallelAdmission: Sourced<boolean>;
  apprenticeship: Sourced<boolean>;
  status: VerificationStatus;
  sourceUrl?: string;
}

export type EntryLevel = "BUT2" | "BUT3";
export type SelectionMode = "dossier" | "dossier_entretien" | "concours" | "inconnu";

/** Une voie d'admission pour une année universitaire donnée. */
export interface AdmissionRoute {
  id: string;
  label: string;
  /** Niveau du candidat requis : après BUT2 ou après BUT3. */
  fromLevel: EntryLevel;
  /** Année du cycle ingénieur intégrée (1 = 1re année cycle ingé, 2 = 2e année). */
  entryYear: Sourced<1 | 2>;
  mode: Sourced<SelectionMode>;
  apprenticeship: Sourced<boolean>;
  /** Le BUT Mesures Physiques est-il explicitement admis ? */
  butMPEligible: Sourced<boolean>;
  prerequisites: Sourced<string>;
  opensAt: Sourced<string>; // ISO date
  deadline: Sourced<string>; // ISO date
  fee: Sourced<string>;
  applyUrl: Sourced<string>;
}

/** Les sessions d'admission sont séparées des fiches : on ajoute une
 *  session par année sans toucher au reste de la fiche. */
export interface AdmissionSession {
  academicYear: string; // "2027-2028"
  published: boolean; // le calendrier officiel a-t-il été publié ?
  routes: AdmissionRoute[];
  sourceUrl?: string;
  checkedAt?: string;
}

export type ResearchLevel = "fort" | "moyen" | "faible";

export interface School {
  id: string;
  isDemo: boolean;
  name: string;
  shortName: string;
  parentInstitution?: string;
  country: string;
  region: string;
  city: string;
  address: Sourced<string>;
  website: Sourced<string>;
  sector: Sourced<Sector>;
  ctiAccredited: Sourced<boolean>;
  /** Couleur du monogramme (pas de logo officiel copié). */
  color: string;

  domains: Sourced<DomainTag[]>;
  specialties: Specialty[];
  program: {
    overview: Sourced<string>;
    mainSubjects: Sourced<string[]>;
    projects: Sourced<string>;
    labWork: Sourced<string>;
  };
  tuition: Sourced<{ amountEUR: number; label: string }>;
  apprenticeshipAvailable: Sourced<boolean>;
  internationalProgram: Sourced<boolean>;
  research: {
    level: Sourced<ResearchLevel>;
    labs: Sourced<string[]>;
    doctorate: Sourced<string>;
    international: Sourced<string>;
  };
  admissions: AdmissionSession[];
  careers: {
    jobs: Sourced<string[]>;
    sectors: Sourced<string[]>;
    partnerLabs: Sourced<string[]>;
    partnerCompanies: Sourced<string[]>;
    researchOrgs: Sourced<string[]>;
  };
  life: {
    housing: Sourced<string>;
    costOfLiving: Sourced<string>;
    transport: Sourced<string>;
    studentLife: Sourced<string>;
    associations: Sourced<string>;
  };
  /** Dernière mise à jour globale de la fiche. */
  lastReviewed: string;
}

// ───────── Données utilisateur ─────────

export type Decision = "like" | "dislike";

export interface DecisionRecord {
  decision: Decision;
  at: string;
}

export type ApplicationStatus =
  | "favori"
  | "prioritaire"
  | "a_etudier"
  | "a_contacter"
  | "a_preparer"
  | "envoyee"
  | "entretien"
  | "admis"
  | "refuse";

export interface ChecklistItem {
  id: string;
  label: string;
  done: boolean;
}

export interface Application {
  schoolId: string;
  status: ApplicationStatus;
  opensAt?: string;
  deadline?: string;
  sentAt?: string;
  interviewAt?: string;
  result?: string;
  documents?: string;
  notes?: string;
  checklist: ChecklistItem[];
  history: { status: ApplicationStatus; at: string }[];
  createdAt: string;
  updatedAt: string;
}

export interface ScoreWeights {
  objectives: number;
  butCompat: number;
  research: number;
  specialties: number;
  practical: number;
}

export interface StudentProfile {
  name: string;
  formation: string;
  school: string;
  targetDegree: string;
  admission: string;
  mobility: string;
  goal: string;
  priority1: DomainTag[];
  priority2: DomainTag[];
}
