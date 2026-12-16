// Coque de Mission Control : une barre de navigation de site, en haut,
// et un sous-menu propre à chaque espace (Stage, Écoles).
import { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Briefcase, GraduationCap, House, Moon, Settings2, Sun } from "lucide-react";
import { Toaster } from "@/components/toaster";
import { useHydrated } from "@/lib/hooks";
import { useApp } from "@/lib/store";
import { cn } from "@/lib/utils";

const STAGE_TABS = [
  { href: "/stage", label: "Tableau" },
  { href: "/stage-liste", label: "Liste" },
  { href: "/stage-recherche", label: "Recherche" },
  { href: "/stage-lettres", label: "Lettres" },
  { href: "/stage-profil", label: "Mon profil" },
];
const SCHOOL_TABS = [
  { href: "/", label: "Découvrir" },
  { href: "/explorer", label: "Explorer" },
  { href: "/annuaire", label: "Annuaire" },
  { href: "/favoris", label: "Favoris" },
  { href: "/candidatures", label: "Candidatures" },
  { href: "/comparateur", label: "Comparateur" },
];

export function spaceOf(path: string): "home" | "stage" | "ecoles" | "reglages" {
  if (path === "/accueil") return "home";
  if (path.startsWith("/stage")) return "stage";
  if (path === "/profil") return "reglages";
  return "ecoles";
}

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

function TopLink({ href, on, children }: { href: string; on: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={on ? "page" : undefined}
      className={cn("relative px-3 py-2 text-[14px] transition-colors duration-150", on ? "text-text" : "text-text-2 hover:text-text")}
    >
      {children}
      <span className={cn("absolute inset-x-3 -bottom-px h-px origin-left bg-accent transition-transform duration-300 ease-out", on ? "scale-x-100" : "scale-x-0")} />
    </Link>
  );
}

export function MissionShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const hydrated = useHydrated();
  const theme = useApp((s) => s.theme);
  const setTheme = useApp((s) => s.setTheme);
  const favCount = useApp((s) => Object.keys(s.applications).length);
  const space = spaceOf(path);
  const home = space === "home";

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);

  const tabs = space === "stage" ? STAGE_TABS : space === "ecoles" ? SCHOOL_TABS : null;
  const tabOn = (href: string) => (href === "/" ? path === "/" || path.startsWith("/ecole/") : path === href);

  return (
    <div className="min-h-dvh">
      <header className={cn("z-40 w-full", home ? "absolute top-0" : "sticky top-0 border-b border-border bg-bg/80 backdrop-blur-md")}>
        <div className="mx-auto flex h-16 max-w-[1320px] items-center gap-6 px-4 sm:px-6 lg:px-10">
          <Link href="/accueil" className="flex items-center gap-2.5">
            <AtomMark className="size-[22px] text-accent" />
            <span className="text-[15px] font-medium tracking-[-0.01em]">Mission Control</span>
          </Link>
          <nav className="ml-4 hidden items-center md:flex" aria-label="Espaces">
            <TopLink href="/accueil" on={home}>
              Accueil
            </TopLink>
            <TopLink href="/stage" on={space === "stage"}>
              Recherche de stage
            </TopLink>
            <TopLink href="/" on={space === "ecoles"}>
              Écoles d&apos;ingénieurs
            </TopLink>
          </nav>
          <div className="ml-auto flex items-center gap-1">
            <Link
              href="/profil"
              aria-label="Réglages"
              aria-current={space === "reglages" ? "page" : undefined}
              className={cn("flex size-9 items-center justify-center rounded-full transition-colors duration-150 hover:bg-surface-2", space === "reglages" ? "text-accent" : "text-text-2")}
            >
              <Settings2 className="size-[18px]" strokeWidth={1.6} />
            </Link>
            <button
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              aria-label={theme === "dark" ? "Passer au thème clair" : "Passer au thème sombre"}
              className="flex size-9 items-center justify-center rounded-full text-text-2 transition-colors duration-150 hover:bg-surface-2"
            >
              {theme === "dark" ? <Sun className="size-[18px]" strokeWidth={1.6} /> : <Moon className="size-[18px]" strokeWidth={1.6} />}
            </button>
          </div>
        </div>
        {tabs && (
          <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-10">
            <nav className="-mx-1 flex gap-1 overflow-x-auto pb-px [scrollbar-width:none]" aria-label="Sous-menu">
              {tabs.map((t) => (
                <TopLink key={t.href} href={t.href} on={tabOn(t.href)}>
                  <span className="whitespace-nowrap">
                    {t.label}
                    {t.href === "/favoris" && hydrated && favCount ? <span className="mono ml-1.5 text-[12px] text-muted">{favCount}</span> : null}
                  </span>
                </TopLink>
              ))}
            </nav>
          </div>
        )}
      </header>

      {!home && <div aria-hidden className="mission-backdrop pointer-events-none fixed inset-0 z-0" />}
      <main className={cn("relative z-[1] pb-24 md:pb-0", !home && "mx-auto max-w-[1320px] px-4 pt-8 sm:px-6 lg:px-10 lg:pt-10")}>{children}</main>

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-bg/90 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden" aria-label="Espaces">
        <div className="grid grid-cols-4">
          {[
            { href: "/accueil", label: "Accueil", icon: House, on: home },
            { href: "/stage", label: "Stage", icon: Briefcase, on: space === "stage" },
            { href: "/", label: "Écoles", icon: GraduationCap, on: space === "ecoles" },
            { href: "/profil", label: "Réglages", icon: Settings2, on: space === "reglages" },
          ].map((it) => (
            <Link key={it.label} href={it.href} aria-current={it.on ? "page" : undefined} className={cn("flex flex-col items-center gap-1 py-2.5 text-[11.5px]", it.on ? "text-text" : "text-muted")}>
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
