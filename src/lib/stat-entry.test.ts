import { describe, expect, it } from "vitest";

import { computeStat } from "./stats-compute";
import { validateReview, validateStatTap } from "./stat-entry";

describe("validateStatTap", () => {
  it("type actif : accepté", () => {
    expect(validateStatTap({ archived: false })).toEqual({ ok: true });
  });

  it("type archivé : refusé", () => {
    expect(validateStatTap({ archived: true }).ok).toBe(false);
  });
});

describe("totaux après saisie et annulation", () => {
  it("3 réussis + 1 raté = 75 %, sans le raté = 100 %", () => {
    const taps = [{ result: "SUCCESS" as const }, { result: "SUCCESS" as const }, { result: "SUCCESS" as const }, { result: "FAILURE" as const }];
    expect(computeStat(taps)).toMatchObject({ rate: 0.75, attempts: 4 });
    expect(computeStat(taps.slice(0, 3))).toMatchObject({ rate: 1, attempts: 3 });
  });
});

describe("validateReview", () => {
  it("note de 1 à 5 : ok, commentaire vide devient null", () => {
    expect(validateReview(3, "  ")).toEqual({ ok: true, rating: 3, comment: null });
  });
  it("commentaire rogné", () => {
    expect(validateReview(5, " bien ")).toEqual({ ok: true, rating: 5, comment: "bien" });
  });
  it("note 0 ou 6 : refusée", () => {
    expect(validateReview(0, "").ok).toBe(false);
    expect(validateReview(6, "").ok).toBe(false);
  });
  it("note non entière ou absente : refusée", () => {
    expect(validateReview(2.5, "").ok).toBe(false);
    expect(validateReview(undefined, "").ok).toBe(false);
  });
  it("commentaire de plus de 280 caractères : refusé", () => {
    expect(validateReview(3, "a".repeat(281)).ok).toBe(false);
    expect(validateReview(3, "a".repeat(280)).ok).toBe(true);
  });
});
