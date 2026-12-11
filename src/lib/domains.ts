import type { ApplicationStatus, DomainTag, ScoreWeights, StudentProfile } from "./types";

export const DOMAIN_LABEL: Record<DomainTag, string> = {
  nucleaire: "Physique nucléaire",
  fusion: "Fusion nucléaire",
  plasmas: "Physique des plasmas",
  instrumentation: "Instrumentation scientifique",
  diagnostics: "Diagnostics expérimentaux",
  accelerateurs: "Accélérateurs de particules",
  physique_fondamentale: "Physique fondamentale",
  nanotechnologies: "Nanotechnologies",
  materiaux: "Matériaux avancés",
  quantique: "Physique quantique",
  electronique_capteurs: "Électronique & capteurs",
  metrologie: "Métrologie & mesures",
  energie: "Énergie",
  optique_photonique: "Optique & photonique",
  mecanique: "Mécanique",
  informatique: "Informatique",
  chimie: "Chimie",
};

export const ALL_DOMAINS = Object.keys(DOMAIN_LABEL) as DomainTag[];

export const DEFAULT_PROFILE: StudentProfile = {
  name: "",
  formation: "BUT Mesures Physiques — 3e année",
  school: "IUT de Metz",
  targetDegree: "Diplôme d'ingénieur",
  admission: "Admission parallèle après BUT3",
  mobility: "France et international",
  goal: "Recherche scientifique, technologies avancées, ingénierie physique",
  priority1: [
    "nucleaire",
    "fusion",
    "plasmas",
    "instrumentation",
    "diagnostics",
    "accelerateurs",
    "physique_fondamentale",
  ],
  priority2: [
    "nanotechnologies",
    "materiaux",
    "quantique",
    "electronique_capteurs",
    "metrologie",
    "energie",
  ],
};

export const DEFAULT_WEIGHTS: ScoreWeights = {
  objectives: 30,
  butCompat: 25,
  research: 20,
  specialties: 15,
  practical: 10,
};

export const WEIGHT_LABEL: Record<keyof ScoreWeights, string> = {
  objectives: "Adéquation avec mes objectifs scientifiques",
  butCompat: "Compatibilité avec le BUT Mesures Physiques",
  research: "Recherche et doctorat",
  specialties: "Pertinence des spécialités",
  practical: "Conditions pratiques et financières",
};

export const STATUS_ORDER: ApplicationStatus[] = [
  "favori",
  "prioritaire",
  "a_etudier",
  "a_contacter",
  "a_preparer",
  "envoyee",
  "entretien",
  "admis",
  "refuse",
];

export const APP_STATUS_LABEL: Record<ApplicationStatus, string> = {
  favori: "Favori",
  prioritaire: "Prioritaire",
  a_etudier: "À étudier",
  a_contacter: "À contacter",
  a_preparer: "Candidature à préparer",
  envoyee: "Candidature envoyée",
  entretien: "Entretien",
  admis: "Admis",
  refuse: "Refusé",
};

export const APP_STATUS_COLOR: Record<ApplicationStatus, string> = {
  favori: "bg-pink-500/15 text-pink-700 dark:text-pink-400 ring-pink-500/30",
  prioritaire: "bg-amber-500/15 text-amber-700 dark:text-amber-400 ring-amber-500/30",
  a_etudier: "bg-sky-500/15 text-sky-700 dark:text-sky-400 ring-sky-500/30",
  a_contacter: "bg-cyan-500/15 text-cyan-700 dark:text-cyan-400 ring-cyan-500/30",
  a_preparer: "bg-violet-500/15 text-violet-700 dark:text-violet-400 ring-violet-500/30",
  envoyee: "bg-indigo-500/15 text-indigo-700 dark:text-indigo-400 ring-indigo-500/30",
  entretien: "bg-orange-500/15 text-orange-700 dark:text-orange-400 ring-orange-500/30",
  admis: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 ring-emerald-500/30",
  refuse: "bg-zinc-500/15 text-zinc-700 dark:text-zinc-400 ring-zinc-500/30",
};

export const DEFAULT_CHECKLIST = [
  "CV",
  "Lettre de motivation",
  "Relevés de notes (BUT1, BUT2, BUT3)",
  "Attestation d'inscription en BUT3",
  "Pièce d'identité",
  "Lettre(s) de recommandation",
  "Frais de candidature réglés",
];

export const CURRENT_ACADEMIC_YEAR = "2027-2028";
