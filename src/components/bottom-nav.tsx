import { getSessionUser } from "@/lib/session";

import { BottomNavLinks, type NavItem } from "./bottom-nav-links";

// Les onglets de la maquette, selon le rôle (EF-03). Le libellé n'est pas affiché mais nomme le lien.
export const PLAYER_ITEMS: NavItem[] = [
  { href: "/accueil", label: "Accueil", icon: "home" },
  { href: "/stats", label: "Stats", icon: "stats" },
  { href: "/calendrier", label: "Agenda", icon: "calendar" },
  { href: "/equipe", label: "Équipe", icon: "team" },
  { href: "/conseils", label: "Conseils", icon: "tips" },
];
export const COACH_ITEMS: NavItem[] = [
  { href: "/accueil", label: "Équipe", icon: "team" },
  { href: "/calendrier", label: "Agenda", icon: "calendar" },
  { href: "/stats/equipe", label: "Stats", icon: "stats" },
  { href: "/systemes", label: "Jeu", icon: "systems" },
];

// Barre du bas, fixée. Lit le profil : à placer dans un <Suspense>.
export async function BottomNav() {
  const user = await getSessionUser();
  if (!user) return null;
  return <BottomNavLinks items={user.role === "COACH" ? COACH_ITEMS : PLAYER_ITEMS} />;
}
