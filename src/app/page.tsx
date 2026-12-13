"use client";

import { Hydrated } from "@/components/hydrated";
import { useMemo, useState } from "react";
import { SwipeDeck } from "@/components/swipe-deck";
import { useSchools, useScores } from "@/lib/hooks";
import { useApp } from "@/lib/store";

function DiscoverPage() {
  const schools = useSchools();
  const scores = useScores();
  const decisions = useApp((s) => s.decisions);
  const decide = useApp((s) => s.decide);
  const undo = useApp((s) => s.undo);
  const undoStack = useApp((s) => s.undoStack);
  const profile = useApp((s) => s.profile);
  const [front, setFront] = useState<string | null>(null);

  const highlight = useMemo(() => new Set<string>([...profile.priority1, ...profile.priority2]), [profile]);

  // File d'attente : écoles jamais traitées, triées par compatibilité.
  // Après une annulation, l'école restaurée revient en premier.
  const queue = useMemo(() => {
    const q = schools.filter((s) => !decisions[s.id]).sort((a, b) => scores[b.id].total - scores[a.id].total);
    if (front) {
      const i = q.findIndex((s) => s.id === front);
      if (i > 0) q.unshift(...q.splice(i, 1));
    }
    return q;
  }, [schools, decisions, scores, front]);

  const seen = schools.length - queue.length;

  return (
    <div>
      <div className="mb-6 flex items-end justify-between gap-3 border-b border-border pb-6 lg:mb-8">
        <div>
          <p className="mb-3 font-mono text-[12px] text-accent">Écoles d&apos;ingénieurs · découverte</p>
          <h1 className="text-[36px] leading-[1.02] font-light tracking-[-0.03em] sm:text-[52px]">Découvrir</h1>
        </div>
        <p className="tabular pb-1.5 font-mono text-xs text-muted">
          {queue.length} à découvrir · {seen} traitée{seen > 1 ? "s" : ""}
        </p>
      </div>
      <SwipeDeck
        queue={queue}
        scores={scores}
        highlight={highlight}
        canUndo={undoStack.length > 0}
        onDecide={(id, d) => {
          setFront(null);
          decide(id, d);
        }}
        onUndo={() => {
          const id = undo();
          if (id) setFront(id);
        }}
      />
    </div>
  );
}

export default function Page() {
  return (
    <Hydrated>
      <DiscoverPage />
    </Hydrated>
  );
}
