import { describe, expect, it } from "vitest";

import { OTHER_SPORT_ID, SPORT_TEMPLATES, STAT_TYPE_REMINDER, getSportTemplate, sportLabel } from "./stat-templates";

// Valeurs attendues : tableau « Modèles du MVP » d'AGENTS.md (RG-11).
const EXPECTED: Record<string, string[]> = {
  volley: ["Attaque", "Réception", "Service", "Bloc", "Faute"],
  football: ["Tir cadré", "Passe", "Duel", "But", "Passe décisive", "Récupération"],
  basket: ["Tir à 2 pts", "Tir à 3 pts", "Lancer franc", "Rebond", "Passe décisive", "Balle perdue"],
  handball: ["Tir", "Passe décisive", "Arrêt", "Perte de balle", "Exclusion 2 min"],
  rugby: ["Plaquage", "Touche", "Essai", "Franchissement", "Pénalité concédée"],
};

describe("SPORT_TEMPLATES", () => {
  it("contient les 5 sports du MVP dans l'ordre", () => {
    expect(SPORT_TEMPLATES.map((s) => s.id)).toEqual(["volley", "football", "basket", "handball", "rugby"]);
  });
  it("volley : 5 types", () => {
    expect(getSportTemplate("volley")!.types).toHaveLength(5);
  });
  it.each(Object.keys(EXPECTED))("%s reprend exactement le tableau d'AGENTS.md", (id) => {
    const types = getSportTemplate(id)!.types.map((t) => t.name);
    expect(types).toEqual(EXPECTED[id]);
  });
  it.each(SPORT_TEMPLATES.map((s) => [s.id, s] as const))("%s : codes et noms uniques, codes de 2 à 4 majuscules", (_id, sport) => {
    const codes = sport.types.map((t) => t.code);
    expect(new Set(codes).size).toBe(codes.length);
    expect(new Set(sport.types.map((t) => t.name)).size).toBe(sport.types.length);
    for (const code of codes) expect(code).toMatch(/^[A-Z0-9]{2,4}$/);
  });
  it("aucun nom ni code ne décrit un état mental ou de santé (EF-24)", () => {
    const banned = /stress|confiance|humeur|blessure|douleur|motivation|sommeil|fatigue|anxi|dépress/i;
    for (const sport of SPORT_TEMPLATES) for (const t of sport.types) expect(`${t.name} ${t.code}`).not.toMatch(banned);
  });
});

describe("getSportTemplate / sportLabel", () => {
  it("« autre » n'a pas de modèle", () => {
    expect(getSportTemplate(OTHER_SPORT_ID)).toBeUndefined();
    expect(getSportTemplate("curling")).toBeUndefined();
  });
  it("libellés", () => {
    expect(sportLabel("autre")).toBe("Autre sport");
    expect(sportLabel("volley")).toBe("Volley");
  });
  it("le rappel EF-24 est celui du plan", () => {
    expect(STAT_TYPE_REMINDER).toBe("Un type de stat décrit une action de jeu. Jamais un état mental ou de santé.");
  });
});
