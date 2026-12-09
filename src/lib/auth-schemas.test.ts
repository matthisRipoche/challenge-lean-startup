import { describe, expect, it } from "vitest";

import { accordParentalSchema, signInSchema, signUpSchema } from "./auth-schemas";

const valid = {
  firstName: "Léa",
  lastName: "Martin",
  email: " Jean@Mail.FR ",
  password: "motdepasse",
  birthDate: "2000-05-01",
  role: "PLAYER",
  cgu: true,
};

describe("signUpSchema", () => {
  it("accepte un cas valide et normalise l'e-mail", () => {
    const result = signUpSchema.safeParse(valid);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.email).toBe("jean@mail.fr");
      expect(result.data.birthDate).toBeInstanceOf(Date);
    }
  });
  it.each([
    ["CGU non cochées", { cgu: false }],
    ["rôle inconnu", { role: "admin" }],
    ["mot de passe de 7 caractères", { password: "1234567" }],
    ["date future", { birthDate: "2999-01-01" }],
    ["date avant 1900", { birthDate: "1899-12-31" }],
    ["prénom vide", { firstName: "  " }],
    ["prénom de 51 caractères", { firstName: "a".repeat(51) }],
    ["nom vide", { lastName: "  " }],
    ["nom de 51 caractères", { lastName: "a".repeat(51) }],
    ["mot de passe de 129 caractères", { password: "a".repeat(129) }],
    ["e-mail invalide", { email: "pas-un-email" }],
    ["date mal formée", { birthDate: "09/12/2000" }],
    ["rôle absent", { role: undefined }],
    ["CGU absentes", { cgu: undefined }],
  ])("refuse : %s", (_nom, override) => {
    expect(signUpSchema.safeParse({ ...valid, ...override }).success).toBe(false);
  });
});

describe("signUpSchema, date inexistante", () => {
  it("refuse une date inexistante (30 février)", () => {
    expect(signUpSchema.safeParse({ ...valid, birthDate: "2026-02-30" }).success).toBe(false);
  });
});

describe("signUpSchema, rôles et dates limites", () => {
  it.each(["PLAYER", "COACH"])("accepte le rôle %s", (role) => {
    expect(signUpSchema.safeParse({ ...valid, role }).success).toBe(true);
  });
  it("accepte un mot de passe de 8 caractères", () => {
    expect(signUpSchema.safeParse({ ...valid, password: "12345678" }).success).toBe(true);
  });
  it("accepte une naissance le 1900-01-01", () => {
    expect(signUpSchema.safeParse({ ...valid, birthDate: "1900-01-01" }).success).toBe(true);
  });
  it("accepte un mineur : l'accord parental se demande après l'inscription", () => {
    const recent = new Date(Date.now() - 10 * 365 * 24 * 3600 * 1000).toISOString().slice(0, 10);
    expect(signUpSchema.safeParse({ ...valid, role: "COACH", birthDate: recent }).success).toBe(true);
  });
  it("ne contient que les champs demandés (EF-01, EF-02, plus le nom)", () => {
    expect(Object.keys(signUpSchema.shape).sort()).toEqual(
      ["birthDate", "cgu", "email", "firstName", "lastName", "password", "role"],
    );
  });
});

describe("signInSchema", () => {
  it("normalise l'e-mail", () => {
    const result = signInSchema.safeParse({ email: " A@B.fr ", password: "x" });
    expect(result.success && result.data.email).toBe("a@b.fr");
  });
  it("refuse un e-mail invalide ou un mot de passe vide", () => {
    expect(signInSchema.safeParse({ email: "nope", password: "x" }).success).toBe(false);
    expect(signInSchema.safeParse({ email: "a@b.fr", password: "" }).success).toBe(false);
  });
});

describe("accordParentalSchema", () => {
  const schema = accordParentalSchema("a@b.fr");
  it("refuse l'e-mail du compte, même avec une casse différente", () => {
    expect(schema.safeParse({ parentEmail: "A@b.fr", consent: true }).success).toBe(false);
  });
  it("refuse sans accord", () => {
    expect(schema.safeParse({ parentEmail: "parent@b.fr", consent: false }).success).toBe(false);
  });
  it("accepte un autre e-mail avec accord", () => {
    expect(schema.safeParse({ parentEmail: "parent@b.fr", consent: true }).success).toBe(true);
  });
});
