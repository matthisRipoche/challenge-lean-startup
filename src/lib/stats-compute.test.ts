import { describe, expect, it } from "vitest";

import { computeAll, computeStat, formatStat, rankPlayers, rankValue } from "./stats-compute";

const S = { result: "SUCCESS" as const };
const F = { result: "FAILURE" as const };

describe("computeStat", () => {
  it("7 réussies sur 10 : 70 % avec 10 tentatives", () => {
    const actions = [...Array(7).fill(S), ...Array(3).fill(F)];
    expect(computeStat(actions)).toEqual({ rate: 0.7, attempts: 10, successes: 7 });
  });

  it("aucune action : pas de taux, jamais 0 %", () => {
    expect(computeStat([])).toEqual({ rate: null, attempts: 0, successes: 0 });
  });

  it("0 réussie sur 2 : 0 % mais avec 2 tentatives", () => {
    expect(computeStat([F, F])).toEqual({ rate: 0, attempts: 2, successes: 0 });
  });
});

describe("formatStat", () => {
  it("affiche le taux avec les tentatives (RG-02)", () => {
    expect(formatStat({ rate: 0.7, attempts: 10, successes: 7 })).toBe("70 % (7/10)");
  });
  it("sans tentative : jamais 0 %", () => {
    expect(formatStat({ rate: null, attempts: 0, successes: 0 })).toBe("Pas de tentative");
  });
});

describe("rankValue", () => {
  it("le taux, ou rien à classer", () => {
    expect(rankValue({ rate: 0.5, attempts: 2, successes: 1 })).toBe(0.5);
    expect(rankValue({ rate: null, attempts: 0, successes: 0 })).toBeNull();
  });
});

describe("rankPlayers", () => {
  it("classe du plus haut au plus bas", () => {
    const rows = [{ playerId: "a", value: 1 }, { playerId: "b", value: 3 }, { playerId: "c", value: 2 }];
    expect(rankPlayers(rows).map((r) => [r.playerId, r.rank])).toEqual([["b", 1], ["c", 2], ["a", 3]]);
  });

  it("ex æquo : même rang, ordre d'origine, rang suivant sauté", () => {
    const rows = [{ playerId: "a", value: 2 }, { playerId: "b", value: 5 }, { playerId: "c", value: 2 }, { playerId: "d", value: 1 }];
    expect(rankPlayers(rows).map((r) => [r.playerId, r.rank])).toEqual([["b", 1], ["a", 2], ["c", 2], ["d", 4]]);
  });

  it("écarte les valeurs absentes (pas de zéro inventé)", () => {
    const rows = [{ playerId: "a", value: null }, { playerId: "b", value: 0 }];
    expect(rankPlayers(rows).map((r) => r.playerId)).toEqual(["b"]);
  });
});

describe("computeAll", () => {
  const types = [
    { id: "att", name: "Attaque", code: "ATT" },
    { id: "blo", name: "Bloc", code: "BLO" },
  ];
  it("une valeur par type, les types archivés (absents de la liste) sont ignorés", () => {
    const actions = [
      { statTypeId: "att", result: "SUCCESS" as const },
      { statTypeId: "blo", result: "FAILURE" as const },
      { statTypeId: "blo", result: "SUCCESS" as const },
      { statTypeId: "archive", result: "SUCCESS" as const },
    ];
    expect(computeAll(types, actions)).toEqual({ att: { rate: 1, attempts: 1, successes: 1 }, blo: { rate: 0.5, attempts: 2, successes: 1 } });
  });
});
