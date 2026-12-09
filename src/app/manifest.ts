import type { MetadataRoute } from "next";

// PWA installable : mobile d'abord, en plein écran. Couleurs de la charte LUCIDD.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Lucidd",
    short_name: "Lucidd",
    description: "100 % des performances commencent dans la tête.",
    lang: "fr",
    start_url: "/accueil",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#1D1D1B",
    theme_color: "#7F3CEE",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      // Le symbole tient dans la zone sûre : la même image sert au format maskable.
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
