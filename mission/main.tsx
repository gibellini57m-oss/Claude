// Point d'entrée de Mission Control (artifact en deux fichiers : index.html + atom.js).
import { useSyncExternalStore } from "react";
import { createRoot } from "react-dom/client";
import { ArrowUpRight, Briefcase } from "lucide-react";
import CandidaturesPage from "@/app/candidatures/page";
import ComparateurPage from "@/app/comparateur/page";
import { SchoolView } from "@/app/ecole/[id]/school-view";
import ExplorerPage from "@/app/explorer/page";
import FavorisPage from "@/app/favoris/page";
import DiscoverPage from "@/app/page";
import ProfilPage from "@/app/profil/page";
import { Hydrated } from "@/components/hydrated";
import { getRoute, subscribeRoute } from "../standalone/router";
import { Panel } from "./ds";
import { MissionHome, STAGE_URL } from "./home";
import { MissionShell } from "./shell";

function StageSpace() {
  return (
    <div className="mx-auto max-w-[880px] px-4 pt-8 pb-10 sm:px-6 lg:px-10">
      <Panel className="p-6 sm:p-8">
        <span className="flex size-10 items-center justify-center rounded-xl bg-violet/14 text-violet">
          <Briefcase className="size-5" strokeWidth={1.6} />
        </span>
        <h1 className="mt-5 text-[30px] leading-tight font-medium tracking-[-0.02em]">Recherche de stage</h1>
        <p className="mt-3 max-w-[58ch] text-[15px] leading-relaxed text-text-2">
          Cet espace sera reconstruit dans ce design à la prochaine étape, avec toutes les fonctions actuelles : tableau des candidatures, liste filtrable, fiches, relances,
          lettres de motivation et recherche de pistes. En attendant, vos données et vos outils restent dans l&apos;application de stage actuelle.
        </p>
        <a
          href={STAGE_URL}
          target="_blank"
          rel="noopener"
          className="mt-6 inline-flex h-10 items-center gap-2 rounded-lg bg-accent px-4 text-[14px] font-medium text-accent-ink transition-transform duration-150 ease-out active:scale-[0.98]"
        >
          Ouvrir l&apos;application de stage <ArrowUpRight className="size-4" />
        </a>
      </Panel>
    </div>
  );
}

function Page() {
  const { path, search } = useSyncExternalStore(subscribeRoute, getRoute, getRoute);
  const key = path + "?" + search;
  if (path === "/accueil") return <MissionHome />;
  if (path === "/stage") return <StageSpace />;
  if (path.startsWith("/ecole/"))
    return (
      <Hydrated key={key}>
        <SchoolView id={decodeURIComponent(path.slice(7))} />
      </Hydrated>
    );
  const C =
    { "/explorer": ExplorerPage, "/favoris": FavorisPage, "/candidatures": CandidaturesPage, "/comparateur": ComparateurPage, "/profil": ProfilPage }[path] ?? DiscoverPage;
  return <C key={key} />;
}

createRoot(document.getElementById("root")!).render(
  <MissionShell>
    <Page />
  </MissionShell>,
);
