import { describe, expect, it } from "vitest";

import { computeStat } from "./stats-compute";
import { validateReview, validateStatTap } from "./stat-entry";

describe("validateStatTap", () => {
  it("compteur sans résultat : ok", () => {
    expect(validateStatTap({ mode: "COUNTER", archived: false }, null)).toEqual({ ok: true });
  });
  it("compteur avec un résultat : refusé", () => {
    expect(validateStatTap({ mode: "COUNTER", archived: false }, "SUCCESS").ok).toBe(false);
  });
  it("réussite avec résultat : ok", () => {
    expect(validateStatTap({ mode: "SUCCESS", archived: false }, "FAILURE")).toEqual({ ok: true });
  });
  it("réussite sans résultat : refusé", () => {
    expect(validateStatTap({ mode: "SUCCESS", archived: false }, null).ok).toBe(false);
  });
  it("type archivé : refusé", () => {
    expect(validateStatTap({ mode: "COUNTER", archived: true }, null).ok).toBe(false);
  });
});

describe("totaux après saisie et annulation", () => {
  it("3 réussis + 1 raté = 75 %, sans le raté = 100 %", () => {
    const taps = [{ result: "SUCCESS" as const }, { result: "SUCCESS" as const }, { result: "SUCCESS" as const }, { result: "FAILURE" as const }];
    expect(computeStat("SUCCESS", taps)).toMatchObject({ rate: 0.75, attempts: 4 });
    expect(computeStat("SUCCESS", taps.slice(0, 3))).toMatchObject({ rate: 1, attempts: 3 });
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
