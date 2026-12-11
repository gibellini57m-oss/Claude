"use client";

import { animate, motion, useMotionValue, useTransform, type PanInfo } from "motion/react";
import { Building2, Euro, GraduationCap, Heart, Info, MapPin, RotateCcw, Sparkles, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import { hasValue } from "@/lib/sourced";
import type { CompatibilityScore } from "@/lib/scoring";
import type { School } from "@/lib/types";
import { cn } from "@/lib/utils";
import { DemoBadge, DomainChips, ScoreRing, SchoolLogo, StatusBadge, butAdmissionSummary, schoolReliability } from "./school-bits";


export interface SwipeHandle {
  swipe: (dir: "left" | "right") => void;
}

const THRESHOLD = 110;

function SwipeCard({
  school,
  score,
  highlight,
  onDecide,
  ref,
}: {
  school: School;
  score: CompatibilityScore;
  highlight: Set<string>;
  onDecide: (dir: "left" | "right") => void;
  ref?: Ref<SwipeHandle>;
}) {
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-300, 0, 300], [-14, 0, 14]);
  const likeOpacity = useTransform(x, [20, THRESHOLD], [0, 1]);
  const nopeOpacity = useTransform(x, [-THRESHOLD, -20], [1, 0]);
  const leaving = useRef(false);

  const flyOut = useCallback(
    (dir: "left" | "right") => {
      if (leaving.current) return;
      leaving.current = true;
      const w = typeof window !== "undefined" ? window.innerWidth : 800;
      animate(x, dir === "right" ? w : -w, { duration: 0.32, ease: [0.32, 0.72, 0, 1] }).then(() => onDecide(dir));
    },
    [x, onDecide],
  );

  useImperativeHandle(ref, () => ({ swipe: flyOut }), [flyOut]);

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.x > THRESHOLD || info.velocity.x > 600) flyOut("right");
    else if (info.offset.x < -THRESHOLD || info.velocity.x < -600) flyOut("left");
    else animate(x, 0, { type: "spring", stiffness: 420, damping: 30 });
  };

  const adm = butAdmissionSummary(school);
  const reliability = schoolReliability(school);
  const domains = school.domains.value ?? [];
  const specs = school.specialties.slice(0, 3);

  return (
    <motion.div
      data-testid="swipe-card"
      data-school={school.id}
      className="absolute inset-0 cursor-grab touch-pan-y select-none active:cursor-grabbing"
      style={{ x, rotate }}
      drag="x"
      dragElastic={0.9}
      dragConstraints={{ left: 0, right: 0 }}
      onDragEnd={onDragEnd}
      initial={{ scale: 0.95, opacity: 0, y: 12 }}
      animate={{ scale: 1, opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
    >
      <div className="relative flex h-full flex-col overflow-hidden rounded-3xl border border-border bg-surface shadow-2xl shadow-black/40">
        {/* Bandeau */}
        <div
          className="relative h-28 shrink-0 sm:h-36"
          style={{ background: `radial-gradient(120% 140% at 0% 0%, ${school.color}cc, transparent 60%), linear-gradient(135deg, ${school.color}55, transparent)` }}
        >
          <div className="bg-grid absolute inset-0 opacity-60" />
          <div className="absolute left-5 top-4 flex flex-wrap gap-1.5">
            {school.isDemo ? <DemoBadge /> : <StatusBadge status={reliability} />}
          </div>
          <div className="absolute right-4 top-4 rounded-2xl bg-bg/70 p-1.5 backdrop-blur">
            <ScoreRing score={score.total} size={58} />
          </div>
          <div className="absolute -bottom-7 left-5">
            <SchoolLogo school={school} size={64} />
          </div>
        </div>

        {/* Overlays */}
        <motion.div style={{ opacity: likeOpacity }} className="pointer-events-none absolute left-6 top-10 z-10 rotate-[-12deg] rounded-xl border-4 border-emerald-400 px-3 py-1 text-2xl font-black tracking-wider text-emerald-700 dark:text-emerald-400">
          J&apos;AIME
        </motion.div>
        <motion.div style={{ opacity: nopeOpacity }} className="pointer-events-none absolute right-6 top-10 z-10 rotate-[12deg] rounded-xl border-4 border-rose-400 px-3 py-1 text-2xl font-black tracking-wider text-rose-700 dark:text-rose-400">
          NON
        </motion.div>

        <div className="scrollbar-thin flex flex-1 flex-col gap-4 overflow-y-auto px-5 pb-5 pt-10">
          <div>
            <h2 className="text-xl font-semibold leading-tight">{school.name}</h2>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
              <span className="inline-flex items-center gap-1">
                <MapPin className="size-3.5" /> {school.city}, {school.country}
              </span>
              <span className="inline-flex items-center gap-1">
                <Building2 className="size-3.5" />
                {hasValue(school.sector) ? (school.sector.value === "public" ? "Public" : "Privé") : "Statut à vérifier"}
              </span>
            </div>
          </div>

          <div>
            <div className="mb-1.5 text-[11px] font-medium uppercase tracking-wide text-muted">Domaines</div>
            {domains.length ? <DomainChips domains={domains} highlight={highlight as Set<never>} max={6} /> : <span className="text-sm italic text-muted">À vérifier</span>}
          </div>

          <div>
            <div className="mb-1.5 text-[11px] font-medium uppercase tracking-wide text-muted">Spécialités</div>
            {specs.length ? (
              <ul className="space-y-1 text-sm">
                {specs.map((s) => (
                  <li key={s.name} className="flex items-start gap-2">
                    <Sparkles className={cn("mt-0.5 size-3.5 shrink-0", s.domains.some((d) => highlight.has(d)) ? "text-accent" : "text-muted")} />
                    {s.name}
                  </li>
                ))}
              </ul>
            ) : (
              <span className="text-sm italic text-muted">Liste des spécialités à vérifier</span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-xl bg-surface-2 p-3">
              <div className="mb-1 flex items-center gap-1 text-[11px] uppercase tracking-wide text-muted">
                <GraduationCap className="size-3.5" /> Après BUT
              </div>
              <div className="text-sm font-medium">{adm.text}</div>
              <StatusBadge status={adm.status} className="mt-1.5" />
            </div>
            <div className="rounded-xl bg-surface-2 p-3">
              <div className="mb-1 flex items-center gap-1 text-[11px] uppercase tracking-wide text-muted">
                <Euro className="size-3.5" /> Coût annuel
              </div>
              <div className="text-sm font-medium">{hasValue(school.tuition) ? school.tuition.value.label : "À vérifier"}</div>
              <StatusBadge status={school.tuition.status} className="mt-1.5" />
            </div>
          </div>

          <div className="rounded-xl border border-dashed border-border p-3 text-xs text-muted">
            <span className="font-medium text-text">Pourquoi {score.total} ?</span>{" "}
            {score.components
              .flatMap((c) => c.reasons)
              .filter((r) => r.kind === "plus")
              .slice(0, 3)
              .map((r) => r.text)
              .join(" · ") || "Peu de données disponibles."}
            <div className="mt-1 opacity-80">Compatibilité de profil — pas une probabilité d&apos;admission.</div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

export function SwipeDeck({
  queue,
  scores,
  highlight,
  onDecide,
  onUndo,
  canUndo,
}: {
  queue: School[];
  scores: Record<string, CompatibilityScore>;
  highlight: Set<string>;
  onDecide: (id: string, d: "like" | "dislike") => void;
  onUndo: () => void;
  canUndo: boolean;
}) {
  const router = useRouter();
  const topRef = useRef<SwipeHandle>(null);
  const [flash, setFlash] = useState<null | "like" | "dislike">(null);
  const top = queue[0];
  const next = queue[1];

  const decide = useCallback(
    (dir: "left" | "right") => {
      if (!top) return;
      const d = dir === "right" ? "like" : "dislike";
      setFlash(d);
      setTimeout(() => setFlash(null), 600);
      onDecide(top.id, d);
    },
    [top, onDecide],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest("input,textarea,select")) return;
      if (e.key === "ArrowRight") topRef.current?.swipe("right");
      else if (e.key === "ArrowLeft") topRef.current?.swipe("left");
      else if (e.key === "ArrowUp" && top) router.push(`/ecole/${top.id}`);
      else if ((e.key === "Backspace" || e.key.toLowerCase() === "z") && canUndo) onUndo();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [top, canUndo, onUndo, router]);

  const nextScore = next ? scores[next.id] : null;

  return (
    <div className="flex flex-col items-center">
      <div className="relative h-[calc(100dvh-15rem)] max-h-[600px] min-h-[380px] w-full max-w-md lg:h-[min(68dvh,600px)]">
        {next && nextScore && (
          <div className="absolute inset-0 translate-y-3 scale-[0.95] opacity-60" aria-hidden>
            <div className="h-full rounded-3xl border border-border bg-surface" />
          </div>
        )}
        {top ? (
          <SwipeCard key={top.id} ref={topRef} school={top} score={scores[top.id]} highlight={highlight} onDecide={decide} />
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-3xl border border-dashed border-border bg-surface/50 p-8 text-center">
            <Sparkles className="size-10 text-accent" />
            <h3 className="text-lg font-semibold">Vous avez vu toutes les écoles</h3>
            <p className="text-sm text-muted">
              Retrouvez vos coups de cœur dans <Link className="text-accent underline" href="/favoris">Favoris</Link>, ou
              réinitialisez vos choix dans <Link className="text-accent underline" href="/profil">Profil</Link>.
            </p>
          </div>
        )}
        {flash && (
          <div className={cn("pointer-events-none absolute inset-x-0 -bottom-2 mx-auto w-fit animate-bounce rounded-full px-3 py-1 text-xs font-medium", flash === "like" ? "bg-emerald-500/20 text-emerald-800 dark:text-emerald-300" : "bg-rose-500/20 text-rose-800 dark:text-rose-300")}>
            {flash === "like" ? "Ajoutée aux favoris" : "Écartée"}
          </div>
        )}
      </div>

      <div className="mt-5 flex items-center gap-4 lg:mt-8">
        <ActionBtn label="Annuler la dernière décision" onClick={onUndo} disabled={!canUndo} className="size-12 text-amber-700 dark:text-amber-400">
          <RotateCcw className="size-5" />
        </ActionBtn>
        <ActionBtn label="Rejeter" onClick={() => topRef.current?.swipe("left")} disabled={!top} className="size-16 text-rose-700 dark:text-rose-400 hover:bg-rose-500/10">
          <X className="size-8" strokeWidth={2.5} />
        </ActionBtn>
        <ActionBtn label="Voir la fiche détaillée" onClick={() => top && router.push(`/ecole/${top.id}`)} disabled={!top} className="size-12 text-sky-700 dark:text-sky-400">
          <Info className="size-5" />
        </ActionBtn>
        <ActionBtn label="J'aime" onClick={() => topRef.current?.swipe("right")} disabled={!top} className="size-16 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/10">
          <Heart className="size-7 fill-current" />
        </ActionBtn>
      </div>
      <p className="mt-4 hidden text-xs text-muted sm:block">
        Raccourcis : ← rejeter · → aimer · ↑ fiche · Z annuler
      </p>
    </div>
  );
}

function ActionBtn({
  children,
  className,
  label,
  ...p
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      aria-label={label}
      title={label}
      className={cn(
        "flex cursor-pointer items-center justify-center rounded-full border border-border bg-surface shadow-lg transition-all hover:scale-105 active:scale-95 disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:scale-100",
        className,
      )}
      {...p}
    >
      {children}
    </button>
  );
}
