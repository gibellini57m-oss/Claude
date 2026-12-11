"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { DEFAULT_CHECKLIST, DEFAULT_PROFILE, DEFAULT_WEIGHTS } from "./domains";
import type {
  Application,
  ApplicationStatus,
  ChecklistItem,
  DecisionRecord,
  ScoreWeights,
  StudentProfile,
} from "./types";

const uid = () => Math.random().toString(36).slice(2, 10);
const now = () => new Date().toISOString();

export function newApplication(schoolId: string, status: ApplicationStatus = "favori"): Application {
  const t = now();
  return {
    schoolId,
    status,
    checklist: DEFAULT_CHECKLIST.map<ChecklistItem>((label) => ({ id: uid(), label, done: false })),
    history: [{ status, at: t }],
    createdAt: t,
    updatedAt: t,
  };
}

export interface AppState {
  decisions: Record<string, DecisionRecord>;
  /** Pile des décisions pour l'annulation (ids d'école). */
  undoStack: string[];
  applications: Record<string, Application>;
  profile: StudentProfile;
  weights: ScoreWeights;
  compare: string[];
  showDemo: boolean;
  theme: "dark" | "light";

  decide: (schoolId: string, d: "like" | "dislike") => void;
  undo: () => string | null;
  setDecision: (schoolId: string, d: "like" | "dislike" | null) => void;
  resetDecisions: (which: "all" | "dislikes") => void;

  updateApplication: (schoolId: string, patch: Partial<Application>) => void;
  setStatus: (schoolId: string, status: ApplicationStatus) => void;
  /** Retrait explicite (et confirmé) d'une école des favoris. */
  removeApplication: (schoolId: string) => void;
  toggleChecklist: (schoolId: string, itemId: string) => void;
  addChecklistItem: (schoolId: string, label: string) => void;
  removeChecklistItem: (schoolId: string, itemId: string) => void;

  toggleCompare: (schoolId: string) => void;
  clearCompare: () => void;
  setProfile: (p: Partial<StudentProfile>) => void;
  setWeights: (w: Partial<ScoreWeights>) => void;
  resetWeights: () => void;
  setShowDemo: (v: boolean) => void;
  setTheme: (t: "dark" | "light") => void;
  /** Remplace les données utilisateur (import / synchronisation cloud). */
  hydrateUserData: (d: Partial<Pick<AppState, "decisions" | "applications" | "profile" | "weights">>) => void;
}

export const useApp = create<AppState>()(
  persist(
    (set, get) => ({
      decisions: {},
      undoStack: [],
      applications: {},
      profile: DEFAULT_PROFILE,
      weights: DEFAULT_WEIGHTS,
      compare: [],
      showDemo: true,
      theme: "dark",

      decide: (schoolId, d) =>
        set((s) => {
          const applications = { ...s.applications };
          // Règle : un like crée (ou conserve) la candidature ; on ne supprime jamais
          // une candidature existante lors d'un dislike — elle reste récupérable.
          if (d === "like" && !applications[schoolId]) applications[schoolId] = newApplication(schoolId);
          return {
            decisions: { ...s.decisions, [schoolId]: { decision: d, at: now() } },
            undoStack: [...s.undoStack.slice(-49), schoolId],
            applications,
          };
        }),

      undo: () => {
        const s = get();
        const last = s.undoStack.at(-1);
        if (!last) return null;
        const decisions = { ...s.decisions };
        const rec = decisions[last];
        delete decisions[last];
        const applications = { ...s.applications };
        const app = applications[last];
        // On ne retire la candidature que si elle vient d'être créée par ce like
        // et n'a jamais été modifiée par l'utilisateur.
        if (rec?.decision === "like" && app && app.createdAt === app.updatedAt && app.status === "favori") {
          delete applications[last];
        }
        set({ decisions, applications, undoStack: s.undoStack.slice(0, -1) });
        return last;
      },

      setDecision: (schoolId, d) =>
        set((s) => {
          const decisions = { ...s.decisions };
          const applications = { ...s.applications };
          if (d === null) delete decisions[schoolId];
          else decisions[schoolId] = { decision: d, at: now() };
          if (d === "like" && !applications[schoolId]) applications[schoolId] = newApplication(schoolId);
          return { decisions, applications };
        }),

      resetDecisions: (which) =>
        set((s) => {
          if (which === "all") {
            // Toutes les cartes réapparaissent, mais les candidatures (favoris, statuts,
            // checklists, notes) sont CONSERVÉES : rien n'est perdu.
            return { decisions: {}, undoStack: [] };
          }
          const decisions = Object.fromEntries(Object.entries(s.decisions).filter(([, r]) => r.decision === "like"));
          return { decisions, undoStack: [] };
        }),

      updateApplication: (schoolId, patch) =>
        set((s) => {
          const prev = s.applications[schoolId] ?? newApplication(schoolId);
          return {
            applications: { ...s.applications, [schoolId]: { ...prev, ...patch, updatedAt: now() } },
          };
        }),

      setStatus: (schoolId, status) =>
        set((s) => {
          const prev = s.applications[schoolId] ?? newApplication(schoolId);
          if (prev.status === status) return {};
          return {
            applications: {
              ...s.applications,
              [schoolId]: {
                ...prev,
                status,
                history: [...prev.history, { status, at: now() }],
                updatedAt: now(),
              },
            },
          };
        }),

      removeApplication: (schoolId) =>
        set((s) => {
          const applications = { ...s.applications };
          delete applications[schoolId];
          const decisions = { ...s.decisions };
          if (decisions[schoolId]?.decision === "like") delete decisions[schoolId];
          return { applications, decisions, compare: s.compare.filter((x) => x !== schoolId) };
        }),

      toggleChecklist: (schoolId, itemId) => {
        const app = get().applications[schoolId];
        if (!app) return;
        get().updateApplication(schoolId, {
          checklist: app.checklist.map((c) => (c.id === itemId ? { ...c, done: !c.done } : c)),
        });
      },
      addChecklistItem: (schoolId, label) => {
        const app = get().applications[schoolId];
        if (!app || !label.trim()) return;
        get().updateApplication(schoolId, { checklist: [...app.checklist, { id: uid(), label: label.trim(), done: false }] });
      },
      removeChecklistItem: (schoolId, itemId) => {
        const app = get().applications[schoolId];
        if (!app) return;
        get().updateApplication(schoolId, { checklist: app.checklist.filter((c) => c.id !== itemId) });
      },

      toggleCompare: (schoolId) =>
        set((s) => {
          if (s.compare.includes(schoolId)) return { compare: s.compare.filter((x) => x !== schoolId) };
          if (s.compare.length >= 4) return {};
          return { compare: [...s.compare, schoolId] };
        }),
      clearCompare: () => set({ compare: [] }),
      setProfile: (p) => set((s) => ({ profile: { ...s.profile, ...p } })),
      setWeights: (w) => set((s) => ({ weights: { ...s.weights, ...w } })),
      resetWeights: () => set({ weights: DEFAULT_WEIGHTS }),
      setShowDemo: (v) => set({ showDemo: v }),
      setTheme: (t) => set({ theme: t }),
      hydrateUserData: (d) => set((s) => ({ ...s, ...d })),
    }),
    {
      name: "engineering-match-v1",
      version: 1,
      storage: createJSONStorage(() => localStorage),
    },
  ),
);
