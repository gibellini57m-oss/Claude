"use client";

import { animate, motion, useMotionValue, useTransform, type PanInfo } from "motion/react";
import { Check, Heart, Info, RotateCcw, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import { hasValue } from "@/lib/sourced";
import type { CompatibilityScore } from "@/lib/scoring";
import type { School } from "@/lib/types";
import { cn } from "@/lib/utils";
import { DemoBadge, DomainChips, ScoreGauge, SchoolLogo, StatusBadge, butAdmissionSummary, schoolReliability } from "./school-bits";

export interface SwipeHandle {
  swipe: (dir: "left" | "right") => void;
}

const THRESHOLD = 110;
const EASE = [0.22, 1, 0.36, 1] as const;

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
  const rotate = useTransform(x, [-300, 0, 300], [-8, 0, 8]);
  const likeOpacity = useTransform(x, [24, THRESHOLD], [0, 1]);
  const nopeOpacity = useTransform(x, [-THRESHOLD, -24], [1, 0]);
  const leaving = useRef(false);

  const flyOut = useCallback(
    (dir: "left" | "right") => {
      if (leaving.current) return;
      leaving.current = true;
      const w = typeof window !== "undefined" ? window.innerWidth : 800;
      animate(x, dir === "right" ? w : -w, { duration: 0.3, ease: EASE }).then(() => onDecide(dir));
    },
    [x, onDecide],
  );

  useImperativeHandle(ref, () => ({ swipe: flyOut }), [flyOut]);

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.x > THRESHOLD || info.velocity.x > 600) flyOut("right");
    else if (info.offset.x < -THRESHOLD || info.velocity.x < -600) flyOut("left");
    else animate(x, 0, { duration: 0.3, ease: EASE });
  };

  const adm = butAdmissionSummary(school);
  const reliability = schoolReliability(school);
  const domains = school.domains.value ?? [];
  const specs = school.specialties.slice(0, 3);
  const reasons = score.components
    .flatMap((c) => c.reasons)
    .filter((r) => r.kind === "plus")
    .slice(0, 3);
  const sector = hasValue(school.sector) ? (school.sector.value === "public" ? "Public" : "Privé") : "Statut à vérifier";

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
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.32, ease: EASE }}
    >
      <article className="relative flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-[0_8px_24px_rgb(0_0_0/0.28)]">
        {/* Indications de swipe */}
        <motion.div
          style={{ opacity: likeOpacity }}
          className="pointer-events-none absolute left-5 top-5 z-10 rounded-md border border-accent bg-surface px-3 py-1 text-sm font-medium text-accent"
        >
          J&apos;aime
        </motion.div>
        <motion.div
          style={{ opacity: nopeOpacity }}
          className="pointer-events-none absolute right-5 top-5 z-10 rounded-md border border-border bg-surface px-3 py-1 text-sm font-medium text-text-2"
        >
          Rejeter
        </motion.div>

        <div className="scrollbar-thin flex flex-1 flex-col overflow-y-auto">
          {/* Identité */}
          <header className="flex items-start gap-4 p-5 pb-4">
            <SchoolLogo school={school} size={48} />
            <div className="min-w-0 flex-1">
              <h2 className="text-lg font-medium leading-snug text-text">{school.name}</h2>
              <p className="mt-1 text-sm text-text-2">
                {school.city}, {school.country} · {sector}
              </p>
            </div>
          </header>
          <div className="flex items-center justify-between gap-3 px-5">
            {school.isDemo ? <DemoBadge /> : <StatusBadge status={reliability} />}
            {school.parentInstitution && <span className="truncate text-xs text-muted">{school.parentInstitution}</span>}
          </div>

          {/* Lecture du score : le moment de la carte */}
          <section className="mx-5 mt-4 flex flex-col items-center rounded-xl border border-border bg-bg/60 px-4 pb-4 pt-4" aria-label="Compatibilité">
            <ScoreGauge score={score.total} width={216} />
            <div className="mt-1 flex items-baseline gap-1">
              <span className="tabular font-mono text-4xl leading-none text-text">{score.total}</span>
              <span className="font-mono text-sm text-muted">/100</span>
            </div>
            <p className="mt-2 text-center text-xs text-muted">Compatibilité avec votre profil, pas une probabilité d&apos;admission</p>
          </section>

          <div className="flex flex-col gap-5 p-5">
            <section>
              <h3 className="mb-2 text-sm text-text-2">Domaines</h3>
              {domains.length ? <DomainChips domains={domains} highlight={highlight as Set<never>} max={6} /> : <p className="text-sm text-muted">À vérifier</p>}
            </section>

            <section>
              <h3 className="mb-2 text-sm text-text-2">Spécialités</h3>
              {specs.length ? (
                <ul className="space-y-1 text-sm">
                  {specs.map((s) => (
                    <li key={s.name} className={cn("flex items-baseline gap-2", s.domains.some((d) => highlight.has(d)) ? "text-text" : "text-text-2")}>
                      <span className="size-1 shrink-0 translate-y-[-3px] rounded-full bg-current opacity-60" aria-hidden />
                      {s.name}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted">Liste des spécialités à vérifier</p>
              )}
            </section>

            <dl className="grid grid-cols-2 overflow-hidden rounded-xl border border-border">
              <div className="p-3">
                <dt className="text-xs text-muted">Admission après BUT</dt>
                <dd className="mt-1 text-sm text-text">{adm.text}</dd>
                <dd className="mt-2">
                  <StatusBadge status={adm.status} />
                </dd>
              </div>
              <div className="border-l border-border p-3">
                <dt className="text-xs text-muted">Coût annuel</dt>
                <dd className="tabular mt-1 text-sm text-text">{hasValue(school.tuition) ? school.tuition.value.label : "À vérifier"}</dd>
                <dd className="mt-2">
                  <StatusBadge status={school.tuition.status} />
                </dd>
              </div>
            </dl>

            <section className="border-t border-border pt-4">
              <h3 className="mb-2 text-sm text-text-2">Ce qui fait monter le score</h3>
              {reasons.length ? (
                <ul className="space-y-1 text-sm text-text-2">
                  {reasons.map((r) => (
                    <li key={r.text} className="flex gap-2">
                      <span className="w-3 shrink-0 font-mono text-muted">+</span>
                      {r.text}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted">Peu de données disponibles pour cette école</p>
              )}
            </section>
          </div>
        </div>
      </article>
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
      setTimeout(() => setFlash(null), 1400);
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

  return (
    <div className="flex flex-col items-center">
      <div className="relative h-[calc(100dvh-18rem)] max-h-[640px] min-h-[360px] w-full max-w-md lg:h-[min(70dvh,640px)]">
        {next && (
          <div className="absolute inset-x-4 inset-y-0 translate-y-2 rounded-2xl border border-border bg-surface/70" aria-hidden />
        )}
        {top ? (
          <SwipeCard key={top.id} ref={topRef} school={top} score={scores[top.id]} highlight={highlight} onDecide={decide} />
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-2xl border border-border bg-surface p-8 text-center">
            <Check className="size-6 text-muted" strokeWidth={1.5} />
            <h3 className="text-lg font-medium">Toutes les écoles ont été vues</h3>
            <p className="max-w-xs text-sm text-text-2">
              Vos choix sont dans <Link className="text-accent underline underline-offset-4" href="/favoris">Favoris</Link>. Pour revoir les
              cartes, réinitialisez le swipe dans <Link className="text-accent underline underline-offset-4" href="/profil">Profil</Link>
            </p>
          </div>
        )}
      </div>

      <div className="mt-4 h-5 text-sm text-text-2" aria-live="polite">
        {flash === "like" ? "Ajoutée aux favoris" : flash === "dislike" ? "Écartée" : ""}
      </div>

      <div className="mt-2 flex items-center gap-4">
        <ActionBtn label="Annuler la dernière décision" onClick={onUndo} disabled={!canUndo} className="size-12">
          <RotateCcw className="size-[18px]" strokeWidth={1.5} />
        </ActionBtn>
        <ActionBtn label="Rejeter" onClick={() => topRef.current?.swipe("left")} disabled={!top} className="size-14">
          <X className="size-6" strokeWidth={1.5} />
        </ActionBtn>
        <ActionBtn label="Voir la fiche détaillée" onClick={() => top && router.push(`/ecole/${top.id}`)} disabled={!top} className="size-12">
          <Info className="size-[18px]" strokeWidth={1.5} />
        </ActionBtn>
        <ActionBtn
          label="J'aime"
          onClick={() => topRef.current?.swipe("right")}
          disabled={!top}
          className="size-14 border-transparent bg-accent text-accent-ink hover:bg-[color-mix(in_oklab,var(--accent)_88%,var(--text))]"
        >
          <Heart className="size-6" strokeWidth={1.5} />
        </ActionBtn>
      </div>

      <p className="mt-4 hidden items-center gap-3 text-xs text-muted sm:flex">
        <Kbd>←</Kbd> rejeter <Kbd>→</Kbd> aimer <Kbd>↑</Kbd> fiche <Kbd>Z</Kbd> annuler
      </p>
    </div>
  );
}

function Kbd({ children }: { children: React.ReactNode }) {
  return <kbd className="inline-flex h-5 min-w-5 items-center justify-center rounded border border-border bg-surface-2 px-1 font-mono text-[11px] text-text-2">{children}</kbd>;
}

function ActionBtn({ children, className, label, ...p }: React.ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      aria-label={label}
      title={label}
      className={cn(
        "flex cursor-pointer items-center justify-center rounded-full border border-border bg-surface text-text-2 transition-[background-color,color,transform] duration-150 ease-out hover:bg-surface-2 hover:text-text active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-40",
        className,
      )}
      {...p}
    >
      {children}
    </button>
  );
}
