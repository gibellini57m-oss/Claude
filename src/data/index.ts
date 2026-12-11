import type { School } from "@/lib/types";
import { DEMO_SCHOOLS } from "./demo-schools";
import { FRENCH_SCHOOLS } from "./schools-fr";

// Point d'entrée unique du catalogue. Pour ajouter des écoles
// étrangères : créer `schools-intl.ts` et l'ajouter ici.
export const ALL_SCHOOLS: School[] = [...DEMO_SCHOOLS, ...FRENCH_SCHOOLS];

const byId = new Map(ALL_SCHOOLS.map((s) => [s.id, s]));

export function getSchool(id: string): School | undefined {
  return byId.get(id);
}
