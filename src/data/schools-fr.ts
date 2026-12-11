import { missing, toConfirm } from "@/lib/sourced";
import type { DomainTag, ResearchLevel, School, Specialty } from "@/lib/types";

// ─────────────────────────────────────────────────────────────
// CATALOGUE INITIAL — ÉCOLES FRANÇAISES RÉELLES
//
// ⚠️ ÉTAT DES DONNÉES (11/12/2026) :
// Ces fiches ont été pré-remplies à partir de connaissances générales,
// SANS consultation des sites officiels (inaccessibles depuis
// l'environnement de développement). En conséquence :
//   • identité, domaines, spécialités  → statut « À confirmer »
//   • conditions d'admission BUT2/BUT3 → « Non renseigné »
//   • dates 2027-2028                   → « Calendrier 2027 non publié »
// AUCUNE fiche n'est marquée « Vérifié ». Passer une donnée en
// `verified(...)` uniquement après lecture de la page officielle,
// avec URL, date de consultation et année universitaire.
// ─────────────────────────────────────────────────────────────

interface RealInput {
  id: string;
  name: string;
  shortName: string;
  parentInstitution?: string;
  city: string;
  region: string;
  website: string;
  color: string;
  domains: DomainTag[];
  specialties?: { name: string; domains: DomainTag[] }[];
  researchLevel?: ResearchLevel;
  labs?: string[];
}

const TUITION_NOTE =
  "Établissement public : frais d'inscription nationaux fixés chaque année par arrêté — montant à vérifier.";

function real(i: RealInput): School {
  const src = i.website;
  const specialties: Specialty[] = (i.specialties ?? []).map((s) => ({
    name: s.name,
    domains: s.domains,
    openToParallelAdmission: missing("Accessibilité en admission parallèle non vérifiée"),
    apprenticeship: missing(),
    status: "to_confirm",
    sourceUrl: src,
  }));
  return {
    id: i.id,
    isDemo: false,
    name: i.name,
    shortName: i.shortName,
    parentInstitution: i.parentInstitution,
    country: "France",
    region: i.region,
    city: i.city,
    address: missing(),
    website: toConfirm(src, src),
    sector: toConfirm("public", src),
    ctiAccredited: toConfirm(true, "https://www.cti-commission.fr", {
      note: "Accréditation à confirmer dans l'annuaire CTI.",
    }),
    color: i.color,
    domains: toConfirm(i.domains, src, { note: "Domaines indicatifs, à confirmer sur le site officiel." }),
    specialties,
    program: {
      overview: missing(),
      mainSubjects: missing(),
      projects: missing(),
      labWork: missing(),
    },
    tuition: missing(TUITION_NOTE),
    apprenticeshipAvailable: missing(),
    internationalProgram: missing(),
    research: {
      level: i.researchLevel
        ? toConfirm(i.researchLevel, src, { note: "Estimation indicative, à confirmer." })
        : missing(),
      labs: i.labs?.length ? toConfirm(i.labs, src) : missing(),
      doctorate: missing(),
      international: missing(),
    },
    admissions: [
      {
        academicYear: "2027-2028",
        published: false,
        routes: [],
      },
    ],
    careers: {
      jobs: missing(),
      sectors: missing(),
      partnerLabs: missing(),
      partnerCompanies: missing(),
      researchOrgs: missing(),
    },
    life: {
      housing: missing(),
      costOfLiving: missing(),
      transport: missing(),
      studentLife: missing(),
      associations: missing(),
    },
    lastReviewed: "2026-12-11",
  };
}

