import { describe, expect, it } from "vitest";

import { generateInvitationCode, normalizeInvitationCode } from "./invitation-code";

describe("generateInvitationCode", () => {
  it("6 caractères sans 0 O 1 I L, sur 1 000 tirages", () => {
    for (let i = 0; i < 1000; i++) {
      const code = generateInvitationCode();
      expect(code).toHaveLength(6);
      expect(code).toMatch(/^[2-9A-HJKMNP-Z]{6}$/);
      expect(code).not.toMatch(/[0O1IL]/);
    }
  });
  it("varie d'un appel à l'autre", () => {
    expect(new Set(Array.from({ length: 50 }, generateInvitationCode)).size).toBeGreaterThan(40);
  });
});

describe("normalizeInvitationCode", () => {
  it("retire espaces et tirets, met en majuscules", () => {
    expect(normalizeInvitationCode(" ab c-234 ")).toBe("ABC234");
  });
  it("vide reste vide", () => {
    expect(normalizeInvitationCode("   ")).toBe("");
  });
});
