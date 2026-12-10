import { readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { cleanPath, cleanPayload, createSendFilter } from "./analytics";

describe("cleanPath", () => {
  it("masque les identifiants", () => {
    expect(cleanPath("/sante/cmb12abc")).toBe("/sante/[id]");
    expect(cleanPath("/saisie/cmb12abc/avis")).toBe("/saisie/[id]/avis");
  });
  it("masque le nom d'une fiche conseil, qui dépend du ressenti", () => {
    expect(cleanPath("/conseils/sommeil")).toBe("/conseils/[id]");
  });
  it("retire les paramètres", () => expect(cleanPath("/stats?vue=matchs#haut")).toBe("/stats"));
  it("ne mesure pas les ressources d'aide", () => expect(cleanPath("/ressources")).toBeNull());

  // Une page ajoutée sans mettre à jour la liste apparaîtrait comme « [id] » dans Umami.
  it("connaît tous les dossiers de pages", () => {
    const pages = readdirSync("src/app", { recursive: true, encoding: "utf8" }).filter((file) => file.endsWith("page.tsx"));
    for (const page of pages) {
      const segments = page.split("/").slice(0, -1).filter((s) => !s.startsWith("(") && !s.startsWith("["));
      if (segments.includes("ressources")) continue;
      expect(cleanPath(`/${segments.join("/")}`)).toBe(`/${segments.join("/")}`);
    }
  });
});

describe("cleanPayload", () => {
  const hostname = "lucidd.matthisripoche.com";
  it("nettoie l'adresse et la page d'origine", () => {
    expect(cleanPayload({ hostname, url: "/sante/abc?x=1", referrer: `https://${hostname}/saisie/def` })).toEqual({
      hostname,
      url: "/sante/[id]",
      referrer: "/saisie/[id]",
    });
  });
  it("ne garde que l'origine d'un autre site", () => {
    expect(cleanPayload({ hostname, url: "/accueil", referrer: "https://exemple.fr/page?q=1" })).toMatchObject({ referrer: "https://exemple.fr" });
  });
  it("n'envoie rien depuis les ressources", () => expect(cleanPayload({ url: "/ressources" })).toBe(false));
});

describe("createSendFilter", () => {
  it("après un rechargement, écarte la première vue seulement", () => {
    const filter = createSendFilter(true);
    expect(filter({ url: "/accueil", name: "menu-stats" })).not.toBe(false);
    expect(filter({ url: "/accueil" })).toBe(false);
    expect(filter({ url: "/stats" })).not.toBe(false);
  });
  it("compte la première vue d'une ouverture normale", () => {
    expect(createSendFilter(false)({ url: "/accueil" })).not.toBe(false);
  });
});
