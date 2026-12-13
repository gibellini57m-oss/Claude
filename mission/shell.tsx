// Coque de Mission Control : navigation commune aux trois espaces.
import { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, Briefcase, Columns3, Compass, Gauge, Heart, Layers, ListChecks, Moon, Sun, User } from "lucide-react";
import { Toaster } from "@/components/toaster";
import { useHydrated } from "@/lib/hooks";
import { useApp } from "@/lib/store";
import { cn } from "@/lib/utils";
import { STAGE_URL } from "./home";

type Item = { href: string; label: string; short?: string; icon: React.ComponentType<{ className?: string; strokeWidth?: number }> };

const MAIN: Item[] = [
  { href: "/accueil", label: "Accueil", icon: Gauge },
  { href: "/stage", label: "Recherche de stage", short: "Stage", icon: Briefcase },
];
const SCHOOLS: Item[] = [
  { href: "/", label: "Découvrir", icon: Layers },
  { href: "/explorer", label: "Explorer", icon: Compass },
  { href: "/favoris", label: "Favoris", icon: Heart },
  { href: "/candidatures", label: "Candidatures", icon: ListChecks },
  { href: "/comparateur", label: "Comparateur", icon: Columns3 },
];
const SCHOOL_PATHS = ["/", "/explorer", "/favoris", "/candidatures", "/comparateur"];

export function AtomMark({ className }: { className?: string }) {
  return (
    <svg viewBox="-12 -12 24 24" className={className} aria-hidden>
      <g fill="none" stroke="currentColor" strokeWidth="1.1">
        <ellipse rx="10" ry="3.8" transform="rotate(30)" />
        <ellipse rx="10" ry="3.8" transform="rotate(-30)" />
        <ellipse rx="10" ry="3.8" transform="rotate(90)" />
      </g>
      <circle r="2" fill="currentColor" />
    </svg>
  );
}

function NavLink({ it, on, count }: { it: Item; on: boolean; count?: number }) {
  return (
    <Link
      href={it.href}
      aria-current={on ? "page" : undefined}
      className={cn(
        "flex h-9 items-center gap-3 rounded-lg px-3 text-[14px] transition-colors duration-150 ease-out",
        on ? "bg-surface-2 text-text shadow-[inset_0_0_0_1px_var(--border)]" : "text-text-2 hover:bg-surface-2/60 hover:text-text",
      )}
    >
      <it.icon className={cn("size-[17px] shrink-0", on ? "text-accent" : "text-muted")} strokeWidth={1.6} />
      <span className="flex-1 truncate">{it.label}</span>
      {count ? <span className="tabular text-[12px] text-muted">{count}</span> : null}
    </Link>
  );
}

export function MissionShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const hydrated = useHydrated();
  const theme = useApp((s) => s.theme);
  const setTheme = useApp((s) => s.setTheme);
  const favCount = useApp((s) => Object.keys(s.applications).length);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);

  const isActive = (href: string) => (href === "/" ? path === "/" || path.startsWith("/ecole/") : path === href);

  return (
    <div className="flex min-h-dvh">
      <aside className="sticky top-0 hidden h-dvh w-[248px] shrink-0 flex-col border-r border-border bg-surface/60 px-3 py-5 backdrop-blur lg:flex">
        <Link href="/accueil" className="mb-7 flex items-center gap-2.5 px-3">
          <AtomMark className="size-6 text-accent" />
          <span className="text-[15px] font-medium tracking-[-0.01em]">Mission Control</span>
        </Link>
        <nav className="flex flex-1 flex-col gap-0.5" aria-label="Navigation principale">
          {MAIN.map((it) => (
            <NavLink key={it.href} it={it} on={isActive(it.href)} />
          ))}
          <div className="mt-5 mb-1.5 px-3 text-[12px] text-muted">Écoles d&apos;ingénieurs</div>
          {SCHOOLS.map((it) => (
            <NavLink key={it.href} it={it} on={isActive(it.href)} count={it.href === "/favoris" && hydrated ? favCount : undefined} />
          ))}
          <div className="mt-5 mb-1.5 px-3 text-[12px] text-muted">Raccourci</div>
          <a href={STAGE_URL} target="_blank" rel="noopener" className="flex h-9 items-center gap-3 rounded-lg px-3 text-[14px] text-text-2 transition-colors duration-150 hover:bg-surface-2/60 hover:text-text">
            <ArrowUpRight className="size-[17px] text-muted" strokeWidth={1.6} />
            <span className="truncate">Application de stage actuelle</span>
          </a>
        </nav>
        <div className="flex flex-col gap-0.5 border-t border-border pt-3">
          <NavLink it={{ href: "/profil", label: "Profil et réglages", icon: User }} on={isActive("/profil")} />
          <button
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            className="flex h-9 items-center gap-3 rounded-lg px-3 text-[14px] text-text-2 transition-colors duration-150 hover:bg-surface-2/60 hover:text-text"
          >
            {theme === "dark" ? <Sun className="size-[17px] text-muted" strokeWidth={1.6} /> : <Moon className="size-[17px] text-muted" strokeWidth={1.6} />}
            Thème {theme === "dark" ? "clair" : "sombre"}
          </button>
        </div>
      </aside>

      <main className="min-w-0 flex-1 pb-24 lg:pb-0">
        <div className="flex items-center gap-2.5 border-b border-border px-4 py-3 lg:hidden">
          <AtomMark className="size-5 text-accent" />
          <span className="text-[15px] font-medium">Mission Control</span>
        </div>
        {children}
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-bg/90 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden" aria-label="Navigation principale">
        <div className="grid grid-cols-5">
          {[
            { href: "/accueil", label: "Accueil", icon: Gauge, on: path === "/accueil" },
            { href: "/stage", label: "Stage", icon: Briefcase, on: path === "/stage" },
            { href: "/", label: "Écoles", icon: Layers, on: SCHOOL_PATHS.includes(path) && path !== "/favoris" },
            { href: "/favoris", label: "Favoris", icon: Heart, on: path === "/favoris" },
            { href: "/profil", label: "Profil", icon: User, on: path === "/profil" },
          ].map((it) => (
            <Link key={it.href} href={it.href} aria-current={it.on ? "page" : undefined} className={cn("flex flex-col items-center gap-1 py-2.5 text-[11.5px]", it.on ? "text-text" : "text-muted")}>
              <it.icon className={cn("size-5", it.on && "text-accent")} strokeWidth={1.6} />
              {it.label}
            </Link>
          ))}
        </div>
      </nav>
      <Toaster />
    </div>
  );
}
