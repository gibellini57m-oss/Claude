// Données de la recherche de stage : mêmes documents, mêmes champs et mêmes règles que
// l'artifact « Ma recherche de stage » (collection "entreprises", document "profil/moi").
// Un seul abonnement partagé par l'accueil et l'espace Stage.
import { useSyncExternalStore } from "react";
import { notify } from "@/lib/notify";

export const STAGE_STATUSES = ["À étudier", "À postuler", "LM prête", "Envoyée", "Relance", "Entretien", "Accepté", "Refus"] as const;
export type StageStatus = (typeof STAGE_STATUSES)[number];
export const STAGE_SENT: StageStatus[] = ["Envoyée", "Relance", "Entretien", "Accepté", "Refus"];
export const STAGE_CHECK: [string, string][] = [
  ["cv", "CV adapté"],
  ["lm", "Lettre rédigée"],
  ["env", "Candidature envoyée"],
  ["rel", "Relance faite"],
  ["merci", "Remerciement après entretien"],
];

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
  email?: string;
  tel?: string;
  ville?: string;
  formation?: string;
  stage?: string;
  exp?: string;
  comp?: string;
  qual?: string;
  objectif?: number;
}

export type StageState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; items: StageItem[]; profil: StageProfil; offline: boolean };

/** Date locale du jour, AAAA-MM-JJ. */
export function todayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
/** Jours écoulés depuis une date AAAA-MM-JJ (date locale). */
export function daysSince(s?: string) {
  if (!s) return 0;
  const [y, m, d] = s.split("-").map(Number);
  return Math.floor((Date.now() - new Date(y, m - 1, d).getTime()) / 864e5);
}
export const frDate = (s?: string) => (s ? s.split("-").reverse().join("/") : "");
export const needRelance = (c: StageItem) => (c.statut === "Envoyée" && daysSince(c.dateEnvoi) >= 14) || c.statut === "Relance";
export const shortName = (n?: string) => String(n || "").split(/ [—–-] /)[0];
export const safeUrl = (u?: string) => (/^https:\/\//.test(u || "") ? u! : "");
export const newStageId = () => "c" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

export interface StageAction {
  kind: string;
  item: StageItem;
  detail: string;
  hot?: boolean;
  letter?: boolean;
}

/** Même ordre de priorité que « À faire maintenant » dans l'application de stage. */
export function stageActions(items: StageItem[]): StageAction[] {
  const out: StageAction[] = [];
  items.filter(needRelance).forEach((c) => out.push({ hot: true, kind: "Relancer", item: c, detail: c.dateEnvoi ? `Envoyée il y a ${daysSince(c.dateEnvoi)} jours` : "Relance prévue" }));
  items.filter((c) => c.statut === "LM prête").forEach((c) => out.push({ kind: "Envoyer", item: c, detail: "La lettre est prête" }));
  items
    .filter((c) => c.statut === "À postuler" && !c.lm)
    .sort((a, b) => (b.prio || 0) - (a.prio || 0))
    .forEach((c) => out.push({ kind: "Écrire la lettre", item: c, detail: c.prio ? "★".repeat(c.prio) : "À postuler", letter: true }));
  items.filter((c) => c.statut === "Envoyée" && !c.dateEnvoi).forEach((c) => out.push({ kind: "Date d'envoi manquante", item: c, detail: "Ajoutez-la pour suivre la relance" }));
  return out;
}

// ───────── Magasin partagé ─────────
interface Snap {
  exists?: boolean;
  id: string;
  data(): Record<string, unknown>;
}
interface DocRef {
  get(): Promise<Snap>;
  set(d: object): Promise<unknown>;
  delete(): Promise<unknown>;
}
interface Db {
  collection(p: string): { onSnapshot(ok: (s: { docs: Snap[] }) => void, ko: () => void): () => void };
  doc(p: string): DocRef;
}
type ClaudeRT = { use(n: string): Promise<unknown> };
const rt = () => (typeof window !== "undefined" ? (window as unknown as { claude?: ClaudeRT }).claude : undefined);

const LS = "stage-fallback";
let state: StageState = { status: "loading" };
let db: Db | null = null;
let started = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const set = (s: StageState) => {
  state = s;
  emit();
};
const ready = () => (state.status === "ready" ? state : null);

function loadLocal() {
  let j: { items?: StageItem[]; profil?: StageProfil } = {};
  try {
    j = JSON.parse(localStorage.getItem(LS) || "{}");
  } catch {}
  set({ status: "ready", items: j.items || [], profil: j.profil || {}, offline: true });
}
function saveLocal() {
  const r = ready();
  if (!r) return;
  try {
    localStorage.setItem(LS, JSON.stringify({ items: r.items, profil: r.profil }));
  } catch {}
}

function start() {
  if (started) return;
  started = true;
  const c = rt();
  if (!c) return loadLocal();
  const timer = setTimeout(() => state.status === "loading" && set({ status: "error" }), 10000);
  c.use("db")
    .then(async (d) => {
      if (!d) {
        clearTimeout(timer);
        return loadLocal();
      }
      db = d as Db;
      let profil: StageProfil = {};
      try {
        const p = await db.doc("profil/moi").get();
        if (p.exists) profil = { ...(p.data() as StageProfil) };
      } catch {}
      db.collection("entreprises").onSnapshot(
        (s) => {
          clearTimeout(timer);
          const items = s.docs.map((x) => ({ id: x.id, ...(x.data() as Omit<StageItem, "id">) }));
          const cur = ready();
          set({ status: "ready", items, profil: cur ? cur.profil : profil, offline: false });
        },
        () => {
          clearTimeout(timer);
          if (state.status === "loading") set({ status: "error" });
        },
      );
    })
    .catch(() => {
      clearTimeout(timer);
      loadLocal();
    });
}

export function useStage(): StageState {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      start();
      return () => listeners.delete(cb);
    },
    () => state,
    () => state,
  );
}

