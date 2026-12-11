"use client";

import { CalendarCheck, Columns3, Compass, Heart, Layers, Moon, Sun, UserRound } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { useHydrated } from "@/lib/hooks";
import { useApp } from "@/lib/store";
import { cn } from "@/lib/utils";
import { CloudSync } from "./cloud-sync";

const NAV = [
  { href: "/", label: "Découvrir", icon: Layers },
  { href: "/explorer", label: "Explorer", icon: Compass },
  { href: "/favoris", label: "Favoris", icon: Heart },
  { href: "/candidatures", label: "Candidatures", short: "Suivi", icon: CalendarCheck },
  { href: "/comparateur", label: "Comparateur", short: "Comparer", icon: Columns3 },
  { href: "/profil", label: "Profil", icon: UserRound },
];

function isActive(path: string, href: string) {
  return href === "/" ? path === "/" : path.startsWith(href);
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const hydrated = useHydrated();
  const theme = useApp((s) => s.theme);
  const setTheme = useApp((s) => s.setTheme);
  const favCount = useApp((s) => Object.keys(s.applications).length);
  const compareCount = useApp((s) => s.compare.length);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);

  const badge = (href: string) => (href === "/favoris" ? favCount : href === "/comparateur" ? compareCount : 0);

  return (
    <div className="flex min-h-dvh">
      {/* Barre latérale — ordinateur */}
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-border bg-surface/60 px-4 py-6 backdrop-blur lg:flex">
        <Link href="/" className="mb-8 flex items-center gap-3 px-2">
          <div className="flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-accent to-accent-2 font-black text-white">
            EM
          </div>
          <div>
            <div className="text-sm font-semibold leading-tight">Engineering Match</div>
            <div className="text-[11px] text-muted">Rentrée 2027</div>
          </div>
        </Link>
        <nav className="flex flex-1 flex-col gap-1">
          {NAV.map(({ href, label, icon: Icon }) => {
            const active = isActive(path, href);
            const n = hydrated ? badge(href) : 0;
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors",
                  active ? "bg-accent/15 text-text" : "text-muted hover:bg-surface-2 hover:text-text",
                )}
              >
                <Icon className={cn("size-4.5", active && "text-accent")} />
                <span className="flex-1">{label}</span>
                {n > 0 && <span className="rounded-full bg-surface-2 px-2 text-[11px] text-muted">{n}</span>}
              </Link>
            );
          })}
        </nav>
        <div className="space-y-2">
          {hydrated && <CloudSync />}
          <button
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-muted hover:bg-surface-2 hover:text-text"
          >
            {theme === "dark" ? <Sun className="size-4.5" /> : <Moon className="size-4.5" />}
            Thème {theme === "dark" ? "clair" : "sombre"}
          </button>
        </div>
      </aside>

      <main className="min-w-0 flex-1 pb-24 lg:pb-0">
        <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
          {hydrated ? children : <div className="h-[60vh] animate-pulse rounded-2xl bg-surface" />}
        </div>
      </main>

      {/* Barre inférieure — mobile */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden">
        <div className="grid grid-cols-6">
          {NAV.map(({ href, label, short, icon: Icon }) => {
            const active = isActive(path, href);
            const n = hydrated ? badge(href) : 0;
            return (
              <Link key={href} href={href} className={cn("relative flex flex-col items-center gap-1 py-2.5 text-[10px]", active ? "text-accent" : "text-muted")}>
                <Icon className="size-5" />
                <span className="truncate">{short ?? label}</span>
                {n > 0 && (
                  <span className="absolute right-[22%] top-1.5 rounded-full bg-accent px-1.5 text-[9px] font-semibold text-white">{n}</span>
                )}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
