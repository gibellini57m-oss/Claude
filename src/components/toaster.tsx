"use client";

import { useEffect, useState } from "react";
import { TOAST_EVENT, type ToastDetail } from "@/lib/notify";

export function Toaster() {
  const [items, setItems] = useState<({ id: number } & ToastDetail)[]>([]);
  useEffect(() => {
    const on = (e: Event) => {
      const id = Date.now() + Math.random();
      const d = (e as CustomEvent<ToastDetail | string>).detail;
      const t = typeof d === "string" ? { text: d } : d;
      setItems((l) => [...l, { id, ...t }]);
      setTimeout(() => setItems((l) => l.filter((x) => x.id !== id)), t.undo ? 6000 : 4500);
    };
    window.addEventListener(TOAST_EVENT, on);
    return () => window.removeEventListener(TOAST_EVENT, on);
  }, []);
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-24 z-50 flex flex-col items-center gap-2 px-4 lg:bottom-6" role="status" aria-live="polite">
      {items.map((t) => (
        <div key={t.id} className="flex max-w-md items-center gap-4 rounded-xl border border-border bg-surface px-4 py-2.5 text-sm shadow-2xl shadow-black/40">
          <span>{t.text}</span>
          {t.undo && (
            <button
              className="pointer-events-auto shrink-0 font-medium text-accent hover:underline"
              onClick={() => {
                t.undo!();
                setItems((l) => l.filter((x) => x.id !== t.id));
              }}
            >
              Annuler
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
