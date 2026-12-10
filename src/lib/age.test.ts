import { describe, expect, it } from "vitest";

import { computeAge, needsParentalConsent } from "./age";

describe("computeAge", () => {
  it("compte 18 ans le jour de l'anniversaire", () => {
    expect(computeAge(new Date("2008-12-09"), new Date("2026-12-09"))).toBe(18);
  });
  it("compte encore 17 ans la veille", () => {
    expect(computeAge(new Date("2008-12-09"), new Date("2026-12-08"))).toBe(17);
  });
  it("gère le 29 février", () => {
    const birth = new Date("2008-02-29");
    expect(computeAge(birth, new Date("2026-02-28"))).toBe(17);
    expect(computeAge(birth, new Date("2026-03-01"))).toBe(18);
  });
});

describe("needsParentalConsent", () => {
  const now = new Date("2026-12-09");
  it("est vrai à 14 ans", () => expect(needsParentalConsent(new Date("2012-06-01"), now)).toBe(true));
  it("est faux à 15 ans", () => expect(needsParentalConsent(new Date("2011-12-09"), now)).toBe(false));
});

describe("computeAge, cas limites", () => {
  it("compte 0 an pour un nouveau-né", () => {
    expect(computeAge(new Date("2026-12-09"), new Date("2026-12-09"))).toBe(0);
  });
  it("29 février : un 29 février bissextile donne 15 ans le 1er mars, pas le 28", () => {
    expect(needsParentalConsent(new Date("2012-02-29"), new Date("2027-02-28"))).toBe(true);
    expect(needsParentalConsent(new Date("2012-02-29"), new Date("2027-03-01"))).toBe(false);
  });
});