export const FRENCH_SCHOOLS: School[] = [
  real({
    id: "grenoble-inp-phelma",
    name: "Grenoble INP – Phelma",
    shortName: "Phelma",
    parentInstitution: "Grenoble INP – UGA",
    city: "Grenoble",
    region: "Auvergne-Rhône-Alpes",
    website: "https://phelma.grenoble-inp.fr",
    color: "#2563eb",
    domains: ["physique_fondamentale", "electronique_capteurs", "materiaux", "nanotechnologies", "nucleaire", "energie"],
    researchLevel: "fort",
  }),
  real({
    id: "grenoble-inp-ense3",
    name: "Grenoble INP – Ense3",
    shortName: "Ense3",
    parentInstitution: "Grenoble INP – UGA",
    city: "Grenoble",
    region: "Auvergne-Rhône-Alpes",
    website: "https://ense3.grenoble-inp.fr",
    color: "#0891b2",
    domains: ["energie", "nucleaire", "mecanique"],
    researchLevel: "moyen",
  }),
  real({
    id: "ensicaen",
    name: "ENSICAEN – École nationale supérieure d'ingénieurs de Caen",
    shortName: "ENSICAEN",
    city: "Caen",
    region: "Normandie",
    website: "https://www.ensicaen.fr",
    color: "#dc2626",
    domains: ["nucleaire", "instrumentation", "electronique_capteurs", "materiaux", "physique_fondamentale"],
    specialties: [
      { name: "Électronique et physique appliquée", domains: ["electronique_capteurs", "instrumentation", "nucleaire"] },
      { name: "Matériaux et chimie", domains: ["materiaux", "chimie"] },
    ],
    researchLevel: "moyen",
    labs: ["LPC Caen (Laboratoire de physique corpusculaire)"],
  }),
  real({
    id: "ensta-paris",
    name: "ENSTA Paris",
    shortName: "ENSTA",
    parentInstitution: "Institut Polytechnique de Paris",
    city: "Palaiseau",
    region: "Île-de-France",
    website: "https://www.ensta-paris.fr",
    color: "#1e40af",
    domains: ["energie", "nucleaire", "mecanique", "optique_photonique"],
    researchLevel: "fort",
  }),
  real({
    id: "iogs",
    name: "Institut d'Optique Graduate School (SupOptique)",
    shortName: "IOGS",
    parentInstitution: "Université Paris-Saclay",
    city: "Palaiseau",
    region: "Île-de-France",
    website: "https://www.institutoptique.fr",
    color: "#9333ea",
    domains: ["optique_photonique", "quantique", "instrumentation", "physique_fondamentale"],
    researchLevel: "fort",
  }),
  real({
    id: "espci",
    name: "ESPCI Paris – PSL",
    shortName: "ESPCI",
    parentInstitution: "Université PSL",
    city: "Paris",
    region: "Île-de-France",
    website: "https://www.espci.psl.eu",
    color: "#be123c",
    domains: ["physique_fondamentale", "chimie", "materiaux", "instrumentation"],
    specialties: [{ name: "Ingénieur physicien-chimiste", domains: ["physique_fondamentale", "chimie"] }],
    researchLevel: "fort",
  }),
  real({
    id: "polytech-paris-saclay",
    name: "Polytech Paris-Saclay",
    shortName: "Polytech Saclay",
    parentInstitution: "Université Paris-Saclay",
    city: "Orsay",
    region: "Île-de-France",
    website: "https://www.polytech.universite-paris-saclay.fr",
    color: "#0f766e",
    domains: ["materiaux", "electronique_capteurs", "optique_photonique", "instrumentation"],
    researchLevel: "moyen",
  }),
  real({
    id: "telecom-physique-strasbourg",
    name: "Télécom Physique Strasbourg",
    shortName: "TPS",
    parentInstitution: "Université de Strasbourg",
    city: "Illkirch-Graffenstaden",
    region: "Grand Est",
    website: "https://www.telecom-physique.fr",
    color: "#7c2d12",
    domains: ["physique_fondamentale", "optique_photonique", "electronique_capteurs", "instrumentation", "informatique"],
    researchLevel: "moyen",
  }),
  real({
    id: "ensem",
    name: "ENSEM – École nationale supérieure d'électricité et de mécanique",
    shortName: "ENSEM",
    parentInstitution: "Université de Lorraine",
    city: "Nancy",
    region: "Grand Est",
    website: "https://ensem.univ-lorraine.fr",
    color: "#ca8a04",
    domains: ["energie", "electronique_capteurs", "mecanique"],
  }),
  real({
    id: "eeigm",
    name: "EEIGM – École européenne d'ingénieurs en génie des matériaux",
    shortName: "EEIGM",
    parentInstitution: "Université de Lorraine",
    city: "Nancy",
    region: "Grand Est",
    website: "https://eeigm.univ-lorraine.fr",
    color: "#4d7c0f",
    domains: ["materiaux", "chimie"],
    specialties: [{ name: "Science et génie des matériaux", domains: ["materiaux"] }],
  }),
  real({
    id: "utt",
    name: "Université de technologie de Troyes (UTT)",
    shortName: "UTT",
    city: "Troyes",
    region: "Grand Est",
    website: "https://www.utt.fr",
    color: "#0369a1",
    domains: ["materiaux", "nanotechnologies", "mecanique", "informatique"],
  }),
  real({
    id: "insa-toulouse",
    name: "INSA Toulouse",
    shortName: "INSA Toulouse",
    parentInstitution: "Groupe INSA",
    city: "Toulouse",
    region: "Occitanie",
    website: "https://www.insa-toulouse.fr",
    color: "#b91c1c",
    domains: ["physique_fondamentale", "nanotechnologies", "materiaux", "electronique_capteurs"],
    specialties: [{ name: "Génie physique", domains: ["physique_fondamentale", "nanotechnologies", "materiaux"] }],
  }),
  real({
    id: "enseirb-matmeca",
    name: "Bordeaux INP – ENSEIRB-MATMECA",
    shortName: "ENSEIRB-MATMECA",
    parentInstitution: "Bordeaux INP",
    city: "Talence",
    region: "Nouvelle-Aquitaine",
    website: "https://enseirb-matmeca.bordeaux-inp.fr",
    color: "#1d4ed8",
    domains: ["electronique_capteurs", "informatique", "mecanique"],
  }),
  real({
    id: "ensil-ensci",
    name: "ENSIL-ENSCI",
    shortName: "ENSIL-ENSCI",
    parentInstitution: "Université de Limoges",
    city: "Limoges",
    region: "Nouvelle-Aquitaine",
    website: "https://www.ensil-ensci.unilim.fr",
    color: "#a21caf",
    domains: ["materiaux", "electronique_capteurs", "energie"],
  }),
  real({
    id: "ensmm",
    name: "SUPMICROTECH-ENSMM",
    shortName: "ENSMM",
    city: "Besançon",
    region: "Bourgogne-Franche-Comté",
    website: "https://www.supmicrotech.fr",
    color: "#047857",
    domains: ["mecanique", "metrologie", "instrumentation", "nanotechnologies"],
  }),
];
