// Données de la recherche de stage : mêmes documents et mêmes règles que l'artifact
// « Ma recherche de stage » (collection "entreprises", document "profil/moi").
import { useEffect, useState } from "react";

export const STAGE_STATUSES = ["À étudier", "À postuler", "LM prête", "Envoyée", "Relance", "Entretien", "Accepté", "Refus"] as const;
export type StageStatus = (typeof STAGE_STATUSES)[number];
export const STAGE_SENT: StageStatus[] = ["Envoyée", "Relance", "Entretien", "Accepté", "Refus"];

export interface StageItem {
  id: string;
  nom: string;
  ville?: string;
  type?: string;
  domaine?: string;
  contact?: string;
  url?: string;
  dateEnvoi?: string;
  notes?: string;
  statut: StageStatus;
  prio?: number;
  lm?: string;
  check?: Record<string, boolean>;
  hist?: { d: string; s: string }[];
  maj?: string;
}

export interface StageProfil {
  nom?: string;
  objectif?: number;
  [k: string]: unknown;
}

export type StageState =
  | { status: "loading" }
  | { status: "unavailable" }
  | { status: "error" }
  | { status: "ready"; items: StageItem[]; profil: StageProfil };

/** Jours écoulés depuis une date AAAA-MM-JJ (date locale). */
export function daysSince(s?: string) {
  if (!s) return 0;
  const [y, m, d] = s.split("-").map(Number);
  return Math.floor((Date.now() - new Date(y, m - 1, d).getTime()) / 864e5);
}
export const needRelance = (c: StageItem) => (c.statut === "Envoyée" && daysSince(c.dateEnvoi) >= 14) || c.statut === "Relance";
export const shortName = (n?: string) => String(n || "").split(/ [—–-] /)[0];

export interface StageAction {
  kind: string;
  item: StageItem;
  detail: string;
  hot?: boolean;
}

/** Même ordre de priorité que « À faire maintenant » dans l'application de stage. */
export function stageActions(items: StageItem[]): StageAction[] {
  const out: StageAction[] = [];
  items.filter(needRelance).forEach((c) => out.push({ hot: true, kind: "Relancer", item: c, detail: c.dateEnvoi ? `Envoyée il y a ${daysSince(c.dateEnvoi)} jours` : "Relance prévue" }));
  items.filter((c) => c.statut === "LM prête").forEach((c) => out.push({ kind: "Envoyer", item: c, detail: "La lettre est prête" }));
  items
    .filter((c) => c.statut === "À postuler" && !c.lm)
    .sort((a, b) => (b.prio || 0) - (a.prio || 0))
    .forEach((c) => out.push({ kind: "Écrire la lettre", item: c, detail: "À postuler" }));
  items.filter((c) => c.statut === "Envoyée" && !c.dateEnvoi).forEach((c) => out.push({ kind: "Date d'envoi manquante", item: c, detail: "Ajoutez-la pour suivre la relance" }));
  return out;
}

interface Snap {
  exists?: boolean;
  id: string;
  data(): Record<string, unknown>;
}
interface Db {
  collection(p: string): { onSnapshot(ok: (s: { docs: Snap[] }) => void, ko: () => void): () => void };
  doc(p: string): { get(): Promise<Snap> };
}

/** Lit les données de stage depuis la base de l'artifact (lecture seule ici). */
export function useStage(): StageState {
  const [state, setState] = useState<StageState>(() =>
    typeof window !== "undefined" && (window as unknown as { claude?: unknown }).claude ? { status: "loading" } : { status: "unavailable" },
  );
  useEffect(() => {
    let off: (() => void) | undefined;
    let alive = true;
    const claude = (window as unknown as { claude?: { use(n: string): Promise<unknown> } }).claude;
    if (!claude) return;
    const timer = setTimeout(() => alive && setState((s) => (s.status === "loading" ? { status: "error" } : s)), 10000);
    claude
      .use("db")
      .then(async (d) => {
        const db = d as Db | null;
        if (!alive) return;
        if (!db) {
          clearTimeout(timer);
          setState({ status: "unavailable" });
          return;
        }
        let profil: StageProfil = {};
        try {
          const p = await db.doc("profil/moi").get();
          if (p.exists) profil = { ...p.data() };
        } catch {}
        off = db.collection("entreprises").onSnapshot(
          (s) => {
            clearTimeout(timer);
            if (!alive) return;
            const items = s.docs.map((x) => ({ id: x.id, ...(x.data() as Omit<StageItem, "id">) }));
            setState({ status: "ready", items, profil });
          },
          () => {
            clearTimeout(timer);
            if (alive) setState({ status: "error" });
          },
        );
      })
      .catch(() => alive && setState({ status: "unavailable" }));
    return () => {
      alive = false;
      clearTimeout(timer);
      off?.();
    };
  }, []);
  return state;
}
