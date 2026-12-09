// Barre du bas : entrée « Aide » vers les ressources, pour les deux rôles (EF-82).
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/session", () => ({ getSessionUser: vi.fn() }));

import { COACH_ITEMS, PLAYER_ITEMS } from "@/components/bottom-nav";

describe.each([
  ["joueur", PLAYER_ITEMS],
  ["coach", COACH_ITEMS],
])("barre du %s", (_role, items) => {
  it("contient l'entrée Aide vers /ressources", () => {
    expect(items).toContainEqual({ href: "/ressources", label: "Aide", icon: "help" });
  });
  it("href uniques, 6 entrées au plus, libellés de 10 caractères au plus", () => {
    expect(new Set(items.map((i) => i.href)).size).toBe(items.length);
    expect(items.length).toBeLessThanOrEqual(6);
    for (const i of items) expect(i.label.length).toBeLessThanOrEqual(10);
  });
});

it("le coach n'a pas d'entrée /ressenti", () => {
  expect(COACH_ITEMS.some((i) => i.href.startsWith("/ressenti"))).toBe(false);
});

it("le coach a l'entrée Systèmes, le joueur y accède par l'accueil (EF-64)", () => {
  expect(COACH_ITEMS).toContainEqual({ href: "/systemes", label: "Systèmes", icon: "systems" });
  expect(PLAYER_ITEMS.some((i) => i.href === "/systemes")).toBe(false);
});
