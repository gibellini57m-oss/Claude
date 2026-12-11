"use client";

import { CalendarCheck, Columns3, Compass, Gauge, Heart, Layers, Moon, Sun, UserRound } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { useHydrated } from "@/lib/hooks";
import { useApp } from "@/lib/store";
import { cn } from "@/lib/utils";
import { CloudSync } from "./cloud-sync";
import { Toaster } from "./toaster";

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
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-border bg-surface px-4 py-6 lg:flex">
        <Link href="/" className="mb-8 flex items-center gap-3 px-2">
          <div className="flex size-8 items-center justify-center rounded-lg border border-border bg-surface-2 text-accent">
            <Gauge className="size-[18px]" strokeWidth={1.5} />
          </div>
          <div>
            <div className="text-[15px] font-medium leading-tight">Engineering Match</div>
            <div className="mt-1 font-mono text-xs text-muted">rentrée 2027</div>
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
                  "group flex h-9 items-center gap-3 rounded-lg px-3 text-sm transition-colors duration-150 ease-out",
                  active ? "bg-surface-2 text-text shadow-[inset_0_1px_0_rgb(255_255_255/0.06)]" : "text-text-2 hover:bg-surface-2 hover:text-text",
                )}
              >
                <Icon className={cn("size-[18px]", active ? "text-text" : "text-muted")} strokeWidth={1.5} />
                <span className="flex-1">{label}</span>
                {n > 0 && <span className="tabular font-mono text-xs text-muted">{n}</span>}
              </Link>
            );
          })}
        </nav>
        <div className="space-y-2">
          {hydrated && <CloudSync />}
          <button
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            className="flex h-9 w-full items-center gap-3 rounded-lg px-3 text-sm text-text-2 transition-colors duration-150 ease-out hover:bg-surface-2 hover:text-text"
          >
            {theme === "dark" ? <Sun className="size-[18px] text-muted" strokeWidth={1.5} /> : <Moon className="size-[18px] text-muted" strokeWidth={1.5} />}
            Thème {theme === "dark" ? "clair" : "sombre"}
          </button>
        </div>
      </aside>

      <main className="min-w-0 flex-1 pb-24 lg:pb-0">
        <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
          {children}
        </div>
      </main>

      <Toaster />

      {/* Barre inférieure — mobile */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden">
        <div className="grid grid-cols-6">
          {NAV.map(({ href, label, short, icon: Icon }) => {
            const active = isActive(path, href);
            const n = hydrated ? badge(href) : 0;
            return (
              <Link key={href} href={href} className={cn("relative flex flex-col items-center gap-1 py-2 text-[11px]", active ? "text-text" : "text-muted")}>
                <Icon className={cn("size-5", active && "text-accent")} strokeWidth={1.5} />
                <span className="truncate">{short ?? label}</span>
                {n > 0 && <span className="tabular absolute right-[24%] top-1 font-mono text-[11px] text-muted">{n}</span>}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
