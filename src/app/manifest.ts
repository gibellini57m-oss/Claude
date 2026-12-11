import type { MetadataRoute } from "next";

// Permet « Ajouter à l'écran d'accueil » : l'application s'ouvre en plein écran comme une app.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Engineering Match",
    short_name: "EngMatch",
    description: "Le Tinder des écoles d'ingénieurs — rentrée 2027",
    start_url: "/",
    display: "standalone",
    background_color: "#0b0d14",
    theme_color: "#0b0d14",
    lang: "fr",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }],
  };
}
