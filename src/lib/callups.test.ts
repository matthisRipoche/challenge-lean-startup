import { describe, expect, it } from "vitest";

import { JUSTIFICATION_MAX, validateCallups } from "@/lib/callups";

const ROSTER = ["a", "b", "c"];
const all = (selected: boolean, justification?: string) => ROSTER.map((playerId) => ({ playerId, selected, justification }));

describe("validateCallups", () => {
  it("accepte tous les joueurs retenus", () => {
    expect(validateCallups(all(true), ROSTER)).toEqual({ ok: true });
  });

  it("accepte un non-retenu avec justification", () => {
    const entries = [{ playerId: "a", selected: true }, { playerId: "b", selected: true }, { playerId: "c", selected: false, justification: "On fait tourner." }];
    expect(validateCallups(entries, ROSTER)).toEqual({ ok: true });
  });

  it("refuse un non-retenu sans justification et renvoie son id", () => {
    const entries = [{ playerId: "a", selected: true }, { playerId: "b", selected: false }, { playerId: "c", selected: true }];
    expect(validateCallups(entries, ROSTER)).toMatchObject({ ok: false, playerIds: ["b"] });
  });

  it("refuse une justification d'espaces seuls", () => {
    const entries = [{ playerId: "a", selected: true }, { playerId: "b", selected: true }, { playerId: "c", selected: false, justification: "   \n " }];
    expect(validateCallups(entries, ROSTER)).toMatchObject({ ok: false, playerIds: ["c"] });
  });

  it("refuse une justification trop longue", () => {
    const entries = [{ playerId: "a", selected: true }, { playerId: "b", selected: true }, { playerId: "c", selected: false, justification: "x".repeat(JUSTIFICATION_MAX + 1) }];
    expect(validateCallups(entries, ROSTER)).toMatchObject({ ok: false, playerIds: ["c"] });
    entries[2].justification = "x".repeat(JUSTIFICATION_MAX);
    expect(validateCallups(entries, ROSTER)).toEqual({ ok: true });
  });

  it("refuse un joueur de l'effectif absent de la liste", () => {
    expect(validateCallups(all(true).slice(0, 2), ROSTER)).toMatchObject({ ok: false, playerIds: ["c"] });
  });

  it("refuse un joueur inconnu de l'effectif", () => {
    expect(validateCallups([...all(true), { playerId: "z", selected: true }], ROSTER)).toMatchObject({ ok: false, playerIds: ["z"] });
  });

  it("refuse un joueur présent deux fois", () => {
    expect(validateCallups([...all(true), { playerId: "a", selected: true }], ROSTER)).toMatchObject({ ok: false, playerIds: ["a"] });
  });

  it("refuse quand personne n'est retenu", () => {
    expect(validateCallups(all(false, "Pas cette fois."), ROSTER)).toMatchObject({ ok: false, playerIds: [] });
  });
});