/** Ajoute ou remplace une piste (mise à jour immédiate, puis enregistrement). */
export async function putItem(it: StageItem) {
  const r = ready();
  if (!r) return;
  const items = r.items.some((x) => x.id === it.id) ? r.items.map((x) => (x.id === it.id ? it : x)) : [...r.items, it];
  set({ ...r, items });
  if (db) {
    const { id, ...data } = it;
    try {
      await db.doc("entreprises/" + id).set(data);
    } catch {
      notify("Échec de l'enregistrement");
    }
  } else saveLocal();
}

export async function deleteItem(id: string) {
  const r = ready();
  if (!r) return;
  set({ ...r, items: r.items.filter((x) => x.id !== id) });
  if (db) {
    try {
      await db.doc("entreprises/" + id).delete();
    } catch {
      notify("Échec de la suppression");
    }
  } else saveLocal();
}

export async function saveProfil(p: StageProfil): Promise<string> {
  const r = ready();
  if (!r) return "";
  set({ ...r, profil: p });
  if (db) {
    try {
      await db.doc("profil/moi").set(p);
      return "Profil enregistré.";
    } catch {
      return "Échec de l'enregistrement.";
    }
  }
  saveLocal();
  return "Enregistré sur cet appareil.";
}

/** Change le statut en gardant l'historique (mêmes règles que l'application d'origine). */
export function setStageStatus(c: StageItem | undefined, s: StageStatus, onUndo?: (prev: StageItem) => void) {
  if (!c || c.statut === s) return;
  const prev = { ...c };
  const it: StageItem = { ...c, statut: s, maj: todayISO(), hist: [...(c.hist || []), { d: todayISO(), s }] };
  if (s === "Envoyée") {
    if (!it.dateEnvoi) it.dateEnvoi = todayISO();
    it.check = { ...(it.check || {}), env: true };
  }
  if (s === "Relance") it.check = { ...(it.check || {}), rel: true };
  putItem(it);
  onUndo?.(prev);
}

// ───────── Capacités facultatives : Claude et téléchargements ─────────
export type Sample = ((prompt: string, o?: object) => Promise<{ text: string }>) & { json: (prompt: string, o?: object) => Promise<unknown> };
export interface Downloads {
  save(o: { filename: string; data: Blob }): Promise<unknown>;
}
let samplePromise: Promise<Sample | null> | null = null;
let downloadsPromise: Promise<Downloads | null> | null = null;
export const getSample = () => (samplePromise ??= rt()?.use("sample").then((s) => (s as Sample) || null).catch(() => null) ?? Promise.resolve(null));
export const getDownloads = () =>
  (downloadsPromise ??= rt()?.use("downloads").then((s) => (s as Downloads) || null).catch(() => null) ?? Promise.resolve(null));
