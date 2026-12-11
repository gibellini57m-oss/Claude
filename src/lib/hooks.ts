"use client";

import { useEffect, useMemo, useState } from "react";
import { ALL_SCHOOLS } from "@/data";
import { computeScore, type CompatibilityScore } from "./scoring";
import { useApp } from "./store";
import type { School } from "./types";

/** Vrai une fois le store localStorage réhydraté (évite les écarts SSR). */
export function useHydrated() {
  const [h, setH] = useState(false);
  useEffect(() => {
    const done = () => setH(true);
    // `persist` peut être absent si le stockage local est indisponible.
    const p = useApp.persist;
    if (!p || p.hasHydrated()) {
      done();
      return;
    }
    return p.onFinishHydration(done);
  }, []);
  return h;
}

export function useSchools(): School[] {
  const showDemo = useApp((s) => s.showDemo);
  return useMemo(() => ALL_SCHOOLS.filter((s) => showDemo || !s.isDemo), [showDemo]);
}

export function useScores(): Record<string, CompatibilityScore> {
  const profile = useApp((s) => s.profile);
  const weights = useApp((s) => s.weights);
  return useMemo(
    () => Object.fromEntries(ALL_SCHOOLS.map((s) => [s.id, computeScore(s, profile, weights)])),
    [profile, weights],
  );
}
