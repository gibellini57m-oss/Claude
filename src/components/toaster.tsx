"use client";

import { useEffect, useState } from "react";
import { TOAST_EVENT } from "@/lib/notify";

export function Toaster() {
  const [items, setItems] = useState<{ id: number; text: string }[]>([]);
  useEffect(() => {
    const on = (e: Event) => {
      const id = Date.now() + Math.random();
      setItems((l) => [...l, { id, text: (e as CustomEvent<string>).detail }]);
      setTimeout(() => setItems((l) => l.filter((x) => x.id !== id)), 4500);
    };
    window.addEventListener(TOAST_EVENT, on);
    return () => window.removeEventListener(TOAST_EVENT, on);
  }, []);
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-24 z-50 flex flex-col items-center gap-2 px-4 lg:bottom-6" role="status" aria-live="polite">
      {items.map((t) => (
        <div key={t.id} className="max-w-md rounded-xl border border-border bg-surface px-4 py-2.5 text-sm shadow-2xl shadow-black/40">
          {t.text}
        </div>
      ))}
    </div>
  );
}
