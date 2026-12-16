// Point d'entrée de Mission Control (artifact en deux fichiers : index.html + atom.js).
import { useSyncExternalStore } from "react";
import { createRoot } from "react-dom/client";
import CandidaturesPage from "@/app/candidatures/page";
import ComparateurPage from "@/app/comparateur/page";
import { SchoolView } from "@/app/ecole/[id]/school-view";
import AnnuairePage from "@/app/annuaire/page";
import ExplorerPage from "@/app/explorer/page";
import FavorisPage from "@/app/favoris/page";
import DiscoverPage from "@/app/page";
import ProfilPage from "@/app/profil/page";
import { Hydrated } from "@/components/hydrated";
import { getRoute, subscribeRoute } from "../standalone/router";
import { MissionHome } from "./home";
import { MissionShell } from "./shell";
import { StageBoard, StageLetters, StageList, StageProfilPage, StageResearch } from "./stage-space";

function Page() {
  const { path, search } = useSyncExternalStore(subscribeRoute, getRoute, getRoute);
  const key = path + "?" + search;
  if (path === "/accueil") return <MissionHome />;
  const S = { "/stage": StageBoard, "/stage-liste": StageList, "/stage-recherche": StageResearch, "/stage-lettres": StageLetters, "/stage-profil": StageProfilPage }[path];
  if (S) return <S />;
  if (path.startsWith("/ecole/"))
    return (
      <Hydrated key={key}>
        <SchoolView id={decodeURIComponent(path.slice(7))} />
      </Hydrated>
    );
  const C =
    { "/explorer": ExplorerPage, "/annuaire": AnnuairePage, "/favoris": FavorisPage, "/candidatures": CandidaturesPage, "/comparateur": ComparateurPage, "/profil": ProfilPage }[path] ?? DiscoverPage;
  return <C key={key} />;
}

createRoot(document.getElementById("root")!).render(
  <MissionShell>
    <Page />
  </MissionShell>,
);
