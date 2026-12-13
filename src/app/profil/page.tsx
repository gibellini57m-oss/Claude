"use client";

import { Hydrated } from "@/components/hydrated";
import { Download, LogOut, Mail, RotateCcw, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { useSync } from "@/components/cloud-sync";
import { Button, Card, ConfirmButton, Input, PageHeader } from "@/components/ui";
import { notify } from "@/lib/notify";
import { ALL_DOMAINS, DOMAIN_LABEL, WEIGHT_LABEL } from "@/lib/domains";
import { applicationsToCsv, downloadText } from "@/lib/csv";
import { useScores } from "@/lib/hooks";
import { useApp } from "@/lib/store";
import { getSupabase, supabaseConfigured } from "@/lib/supabase";
import type { DomainTag, ScoreWeights, StudentProfile } from "@/lib/types";
import { cn } from "@/lib/utils";

function ProfilePage() {
  const s = useApp();
  const scores = useScores();
  const fileRef = useRef<HTMLInputElement>(null);
  const totalW = Object.values(s.weights).reduce((a, b) => a + b, 0);
  const nDecisions = Object.keys(s.decisions).length;

  const setPriority = (d: DomainTag, level: 0 | 1 | 2) => {
    const p1 = s.profile.priority1.filter((x) => x !== d);
    const p2 = s.profile.priority2.filter((x) => x !== d);
    if (level === 1) p1.push(d);
    if (level === 2) p2.push(d);
    s.setProfile({ priority1: p1, priority2: p2 });
  };

  const exportJson = () => {
    const { decisions, applications, profile, weights } = useApp.getState();
    downloadText(`engineering-match-sauvegarde-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify({ version: 1, decisions, applications, profile, weights }, null, 2), "application/json");
  };
  const importJson = async (f: File) => {
    try {
      const data = JSON.parse(await f.text());
      if (!data || typeof data !== "object" || !data.decisions || !data.applications) throw new Error("format");
      s.hydrateUserData({ decisions: data.decisions, applications: data.applications, profile: data.profile ?? s.profile, weights: data.weights ?? s.weights });
      notify("Sauvegarde importée : vos données ont été remplacées.");
    } catch {
      notify("Fichier invalide : ce n'est pas une sauvegarde Engineering Match.");
    }
  };

  return (
    <div>
      <PageHeader kicker="Écoles d'ingénieurs · réglages" title="Profil & paramètres" subtitle="Vos informations personnalisent le score de compatibilité. Tout est sauvegardé automatiquement." />

      <div className="grid gap-6 xl:grid-cols-2">
        <Card className="p-5">
          <h2 className="mb-4 font-medium">Mon profil étudiant</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {(
              [
                ["name", "Prénom (facultatif)"],
                ["formation", "Formation"],
                ["school", "Établissement"],
                ["targetDegree", "Diplôme visé"],
                ["admission", "Admission recherchée"],
                ["mobility", "Mobilité"],
              ] as [keyof StudentProfile, string][]
            ).map(([k, l]) => (
              <label key={k} className={cn("text-xs font-medium text-muted", (k === "formation" || k === "admission") && "sm:col-span-2")}>
                {l}
                <Input className="mt-1.5" value={s.profile[k] as string} onChange={(e) => s.setProfile({ [k]: e.target.value })} />
              </label>
            ))}
            <label className="text-xs font-medium text-muted sm:col-span-2">
              Objectif professionnel
              <Input className="mt-1.5" value={s.profile.goal} onChange={(e) => s.setProfile({ goal: e.target.value })} />
            </label>
          </div>
        </Card>

        <Card className="p-5">
          <div className="mb-1 flex items-center justify-between">
            <h2 className="font-medium">Pondérations du score</h2>
            <Button variant="ghost" size="sm" onClick={s.resetWeights}>
              <RotateCcw className="size-3.5" /> Par défaut
            </Button>
          </div>
          <p className="mb-4 text-xs text-muted">Total : {totalW} (normalisé à 100). Le score mesure la compatibilité, pas la probabilité d&apos;admission.</p>
          <div className="space-y-4">
            {(Object.keys(WEIGHT_LABEL) as (keyof ScoreWeights)[]).map((k) => (
              <label key={k} className="block">
                <div className="mb-1 flex justify-between text-sm">
                  <span>{WEIGHT_LABEL[k]}</span>
                  <span className="font-mono text-muted">{totalW ? Math.round((s.weights[k] / totalW) * 100) : 0}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={50}
                  value={s.weights[k]}
                  onChange={(e) => s.setWeights({ [k]: Number(e.target.value) })}
                  className="w-full accent-[var(--accent)]"
                  aria-label={WEIGHT_LABEL[k]}
                />
              </label>
            ))}
          </div>
        </Card>

        <Card className="p-5 xl:col-span-2">
          <h2 className="mb-1 font-medium">Domaines d&apos;intérêt</h2>
          <p className="mb-4 text-xs text-muted">Priorité 1 compte pleinement, priorité 2 compte à 60 %.</p>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {ALL_DOMAINS.map((d) => {
              const level = s.profile.priority1.includes(d) ? 1 : s.profile.priority2.includes(d) ? 2 : 0;
              return (
                <div key={d} className="flex items-center justify-between gap-2 rounded-xl bg-surface-2/60 px-3 py-2 text-sm">
                  <span>{DOMAIN_LABEL[d]}</span>
                  <div className="flex overflow-hidden rounded-lg border border-border text-xs">
                    {([1, 2, 0] as const).map((l) => (
                      <button
                        key={l}
                        onClick={() => setPriority(d, l)}
                        className={cn("px-2 py-1", level === l ? (l === 1 ? "bg-accent text-white" : l === 2 ? "bg-accent/40 text-white" : "bg-border text-text") : "text-muted hover:bg-surface")}
                      >
                        {l === 0 ? "—" : `P${l}`}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        <AccountCard />

        <Card className="p-5">
          <h2 className="mb-4 font-medium">Données & affichage</h2>
          <div className="space-y-3 text-sm">
            <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl bg-surface-2/60 px-3 py-2.5">
              Afficher les écoles de démonstration (fictives)
              <input type="checkbox" checked={s.showDemo} onChange={(e) => s.setShowDemo(e.target.checked)} className="size-4 accent-[var(--accent)]" />
            </label>
            <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl bg-surface-2/60 px-3 py-2.5">
              Thème sombre
              <input type="checkbox" checked={s.theme === "dark"} onChange={(e) => s.setTheme(e.target.checked ? "dark" : "light")} className="size-4 accent-[var(--accent)]" />
            </label>
            <div className="flex flex-wrap gap-2 pt-2">
              <Button variant="secondary" onClick={() => downloadText("candidatures.csv", applicationsToCsv(Object.values(s.applications), scores))}>
                <Download className="size-4" /> Export CSV
              </Button>
              <Button variant="secondary" onClick={exportJson}>
                <Download className="size-4" /> Sauvegarde JSON
              </Button>
              <Button variant="secondary" onClick={() => fileRef.current?.click()}>
                <Upload className="size-4" /> Importer (remplace)
              </Button>
              <input ref={fileRef} type="file" accept="application/json" hidden onChange={(e) => e.target.files?.[0] && importJson(e.target.files[0])} />
            </div>
            <div className="border-t border-border pt-3">
              <p className="mb-2 text-xs text-muted">
                {nDecisions} décision(s) de swipe enregistrée(s). La réinitialisation fait réapparaître les cartes dans Découvrir ; vos favoris et
                candidatures sont conservés.
              </p>
              <div className="flex flex-wrap gap-2">
                <ConfirmButton variant="outline" confirmLabel="Confirmer : revoir les écartées" onConfirm={() => { s.resetDecisions("dislikes"); notify("Les écoles écartées réapparaissent dans Découvrir."); }}>
                  Revoir les écoles écartées
                </ConfirmButton>
                <ConfirmButton variant="danger" confirmLabel="Confirmer la réinitialisation" onConfirm={() => { s.resetDecisions("all"); notify("Swipe réinitialisé (favoris conservés)."); }}>
                  Réinitialiser le swipe
                </ConfirmButton>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}

function AccountCard() {
  const { state, session, error } = useSync();
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState<string>();

  if (!supabaseConfigured)
    return (
      <Card className="p-5">
        <h2 className="mb-2 font-medium">Compte & synchronisation</h2>
        <p className="text-sm text-muted">
          <strong className="text-text">Mode local actif.</strong> Vos décisions, favoris et candidatures sont enregistrés dans ce navigateur et
          survivent à la fermeture de l&apos;application. Pour la connexion et la synchronisation multi-appareils, configurez Supabase (voir
          <code className="mx-1 rounded bg-surface-2 px-1">README.md</code>, section Supabase).
        </p>
      </Card>
    );

  const sb = getSupabase()!;
  return (
    <Card className="p-5">
      <h2 className="mb-2 font-medium">Compte & synchronisation</h2>
      {session ? (
        <div className="space-y-3 text-sm">
          <p>
            Connecté : <strong>{session.user.email}</strong>
          </p>
          <p className="text-muted">État : {state}{error ? ` — ${error}` : ""}</p>
          <Button variant="secondary" onClick={() => sb.auth.signOut()}>
            <LogOut className="size-4" /> Se déconnecter
          </Button>
        </div>
      ) : (
        <form
          className="space-y-3"
          onSubmit={async (e) => {
            e.preventDefault();
            const { error } = await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: window.location.origin + "/profil" } });
            setMsg(error ? `Erreur : ${error.message}` : "Lien de connexion envoyé : vérifiez votre boîte mail.");
          }}
        >
          <p className="text-sm text-muted">Connexion sans mot de passe par lien magique. Vos données locales seront fusionnées avec le cloud.</p>
          <Input type="email" required placeholder="vous@exemple.fr" value={email} onChange={(e) => setEmail(e.target.value)} />
          <Button type="submit">
            <Mail className="size-4" /> Recevoir un lien de connexion
          </Button>
          {msg && <p className="text-xs text-muted">{msg}</p>}
        </form>
      )}
    </Card>
  );
}

export default function Page() {
  return (
    <Hydrated>
      <ProfilePage />
    </Hydrated>
  );
}
