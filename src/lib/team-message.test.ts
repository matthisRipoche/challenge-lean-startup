import { describe, expect, it } from "vitest";

import { messageDateLabel } from "./format";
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

describe("validateMessage : cas limites et ton", () => {
  it("compte la longueur après trim : 280 lettres entourées d'espaces passent", () => {
    expect(validateMessage(`  ${"a".repeat(280)}  `).ok).toBe(true);
  });
  it("refuse une valeur qui n'est pas du texte", () => {
    expect(validateMessage(undefined).ok).toBe(false);
    expect(validateMessage(42).ok).toBe(false);
  });
  it("les messages d'erreur tutoient et n'emploient aucun mot médical", () => {
    const errors = [validateMessage("").ok, validateMessage("a".repeat(281))]
      .map((r) => (typeof r === "object" && !r.ok ? r.error : ""))
      .join(" ");
    expect(errors).toMatch(/Écris|Ton/);
    expect(errors).not.toMatch(/dépression|trouble|anxiété|diagnostic|blessure grave|pathologie|traitement/i);
  });
});

describe("messageDateLabel (EF-63)", () => {
  it("affiche « posté le 9 décembre »", () => {
    expect(messageDateLabel(new Date("2026-12-09T10:00:00Z"))).toBe("posté le 9 décembre");
  });
  it("utilise le jour à Paris, pas UTC", () => {
    expect(messageDateLabel(new Date("2026-12-09T23:30:00Z"))).toBe("posté le 10 décembre");
  });
});
