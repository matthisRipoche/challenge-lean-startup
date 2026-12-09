import { getSessionUser } from "@/lib/session";

import { BottomNavLinks, type NavItem } from "./bottom-nav-links";

// Écrans qui existent aujourd'hui, selon le rôle (EF-03). Les autres arrivent avec leurs tranches.
export const PLAYER_ITEMS: NavItem[] = [
  { href: "/accueil", label: "Accueil", icon: "home" },
  { href: "/ressenti", label: "Ressenti", icon: "feeling" },
  { href: "/stats", label: "Stats", icon: "stats" },
  { href: "/calendrier", label: "Calendrier", icon: "calendar" },
  { href: "/reglages", label: "Réglages", icon: "settings" },
  { href: "/ressources", label: "Aide", icon: "help" },
];
export const COACH_ITEMS: NavItem[] = [
  { href: "/accueil", label: "Accueil", icon: "home" },
  { href: "/sante", label: "Santé", icon: "health" },
  { href: "/calendrier", label: "Calendrier", icon: "calendar" },
  { href: "/stats/equipe", label: "Stats", icon: "stats" },
  { href: "/systemes", label: "Systèmes", icon: "systems" },
  { href: "/ressources", label: "Aide", icon: "help" },
];

// Barre du bas, fixée. Lit le profil : à placer dans un <Suspense>.
export async function BottomNav() {
  const user = await getSessionUser();
  if (!user) return null;
  return <BottomNavLinks items={user.role === "COACH" ? COACH_ITEMS : PLAYER_ITEMS} />;
}
