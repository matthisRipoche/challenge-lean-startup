import { describe, expect, it } from "vitest";

import { createTeamSchema, joinTeamSchema, statTypeCreateSchema, statTypeUpdateSchema } from "./team-schemas";

describe("joinTeamSchema", () => {
  it.each(["", "ABC", "ABCDEFG", "ABC10O", "   "])("refuse %j", (code) => {
    expect(joinTeamSchema.safeParse({ code }).success).toBe(false);
  });
  it("accepte et normalise « abc234 »", () => {
    const r = joinTeamSchema.safeParse({ code: "abc234" });
    expect(r.success && r.data.code).toBe("ABC234");
  });
  it("accepte avec espaces autour", () => {
    const r = joinTeamSchema.safeParse({ code: "  ab c234 " });
    expect(r.success && r.data.code).toBe("ABC234");
  });
  it("même message pour code vide et mal formé", () => {
    const msg = (code: string) => {
      const r = joinTeamSchema.safeParse({ code });
      return r.success ? null : r.error.issues[0].message;
    };
    expect(msg("")).toBe("Ce code ne marche pas. Vérifie-le avec ton coach.");
    expect(msg("ABC")).toBe(msg(""));
  });
});

describe("statTypeCreateSchema", () => {
  const base = { name: "Attaque", code: "ATT", mode: "SUCCESS" };
  it("met le code en majuscules", () => {
    const r = statTypeCreateSchema.safeParse({ ...base, code: "att" });
    expect(r.success && r.data.code).toBe("ATT");
  });
  it.each(["A", "ABCDE", "A-B", ""])("refuse le code %j", (code) => {
    expect(statTypeCreateSchema.safeParse({ ...base, code }).success).toBe(false);
  });
  it("refuse un nom vide ou d'espaces, ou de plus de 40 car.", () => {
    expect(statTypeCreateSchema.safeParse({ ...base, name: "   " }).success).toBe(false);
    expect(statTypeCreateSchema.safeParse({ ...base, name: "x".repeat(41) }).success).toBe(false);
    expect(statTypeCreateSchema.safeParse({ ...base, name: "x".repeat(40) }).success).toBe(true);
  });
  it("refuse un mode inconnu", () => {
    expect(statTypeCreateSchema.safeParse({ ...base, mode: "AUTRE" }).success).toBe(false);
  });
});

describe("statTypeUpdateSchema", () => {
  it("retire le champ mode", () => {
    const r = statTypeUpdateSchema.safeParse({ name: "Attaque", code: "att", mode: "COUNTER" });
    expect(r.success).toBe(true);
    if (r.success) {
      expect(r.data).toEqual({ name: "Attaque", code: "ATT" });
      expect("mode" in r.data).toBe(false);
    }
  });
});

describe("createTeamSchema", () => {
  it("refuse un sport inconnu", () => {
    expect(createTeamSchema.safeParse({ name: "Les Aigles", sport: "curling", typeCodes: [] }).success).toBe(false);
  });
  it("refuse un code absent du modèle", () => {
    expect(createTeamSchema.safeParse({ name: "Les Aigles", sport: "volley", typeCodes: ["XXX"] }).success).toBe(false);
  });
  it("refuse un code d'un autre sport", () => {
    expect(createTeamSchema.safeParse({ name: "A", sport: "volley", typeCodes: ["BUT"] }).success).toBe(false);
  });
  it("accepte « autre » sans type, et volley avec un sous-ensemble", () => {
    expect(createTeamSchema.safeParse({ name: "A", sport: "autre", typeCodes: [] }).success).toBe(true);
    expect(createTeamSchema.safeParse({ name: "A", sport: "volley", typeCodes: ["ATT", "REC"] }).success).toBe(true);
  });
  it("« autre » avec des codes : refusé", () => {
    expect(createTeamSchema.safeParse({ name: "A", sport: "autre", typeCodes: ["ATT"] }).success).toBe(false);
  });
  it("nom : trim, 1 à 60", () => {
    expect(createTeamSchema.safeParse({ name: "   ", sport: "autre", typeCodes: [] }).success).toBe(false);
    expect(createTeamSchema.safeParse({ name: "x".repeat(61), sport: "autre", typeCodes: [] }).success).toBe(false);
    const r = createTeamSchema.safeParse({ name: "  Aigles ", sport: "autre", typeCodes: [] });
    expect(r.success && r.data.name).toBe("Aigles");
  });
});
