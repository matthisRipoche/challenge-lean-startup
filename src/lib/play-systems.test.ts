// Titre d'un système de jeu (EF-64).
import { describe, expect, it } from "vitest";

import { validatePlaySystemTitle } from "@/lib/play-systems";

describe("validatePlaySystemTitle", () => {
  it("rogne le titre", () => {
    expect(validatePlaySystemTitle("  Réception à 5  ")).toEqual({ ok: true, title: "Réception à 5" });
  });
  it.each(["", "   ", undefined, 42, null])("refuse %j avec le message de titre manquant", (raw) => {
    expect(validatePlaySystemTitle(raw)).toEqual({ ok: false, error: "Donne un titre à ton schéma." });
  });
  it("80 caractères acceptés, 81 refusés", () => {
    expect(validatePlaySystemTitle("a".repeat(80))).toEqual({ ok: true, title: "a".repeat(80) });
    expect(validatePlaySystemTitle("a".repeat(81))).toEqual({ ok: false, error: "Le titre est trop long : 80 caractères au maximum." });
  });
});
