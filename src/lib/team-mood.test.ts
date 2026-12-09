import { describe, expect, it } from "vitest";

import { teamMood } from "@/lib/team-mood";

const NOW = new Date("2026-12-09T12:00:00Z");
const daysAgo = (d: number) => new Date(NOW.getTime() - d * 24 * 3600 * 1000);

describe("teamMood (RG-15)", () => {
  it("4 joueurs : null", () => {
    const f = ["a", "b", "c", "d"].map((playerId) => ({ playerId, createdAt: daysAgo(1), mood: 4 }));
    expect(teamMood(f, NOW)).toBeNull();
  });

  it("5 joueurs : moyenne arrondie à 1 décimale", () => {
    const moods = [1, 2, 2, 3, 4]; // 12 / 5 = 2,4
    const f = moods.map((mood, i) => ({ playerId: `p${i}`, createdAt: daysAgo(1), mood }));
    expect(teamMood(f, NOW)).toEqual({ average: 2.4, players: 5 });
    const g = [1, 1, 1, 1, 2].map((mood, i) => ({ playerId: `p${i}`, createdAt: daysAgo(1), mood })); // 1,2
    expect(teamMood(g, NOW)).toEqual({ average: 1.2, players: 5 });
    const h = [1, 1, 2, 2, 2].map((mood, i) => ({ playerId: `p${i}`, createdAt: daysAgo(1), mood })); // 1,6
    expect(teamMood(h, NOW)?.average).toBe(1.6);
  });

  it("un point par joueur : son dernier ressenti", () => {
    const f = [
      ...[1, 2, 3, 4].map((i) => ({ playerId: `p${i}`, createdAt: daysAgo(1), mood: 3 })),
      { playerId: "p5", createdAt: daysAgo(3), mood: 1 },
      { playerId: "p5", createdAt: daysAgo(1), mood: 5 },
    ];
    expect(teamMood(f, NOW)).toEqual({ average: 3.4, players: 5 });
  });

  it("deux ressentis d'un même joueur ne font pas 5 joueurs", () => {
    const f = [1, 2, 3, 4].flatMap((i) => [{ playerId: `p${i}`, createdAt: daysAgo(1), mood: 3 }]);
    f.push({ playerId: "p1", createdAt: daysAgo(2), mood: 3 });
    expect(teamMood(f, NOW)).toBeNull();
  });

  it("un ressenti de 8 jours est ignoré", () => {
    const f = [1, 2, 3, 4].map((i) => ({ playerId: `p${i}`, createdAt: daysAgo(1), mood: 3 }));
    f.push({ playerId: "p5", createdAt: daysAgo(8), mood: 1 });
    expect(teamMood(f, NOW)).toBeNull();
  });

  it("le retour ne contient pas de playerId", () => {
    const f = [1, 2, 3, 4, 5].map((i) => ({ playerId: `joueur-secret-${i}`, createdAt: daysAgo(1), mood: 3 }));
    const result = teamMood(f, NOW);
    expect(Object.keys(result!).sort()).toEqual(["average", "players"]);
    expect(JSON.stringify(result)).not.toContain("joueur-secret");
  });
});
