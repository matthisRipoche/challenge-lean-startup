"use client";

import { usePathname } from "next/navigation";
import Script from "next/script";
import { useEffect } from "react";

import { cleanPath, createSendFilter, type Payload } from "@/lib/analytics";

declare global {
  interface Window {
    umami?: { track: (name: string, data?: Record<string, string>) => void };
    luciddBeforeSend?: (type: string, payload: Payload) => Payload | false;
  }
}

// Défini dès le chargement du module, donc avant le script Umami et sa première page vue.
if (typeof window !== "undefined") {
  const [navigation] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
  const filter = createSendFilter(navigation?.type === "reload");
  window.luciddBeforeSend = (_type, payload) => filter(payload);
}

function track(name: string, pathname: string) {
  const page = cleanPath(pathname);
  if (page !== null) window.umami?.track(name, { page });
}

// Umami compte seul les pages ouvertes. On ajoute les clics (attribut data-track) et les fermetures.
export function Analytics() {
  const pathname = usePathname();

  useEffect(() => {
    // Pas d'attribut data-umami-event : sur un lien, Umami rechargerait toute la page.
    const onClick = (event: MouseEvent) => {
      const name = (event.target as Element).closest<HTMLElement>("[data-track]")?.dataset.track;
      if (name) track(name, window.location.pathname);
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  useEffect(() => {
    // Appli mise en arrière-plan ou fermée, puis rouverte.
    const onVisibility = () => track(document.visibilityState === "hidden" ? "page-fermee" : "page-rouverte", pathname);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      // Changement de page dans l'appli.
      if (window.location.pathname !== pathname) track("page-fermee", pathname);
    };
  }, [pathname]);

  // Mesure d'audience Umami Cloud : sans cookie, uniquement sur le domaine de la démo.
  return (
    <Script
      defer
      src="https://cloud.umami.is/script.js"
      data-website-id="ef43865a-de2e-49e7-a04a-f3c1a710e9cb"
      data-before-send="luciddBeforeSend"
      data-domains="app.lucidd.matthisripoche.com"
    />
  );
}
