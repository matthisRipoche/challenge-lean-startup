import type { Viewport } from "next";

// Écrans connectés : fond clair, la barre du système prend la même couleur que la page.
export const viewport: Viewport = { themeColor: "#F5F4F8" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
