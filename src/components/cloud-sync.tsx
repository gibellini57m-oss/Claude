"use client";

import type { Session } from "@supabase/supabase-js";
import { Cloud, CloudOff, HardDrive, Loader2 } from "lucide-react";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { type RemoteIds, getSupabase, mergeData, pullUserData, pushUserData, supabaseConfigured } from "@/lib/supabase";
import { useApp } from "@/lib/store";

type SyncState = "local" | "signed_out" | "syncing" | "synced" | "error";

const SyncCtx = createContext<{ state: SyncState; session: Session | null; error?: string }>({ state: "local", session: null });
export const useSync = () => useContext(SyncCtx);

/** Gère la session Supabase et la sauvegarde automatique (debounce 1,5 s). */
export function SyncProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [state, setState] = useState<SyncState>(supabaseConfigured ? "signed_out" : "local");
  const [error, setError] = useState<string>();
  const remoteIds = useRef<RemoteIds>({ decisions: new Set(), applications: new Set() });

  useEffect(() => {
    const sb = getSupabase();
    if (!sb) return;
    sb.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = sb.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    const sb = getSupabase();
    if (!sb) return;
    if (!session) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const userId = session.user.id;

    const push = async () => {
      const s = useApp.getState();
      setState("syncing");
      try {
        await pushUserData(sb, userId, { decisions: s.decisions, applications: s.applications, profile: s.profile, weights: s.weights }, remoteIds.current);
        remoteIds.current = { decisions: new Set(Object.keys(s.decisions)), applications: new Set(Object.keys(s.applications)) };
        if (!cancelled) setState("synced");
      } catch (e) {
        if (!cancelled) {
          setState("error");
          setError(e instanceof Error ? e.message : String(e));
        }
      }
    };

    (async () => {
      setState("syncing");
      try {
        const remote = await pullUserData(sb);
        remoteIds.current = { decisions: new Set(Object.keys(remote.decisions)), applications: new Set(Object.keys(remote.applications)) };
        const s = useApp.getState();
        const merged = mergeData({ decisions: s.decisions, applications: s.applications, profile: s.profile, weights: s.weights }, remote);
        useApp.getState().hydrateUserData(merged);
        await push();
      } catch (e) {
        setState("error");
        setError(e instanceof Error ? e.message : String(e));
      }
    })();

    const unsub = useApp.subscribe((s, prev) => {
      if (s.decisions === prev.decisions && s.applications === prev.applications && s.profile === prev.profile && s.weights === prev.weights) return;
      clearTimeout(timer);
      timer = setTimeout(push, 1500);
    });
    return () => {
      cancelled = true;
      clearTimeout(timer);
      unsub();
    };
  }, [session]);

  const effective: SyncState = !supabaseConfigured ? "local" : session ? state : "signed_out";
  return <SyncCtx.Provider value={{ state: effective, session, error }}>{children}</SyncCtx.Provider>;
}

export function CloudSync() {
  const { state, error } = useSync();
  const map = {
    local: { icon: <HardDrive className="size-4" />, text: "Sauvegarde locale", cls: "text-muted" },
    signed_out: { icon: <CloudOff className="size-4" />, text: "Non connecté · local", cls: "text-amber-700 dark:text-amber-400" },
    syncing: { icon: <Loader2 className="size-4 animate-spin" />, text: "Synchronisation…", cls: "text-sky-700 dark:text-sky-400" },
    synced: { icon: <Cloud className="size-4" />, text: "Sauvegardé dans le cloud", cls: "text-emerald-700 dark:text-emerald-400" },
    error: { icon: <CloudOff className="size-4" />, text: "Erreur de synchro", cls: "text-rose-700 dark:text-rose-400" },
  }[state];
  return (
    <div className={`flex items-center gap-2 rounded-xl bg-surface-2/60 px-3 py-2 text-xs ${map.cls}`} title={error}>
      {map.icon}
      {map.text}
    </div>
  );
}
