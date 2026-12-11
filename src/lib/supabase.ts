"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Application, DecisionRecord, ScoreWeights, StudentProfile } from "./types";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const supabaseConfigured = Boolean(url && anon);

let client: SupabaseClient | null = null;
export function getSupabase(): SupabaseClient | null {
  if (!supabaseConfigured) return null;
  client ??= createClient(url!, anon!, { auth: { persistSession: true, autoRefreshToken: true } });
  return client;
}

// ───────── Mapping store ⇄ tables (voir supabase/migrations) ─────────

export interface RemoteData {
  decisions: Record<string, DecisionRecord>;
  applications: Record<string, Application>;
  profile?: StudentProfile;
  weights?: ScoreWeights;
}

export async function pullUserData(sb: SupabaseClient): Promise<RemoteData> {
  const [dec, apps, settings] = await Promise.all([
    sb.from("user_decisions").select("school_id, decision, decided_at"),
    sb.from("user_applications").select("*"),
    sb.from("user_settings").select("profile, weights").maybeSingle(),
  ]);
  for (const r of [dec, apps, settings]) if (r.error) throw r.error;
  const decisions: RemoteData["decisions"] = {};
  for (const d of dec.data ?? []) decisions[d.school_id] = { decision: d.decision, at: d.decided_at };
  const applications: RemoteData["applications"] = {};
  for (const a of apps.data ?? [])
    applications[a.school_id] = {
      schoolId: a.school_id,
      status: a.status,
      opensAt: a.opens_at ?? undefined,
      deadline: a.deadline ?? undefined,
      sentAt: a.sent_at ?? undefined,
      interviewAt: a.interview_at ?? undefined,
      result: a.result ?? undefined,
      documents: a.documents ?? undefined,
      notes: a.notes ?? undefined,
      checklist: a.checklist ?? [],
      history: a.history ?? [],
      createdAt: a.created_at,
      updatedAt: a.updated_at,
    };
  return {
    decisions,
    applications,
    profile: settings.data?.profile ?? undefined,
    weights: settings.data?.weights ?? undefined,
  };
}

export interface RemoteIds {
  decisions: Set<string>;
  applications: Set<string>;
}

export async function pushUserData(sb: SupabaseClient, userId: string, d: Required<RemoteData>, remote: RemoteIds) {
  const decRows = Object.entries(d.decisions).map(([school_id, r]) => ({
    user_id: userId,
    school_id,
    decision: r.decision,
    decided_at: r.at,
  }));
  const appRows = Object.values(d.applications).map((a) => ({
    user_id: userId,
    school_id: a.schoolId,
    status: a.status,
    opens_at: a.opensAt || null,
    deadline: a.deadline || null,
    sent_at: a.sentAt || null,
    interview_at: a.interviewAt || null,
    result: a.result ?? null,
    documents: a.documents ?? null,
    notes: a.notes ?? null,
    checklist: a.checklist,
    history: a.history,
    created_at: a.createdAt,
    updated_at: a.updatedAt,
  }));
  const removed = [...remote.decisions].filter((id) => !d.decisions[id]);
  const removedApps = [...remote.applications].filter((id) => !d.applications[id]);
  const ops = [
    decRows.length ? sb.from("user_decisions").upsert(decRows) : null,
    appRows.length ? sb.from("user_applications").upsert(appRows) : null,
    sb.from("user_settings").upsert({ user_id: userId, profile: d.profile, weights: d.weights, updated_at: new Date().toISOString() }),
    removed.length ? sb.from("user_decisions").delete().eq("user_id", userId).in("school_id", removed) : null,
    removedApps.length ? sb.from("user_applications").delete().eq("user_id", userId).in("school_id", removedApps) : null,
  ].filter(Boolean);
  const res = await Promise.all(ops);
  for (const r of res) if (r && "error" in r && r.error) throw r.error;
}

/** Fusion local ⇄ distant : on garde l'élément le plus récent ; rien n'est supprimé. */
export function mergeData(local: RemoteData, remote: RemoteData): RemoteData {
  const decisions = { ...remote.decisions };
  for (const [id, r] of Object.entries(local.decisions))
    if (!decisions[id] || decisions[id].at < r.at) decisions[id] = r;
  const applications = { ...remote.applications };
  for (const [id, a] of Object.entries(local.applications))
    if (!applications[id] || applications[id].updatedAt < a.updatedAt) applications[id] = a;
  return {
    decisions,
    applications,
    profile: remote.profile ?? local.profile,
    weights: remote.weights ?? local.weights,
  };
}
