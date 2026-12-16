// Routage par ancre (#explorer, #ecole-<id>…) pour la version autonome en un seul fichier HTML.
// Correspondance chemin Next.js ⇄ ancre.

export interface Route {
  path: string;
  search: string;
}

const PAGES = new Set(["explorer", "annuaire", "favoris", "candidatures", "comparateur", "profil"]);

// Version Mission Control (build mission) : accueil et espace stage en plus.
declare const __MISSION__: boolean | undefined;
const MISSION = typeof __MISSION__ !== "undefined" && __MISSION__;
if (MISSION) ["accueil", "stage", "stage-liste", "stage-recherche", "stage-lettres", "stage-profil"].forEach((p) => PAGES.add(p));

/** Ancre → route ; null si l'ancre n'est pas une page (ex. #admission dans une fiche). */
export function routeFromHash(hash: string): Route | null {
  const h = decodeURIComponent(hash.replace(/^#/, ""));
  if (!h) return { path: MISSION ? "/accueil" : "/", search: "" };
  if (h === "decouvrir") return { path: "/", search: "" };
  if (h.startsWith("ecole-")) return { path: "/ecole/" + h.slice(6), search: "" };
  if (h.startsWith("suivi-")) return { path: "/candidatures", search: "ecole=" + h.slice(6) };
  if (MISSION && h.startsWith("piste-")) return { path: "/stage", search: "piste=" + h.slice(6) };
  if (MISSION && h.startsWith("lettre-")) return { path: "/stage-lettres", search: "piste=" + h.slice(7) };
  if (PAGES.has(h)) return { path: "/" + h, search: "" };
  return null;
}

export function hashFromHref(href: string): string {
  if (href.startsWith("#") || /^[a-z]+:/i.test(href)) return href;
  const [p, q = ""] = href.split("?");
  const sp = new URLSearchParams(q);
  if (p === "/" || p === "") return "#decouvrir";
  if (p.startsWith("/ecole/")) return "#ecole-" + p.slice(7);
  if (p === "/candidatures" && sp.get("ecole")) return "#suivi-" + sp.get("ecole");
  if (p === "/stage" && sp.get("piste")) return "#piste-" + sp.get("piste");
  if (p === "/stage-lettres" && sp.get("piste")) return "#lettre-" + sp.get("piste");
  return "#" + p.replace(/^\//, "");
}

// ── Petit store de la route courante ──
let current: Route = (typeof location !== "undefined" && routeFromHash(location.hash)) || { path: MISSION ? "/accueil" : "/", search: "" };
const listeners = new Set<() => void>();

if (typeof window !== "undefined") {
  window.addEventListener("hashchange", () => {
    const r = routeFromHash(location.hash);
    if (!r) return; // ancre interne à la page : on reste sur la même route
    if (r.path === current.path && r.search === current.search) return;
    current = r;
    window.scrollTo(0, 0);
    listeners.forEach((l) => l());
  });
}

export function getRoute() {
  return current;
}

export function subscribeRoute(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function navigate(href: string) {
  location.hash = hashFromHref(href);
}
