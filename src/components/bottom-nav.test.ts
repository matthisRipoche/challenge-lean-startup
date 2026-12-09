// Barre du bas : les onglets de la maquette, par rôle (EF-03).
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/session", () => ({ getSessionUser: vi.fn() }));

import { COACH_ITEMS, PLAYER_ITEMS } from "@/components/bottom-nav";

describe.each([
  ["joueur", PLAYER_ITEMS],
  ["coach", COACH_ITEMS],
])("barre du %s", (_role, items) => {
  it("href uniques, 5 entrées au plus, chacune avec un nom pour les lecteurs d'écran", () => {
    expect(new Set(items.map((i) => i.href)).size).toBe(items.length);
    expect(items.length).toBeLessThanOrEqual(5);
    for (const i of items) expect(i.label).not.toBe("");
  });
});

it("joueur : Accueil, Stats, Agenda, Équipe, Conseils", () => {
  expect(PLAYER_ITEMS.map((i) => i.label)).toEqual(["Accueil", "Stats", "Agenda", "Équipe", "Conseils"]);
});

it("coach : les systèmes de jeu ont leur onglet, pas le ressenti (EF-64)", () => {
  expect(COACH_ITEMS.some((i) => i.href === "/systemes")).toBe(true);
  expect(COACH_ITEMS.some((i) => i.href.startsWith("/ressenti"))).toBe(false);
});
