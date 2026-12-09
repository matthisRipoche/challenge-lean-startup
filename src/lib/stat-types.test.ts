import { describe, expect, it } from "vitest";

import { isNameTaken, moveStatType } from "./stat-types";

const list = [
  { id: "a", position: 0 },
  { id: "b", position: 1 },
  { id: "c", position: 2 },
];

describe("moveStatType", () => {
  it("monte b : échange avec a", () => {
    expect(moveStatType(list, "b", "up")).toEqual([
      { id: "b", position: 0 },
      { id: "a", position: 1 },
    ]);
  });
  it("descend a : échange avec b", () => {
    expect(moveStatType(list, "a", "down")).toEqual([
      { id: "a", position: 1 },
      { id: "b", position: 0 },
    ]);
  });
  it("le premier vers le haut et le dernier vers le bas : sans effet", () => {
    expect(moveStatType(list, "a", "up")).toEqual([]);
    expect(moveStatType(list, "c", "down")).toEqual([]);
  });
  it("id inconnu : sans effet", () => {
    expect(moveStatType(list, "zzz", "up")).toEqual([]);
  });
  it("positions non contiguës (0, 5, 9)", () => {
    const sparse = [
      { id: "a", position: 0 },
      { id: "b", position: 5 },
      { id: "c", position: 9 },
    ];
    const updates = moveStatType(sparse, "c", "up");
    // après l'échange, c doit passer avant b : c prend une position inférieure à b
    const pos = Object.fromEntries(updates.map((u) => [u.id, u.position]));
    expect(pos.c).toBeLessThan(pos.b);
    expect(updates).toHaveLength(2);
  });
  it("liste non triée en entrée", () => {
    expect(moveStatType([list[2], list[0], list[1]], "b", "up").map((u) => u.id).sort()).toEqual(["a", "b"]);
  });
});

describe("isNameTaken", () => {
  it("insensible à la casse et aux espaces", () => {
    expect(isNameTaken(["Attaque"], " attaque ")).toBe(true);
  });
  it("nom libre", () => {
    expect(isNameTaken(["Attaque"], "Bloc")).toBe(false);
  });
  it("renommer en son propre nom : faux", () => {
    expect(isNameTaken(["Attaque", "Bloc"], "Attaque", "Attaque")).toBe(false);
  });
  it("renommer en un autre nom existant : vrai", () => {
    expect(isNameTaken(["Attaque", "Bloc"], "bloc", "Attaque")).toBe(true);
  });
});
