import { describe, expect, it } from "vitest";

import { rejectProtectedFieldUpdate } from "./auth-hooks";

describe("rejectProtectedFieldUpdate", () => {
  it("accepte une mise à jour du prénom", () => {
    expect(() => rejectProtectedFieldUpdate({ name: "Léa" })).not.toThrow();
  });
  it.each([{ role: "COACH" }, { birthDate: new Date() }, { cguVersion: "x" }, { cguAcceptedAt: new Date() }])(
    "refuse %o",
    (data) => {
      expect(() => rejectProtectedFieldUpdate(data)).toThrow();
    },
  );
  it("refuse un champ protégé mêlé à un champ autorisé", () => {
    expect(() => rejectProtectedFieldUpdate({ name: "Léa", role: "COACH" })).toThrow();
  });
  it("accepte un objet vide", () => {
    expect(() => rejectProtectedFieldUpdate({})).not.toThrow();
  });
});
