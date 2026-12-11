import { demo } from "@/lib/sourced";
import type { AdmissionRoute, School } from "@/lib/types";

// ─────────────────────────────────────────────────────────────
// ÉCOLES DE DÉMONSTRATION — ENTIÈREMENT FICTIVES
// Elles servent uniquement à tester l'application. Aucune de ces
// écoles n'existe. Elles peuvent être masquées dans Profil > Paramètres.
// ─────────────────────────────────────────────────────────────

function demoRoute(id: string, from: "BUT2" | "BUT3", entry: 1 | 2, opens: string, deadline: string): AdmissionRoute {
  return {
    id,
    label: `Admission sur titre après ${from} (démo)`,
    fromLevel: from,
    entryYear: demo(entry),
    mode: demo("dossier_entretien"),
    apprenticeship: demo(false),
    butMPEligible: demo(true),
    prerequisites: demo("Dossier académique, lettre de motivation, entretien de 20 min."),
    opensAt: demo(opens),
    deadline: demo(deadline),
    fee: demo("Gratuit"),
    applyUrl: demo("https://example.org/candidater"),
  };
}

const base = (o: Partial<School> & Pick<School, "id" | "name" | "shortName" | "city" | "region" | "color">): School => ({
  isDemo: true,
  country: "France",
  address: demo(`1 rue de la Démonstration, ${o.city}`),
  website: demo("https://example.org"),
  sector: demo("public"),
  ctiAccredited: demo(true),
  domains: demo([]),
  specialties: [],
  program: {
    overview: demo("Programme fictif utilisé pour tester l'affichage."),
    mainSubjects: demo(["Physique", "Mathématiques appliquées", "Instrumentation"]),
    projects: demo("Projet de recherche en laboratoire en 2e année (fictif)."),
    labWork: demo("40 % de travaux pratiques (fictif)."),
  },
  tuition: demo({ amountEUR: 620, label: "≈ 620 €/an (fictif)" }),
  apprenticeshipAvailable: demo(false),
  internationalProgram: demo(true),
  research: {
    level: demo("fort"),
    labs: demo(["Laboratoire fictif de physique"]),
    doctorate: demo("Environ 20 % des diplômés poursuivent en thèse (fictif)."),
    international: demo("Semestre à l'étranger obligatoire (fictif)."),
  },
  admissions: [],
  careers: {
    jobs: demo(["Ingénieur R&D", "Ingénieur instrumentation"]),
    sectors: demo(["Recherche", "Énergie"]),
    partnerLabs: demo(["Laboratoire fictif"]),
    partnerCompanies: demo(["Entreprise fictive"]),
    researchOrgs: demo(["Organisme fictif"]),
  },
  life: {
    housing: demo("Résidence étudiante sur le campus (fictif)."),
    costOfLiving: demo("Modéré (fictif)."),
    transport: demo("Tram à 5 min (fictif)."),
    studentLife: demo("BDE actif (fictif)."),
    associations: demo("Club astronomie, club robotique (fictif)."),
  },
  lastReviewed: "2026-12-11",
  ...o,
});

export const DEMO_SCHOOLS: School[] = [
  base({
    id: "demo-plasma",
    name: "[DÉMO] École Fictive des Plasmas et de la Fusion",
    shortName: "DÉMO Plasmas",
    city: "Villefictive",
    region: "Grand Est",
    color: "#7c3aed",
    domains: demo(["plasmas", "fusion", "nucleaire", "diagnostics", "instrumentation"]),
    specialties: [
      {
        name: "Physique des plasmas et fusion (démo)",
        domains: ["plasmas", "fusion", "diagnostics"],
        tracks: ["Diagnostics plasma", "Ingénierie des tokamaks"],
        openToParallelAdmission: demo(true),
        apprenticeship: demo(false),
        status: "demo",
      },
    ],
    admissions: [
      {
        academicYear: "2027-2028",
        published: true,
        routes: [demoRoute("demo-plasma-but3", "BUT3", 1, "2027-01-15", "2027-03-31")],
      },
    ],
  }),
  base({
    id: "demo-nano",
    name: "[DÉMO] Institut Imaginaire des Nanosciences",
    shortName: "DÉMO Nano",
    city: "Imagiville",
    region: "Auvergne-Rhône-Alpes",
    color: "#0ea5e9",
    domains: demo(["nanotechnologies", "materiaux", "quantique", "electronique_capteurs"]),
    tuition: demo({ amountEUR: 2500, label: "≈ 2 500 €/an (fictif)" }),
    research: {
      level: demo("moyen"),
      labs: demo(["Salle blanche fictive"]),
      doctorate: demo("Doctorat possible (fictif)."),
      international: demo("Doubles diplômes (fictif)."),
    },
    specialties: [
      {
        name: "Nanotechnologies (démo)",
        domains: ["nanotechnologies", "materiaux"],
        openToParallelAdmission: demo(true),
        apprenticeship: demo(true),
        status: "demo",
      },
    ],
    apprenticeshipAvailable: demo(true),
    admissions: [
      {
        academicYear: "2027-2028",
        published: true,
        routes: [demoRoute("demo-nano-but2", "BUT2", 1, "2027-02-01", "2027-04-15")],
      },
    ],
  }),
  base({
    id: "demo-metro",
    name: "[DÉMO] École de Démonstration en Métrologie",
    shortName: "DÉMO Métrologie",
    city: "Testbourg",
    region: "Bretagne",
    color: "#10b981",
    sector: demo("private"),
    tuition: demo({ amountEUR: 9000, label: "≈ 9 000 €/an (fictif)" }),
    domains: demo(["metrologie", "instrumentation", "electronique_capteurs"]),
    research: {
      level: demo("faible"),
      labs: demo([]),
      doctorate: demo("Peu de poursuites en thèse (fictif)."),
      international: demo("Échanges ponctuels (fictif)."),
    },
    specialties: [
      {
        name: "Mesure et capteurs (démo)",
        domains: ["metrologie", "electronique_capteurs"],
        openToParallelAdmission: demo(true),
        apprenticeship: demo(true),
        status: "demo",
      },
    ],
    admissions: [
      {
        academicYear: "2027-2028",
        published: true,
        routes: [demoRoute("demo-metro-but3", "BUT3", 2, "2026-12-01", "2026-12-20")],
      },
    ],
  }),
  base({
    id: "demo-intl",
    name: "[DEMO] Fictional Institute of Particle Physics",
    shortName: "DEMO Particles",
    country: "Suisse",
    city: "Fictiveville",
    region: "International",
    color: "#f59e0b",
    domains: demo(["accelerateurs", "physique_fondamentale", "instrumentation", "quantique"]),
    tuition: demo({ amountEUR: 1500, label: "≈ 1 500 CHF/an (fictif)" }),
    ctiAccredited: demo(false),
    specialties: [
      {
        name: "Accelerator physics (demo)",
        domains: ["accelerateurs", "physique_fondamentale"],
        openToParallelAdmission: demo(false),
        apprenticeship: demo(false),
        status: "demo",
      },
    ],
    admissions: [{ academicYear: "2027-2028", published: false, routes: [] }],
  }),
];
