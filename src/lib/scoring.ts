import { DOMAIN_LABEL, CURRENT_ACADEMIC_YEAR } from "./domains";
import { hasValue } from "./sourced";
import type { School, ScoreWeights, StudentProfile } from "./types";

// ─────────────────────────────────────────────────────────────
// Score de COMPATIBILITÉ (0-100) entre une école et le profil.
// ⚠️ Ce n'est PAS une probabilité d'admission.
// Une donnée « Non renseigné » donne un score partiel neutre et
// une raison explicite, jamais une valeur inventée.
// ─────────────────────────────────────────────────────────────

export interface ScoreReason {
  kind: "plus" | "minus" | "unknown";
  text: string;
}

export interface ScoreComponent {
  key: keyof ScoreWeights;
  value: number; // 0..1
  reasons: ScoreReason[];
}

export interface CompatibilityScore {
  total: number; // 0..100
  components: ScoreComponent[];
  confidence: "faible" | "moyenne" | "bonne";
}

const clamp = (n: number) => Math.max(0, Math.min(1, n));

export function computeScore(school: School, profile: StudentProfile, weights: ScoreWeights): CompatibilityScore {
  const p1 = new Set(profile.priority1);
  const p2 = new Set(profile.priority2);
  const domains = school.domains.value ?? [];
  let unknowns = 0;

  // 1. Objectifs scientifiques
  const objReasons: ScoreReason[] = [];
  let objRaw = 0;
  for (const d of domains) {
    if (p1.has(d)) {
      objRaw += 1;
      objReasons.push({ kind: "plus", text: `${DOMAIN_LABEL[d]} (priorité 1)` });
    } else if (p2.has(d)) {
      objRaw += 0.6;
      objReasons.push({ kind: "plus", text: `${DOMAIN_LABEL[d]} (priorité 2)` });
    }
  }
  if (!domains.length) {
    unknowns++;
    objReasons.push({ kind: "unknown", text: "Domaines non renseignés" });
  } else if (!objReasons.length) {
    objReasons.push({ kind: "minus", text: "Aucun domaine prioritaire identifié" });
  }
  if (school.domains.status === "to_confirm") objReasons.push({ kind: "unknown", text: "Domaines à confirmer" });
  const objectives = clamp(objRaw / 3);

  // 2. Compatibilité BUT Mesures Physiques
  const butReasons: ScoreReason[] = [];
  const session = school.admissions.find((a) => a.academicYear === CURRENT_ACADEMIC_YEAR) ?? school.admissions.at(-1);
  const routes = session?.routes ?? [];
  const eligible = routes.filter((r) => r.butMPEligible.value === true);
  let butCompat: number;
  if (eligible.length) {
    const solid = eligible.some((r) => r.butMPEligible.status === "verified" || r.butMPEligible.status === "demo");
    butCompat = solid ? 1 : 0.65;
    for (const r of eligible) butReasons.push({ kind: "plus", text: `Voie après ${r.fromLevel} : ${r.label}` });
    if (!solid) butReasons.push({ kind: "unknown", text: "Éligibilité BUT MP à confirmer" });
  } else if (routes.some((r) => r.butMPEligible.value === false)) {
    butCompat = 0.05;
    butReasons.push({ kind: "minus", text: "Admission après BUT MP non prévue selon les données" });
  } else {
    butCompat = 0.35;
    unknowns++;
    butReasons.push({ kind: "unknown", text: "Admission après BUT Mesures Physiques non vérifiée" });
  }
  const mpDomains = domains.filter((d) => d === "instrumentation" || d === "metrologie" || d === "electronique_capteurs");
  if (mpDomains.length) {
    butCompat = clamp(butCompat + 0.1);
    butReasons.push({ kind: "plus", text: "Domaines proches du BUT MP (mesure, instrumentation, électronique)" });
  }

  // 3. Recherche & doctorat
  const resReasons: ScoreReason[] = [];
  let research = 0.35;
  if (hasValue(school.research.level)) {
    research = { fort: 1, moyen: 0.6, faible: 0.25 }[school.research.level.value];
    resReasons.push({
      kind: research >= 0.6 ? "plus" : "minus",
      text: `Orientation recherche : ${school.research.level.value}${school.research.level.status === "to_confirm" ? " (à confirmer)" : ""}`,
    });
  } else {
    unknowns++;
    resReasons.push({ kind: "unknown", text: "Orientation recherche non renseignée" });
  }
  if (hasValue(school.research.labs) && school.research.labs.value.length)
    resReasons.push({ kind: "plus", text: `Laboratoires : ${school.research.labs.value.join(", ")}` });

  // 4. Spécialités
  const specReasons: ScoreReason[] = [];
  let specialties: number;
  if (!school.specialties.length) {
    specialties = 0.3;
    unknowns++;
    specReasons.push({ kind: "unknown", text: "Liste des spécialités à vérifier" });
  } else {
    let s = 0;
    for (const sp of school.specialties) {
      const hitP1 = sp.domains.some((d) => p1.has(d));
      const hitP2 = sp.domains.some((d) => p2.has(d));
      if (hitP1) s += 0.55;
      else if (hitP2) s += 0.35;
      if (hitP1 || hitP2) specReasons.push({ kind: "plus", text: sp.name });
      if (sp.openToParallelAdmission.value === false)
        specReasons.push({ kind: "minus", text: `${sp.name} : non ouverte en admission parallèle` });
    }
    specialties = clamp(s);
    if (!specReasons.length) specReasons.push({ kind: "minus", text: "Spécialités éloignées de vos priorités" });
  }

  // 5. Pratique & financier
  const pracReasons: ScoreReason[] = [];
  let practical = 0;
  if (hasValue(school.sector)) {
    practical += school.sector.value === "public" ? 0.4 : 0.1;
    pracReasons.push({ kind: school.sector.value === "public" ? "plus" : "minus", text: school.sector.value === "public" ? "Établissement public" : "Établissement privé" });
  }
  if (hasValue(school.tuition)) {
    const a = school.tuition.value.amountEUR;
    practical += a < 1000 ? 0.6 : a < 3000 ? 0.45 : a < 8000 ? 0.25 : 0.05;
    pracReasons.push({ kind: a < 3000 ? "plus" : "minus", text: `Coût : ${school.tuition.value.label}` });
  } else {
    practical += 0.3;
    pracReasons.push({ kind: "unknown", text: "Coût annuel à vérifier" });
  }
  practical = clamp(practical);

  const components: ScoreComponent[] = [
    { key: "objectives", value: objectives, reasons: objReasons },
    { key: "butCompat", value: butCompat, reasons: butReasons },
    { key: "research", value: research, reasons: resReasons },
    { key: "specialties", value: specialties, reasons: specReasons },
    { key: "practical", value: practical, reasons: pracReasons },
  ];
  const wSum = Object.values(weights).reduce((a, b) => a + b, 0) || 1;
  const total = Math.round((components.reduce((acc, c) => acc + c.value * weights[c.key], 0) / wSum) * 100);
  return {
    total,
    components,
    confidence: unknowns >= 3 ? "faible" : unknowns >= 1 ? "moyenne" : "bonne",
  };
}
