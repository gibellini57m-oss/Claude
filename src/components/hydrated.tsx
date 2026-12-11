"use client";

import { useHydrated } from "@/lib/hooks";

/** Affiche un squelette tant que les données locales (localStorage) ne sont pas chargées. */
export function Hydrated({ children }: { children: React.ReactNode }) {
  const hydrated = useHydrated();
  return hydrated ? <>{children}</> : <div className="h-[60vh] animate-pulse rounded-2xl bg-surface" />;
}
