// Point d'entrée de la version autonome (un seul fichier HTML, sans serveur).
// Réutilise les vraies pages et composants de l'application Next.js.
import { useSyncExternalStore } from "react";
import { createRoot } from "react-dom/client";
import CandidaturesPage from "@/app/candidatures/page";
import ComparateurPage from "@/app/comparateur/page";
import { SchoolView } from "@/app/ecole/[id]/school-view";
import ExplorerPage from "@/app/explorer/page";
import FavorisPage from "@/app/favoris/page";
import DiscoverPage from "@/app/page";
import ProfilPage from "@/app/profil/page";
import { AppShell } from "@/components/app-shell";
import { SyncProvider } from "@/components/cloud-sync";
import { Hydrated } from "@/components/hydrated";
import { getRoute, subscribeRoute } from "./router";

function Page() {
  const { path, search } = useSyncExternalStore(subscribeRoute, getRoute, getRoute);
  const key = path + "?" + search;
  if (path.startsWith("/ecole/"))
    return (
      <Hydrated key={key}>
        <SchoolView id={decodeURIComponent(path.slice(7))} />
      </Hydrated>
    );
  const C =
    {
      "/explorer": ExplorerPage,
      "/favoris": FavorisPage,
      "/candidatures": CandidaturesPage,
      "/comparateur": ComparateurPage,
      "/profil": ProfilPage,
    }[path] ?? DiscoverPage;
  return <C key={key} />;
}

createRoot(document.getElementById("root")!).render(
  <SyncProvider>
    <AppShell>
      <Page />
    </AppShell>
  </SyncProvider>,
);
