// Conteneur de la scène 3D : affiche d'abord un atome dessiné (SVG),
// charge atom.js en différé, puis fond la scène WebGL par-dessus.
// Le dessin reste seul si WebGL est indisponible ou si le script ne se charge pas.
import { useEffect, useRef, useState } from "react";
import { useApp } from "@/lib/store";
import type { AtomOptions } from "./atom";

type Mount = (c: HTMLCanvasElement, o: AtomOptions) => () => void;
let loading: Promise<Mount> | null = null;

function loadAtom(): Promise<Mount> {
  const w = window as unknown as { __mountAtom?: Mount };
  if (w.__mountAtom) return Promise.resolve(w.__mountAtom);
  loading ??= new Promise((ok, ko) => {
    const s = document.createElement("script");
    s.src = "atom.js";
    s.async = true;
    s.onload = () => (w.__mountAtom ? ok(w.__mountAtom) : ko(new Error("atom")));
    s.onerror = ko;
    document.head.appendChild(s);
  });
  return loading;
}

function hasWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

function css(name: string) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

export function AtomStage({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const theme = useApp((s) => s.theme);
  const [readyFor, setReadyFor] = useState<string | null>(null);
  const ready = readyFor === theme;

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || !hasWebGL()) return;
    let dispose: (() => void) | undefined;
    let alive = true;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    // Laisse le reste de l'accueil s'afficher avant de charger la 3D.
    const idle = (cb: () => void) => ("requestIdleCallback" in window ? (window as Window & typeof globalThis).requestIdleCallback(cb, { timeout: 600 }) : setTimeout(cb, 120));
    idle(() => {
      loadAtom()
        .then((mount) => {
          if (!alive) return;
          dispose = mount(canvas, {
            reduced,
            palette: { ink: css("--atom-ink"), neutron: css("--atom-neutron"), accent: css("--accent"), violet: css("--violet"), light: theme === "light" },
            onReady: () => alive && setReadyFor(theme),
          });
        })
        .catch(() => {});
    });
    return () => {
      alive = false;
      dispose?.();
    };
  }, [theme]);

  return (
    <div className={className}>
      <AtomDrawing className={`absolute inset-0 m-auto h-[78%] w-[78%] transition-opacity duration-700 ease-out ${ready ? "opacity-0" : "opacity-100"}`} />
      <canvas ref={ref} aria-hidden className={`absolute inset-0 size-full transition-[opacity,transform] duration-1000 ease-out ${ready ? "scale-100 opacity-100" : "scale-[0.96] opacity-0"}`} />
    </div>
  );
}

/** Atome dessiné : affiché pendant le chargement et sans WebGL. */
function AtomDrawing({ className }: { className?: string }) {
  return (
    <svg viewBox="-150 -150 300 300" className={className} aria-hidden>
      <g fill="none" stroke="var(--atom-ink)" strokeOpacity=".28" strokeWidth="1">
        <ellipse rx="128" ry="50" transform="rotate(30)" />
        <ellipse rx="128" ry="50" transform="rotate(-35)" />
        <ellipse rx="108" ry="108" transform="scale(1 .38) rotate(0)" />
      </g>
      <g>
        {[
          [-12, -8, 1],
          [10, -12, 0],
          [14, 8, 1],
          [-6, 12, 0],
          [0, 0, 1],
          [-16, 6, 0],
          [4, -20, 1],
        ].map(([x, y, p], i) => (
          <circle key={i} cx={x} cy={y} r="11" fill={p ? "var(--atom-ink)" : "var(--atom-neutron)"} />
        ))}
      </g>
      <g fill="var(--accent)">
        <circle cx="110" cy="64" r="4" />
        <circle cx="-104" cy="72" r="4" />
        <circle cx="20" cy="-40" r="4" />
      </g>
    </svg>
  );
}
