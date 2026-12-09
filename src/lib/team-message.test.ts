import { describe, expect, it } from "vitest";

import { MESSAGE_MAX, validateMessage } from "./team-message";

describe("validateMessage (EF-63)", () => {
  it("refuse un message vide ou d'espaces", () => {
    expect(validateMessage("").ok).toBe(false);
    expect(validateMessage("   \n ").ok).toBe(false);
    expect(validateMessage(null).ok).toBe(false);
  });
  it("accepte 280 caractères, refuse 281", () => {
    expect(validateMessage("a".repeat(MESSAGE_MAX)).ok).toBe(true);
    expect(validateMessage("a".repeat(MESSAGE_MAX + 1)).ok).toBe(false);
  });
  it("renvoie le texte sans espaces autour", () => {
    expect(validateMessage("  Bravo à tous  ")).toEqual({ ok: true, body: "Bravo à tous" });
  });
});
