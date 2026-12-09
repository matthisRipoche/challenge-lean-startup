import { describe, expect, it } from "vitest";

import { OTHER_SPORT_ID, SPORT_TEMPLATES, STAT_TYPE_REMINDER, getSportTemplate, sportLabel } from "./stat-templates";

// Valeurs attendues : tableau « Modèles du MVP » d'AGENTS.md (RG-11).
const EXPECTED: Record<string, [string, "SUCCESS" | "COUNTER"][]> = {
  volley: [["Attaque", "SUCCESS"], ["Réception", "SUCCESS"], ["Service", "SUCCESS"], ["Bloc", "COUNTER"], ["Faute", "COUNTER"]],
  football: [["Tir cadré", "SUCCESS"], ["Passe", "SUCCESS"], ["Duel", "SUCCESS"], ["But", "COUNTER"], ["Passe décisive", "COUNTER"], ["Récupération", "COUNTER"]],
  basket: [["Tir à 2 pts", "SUCCESS"], ["Tir à 3 pts", "SUCCESS"], ["Lancer franc", "SUCCESS"], ["Rebond", "COUNTER"], ["Passe décisive", "COUNTER"], ["Balle perdue", "COUNTER"]],
  handball: [["Tir", "SUCCESS"], ["Passe décisive", "COUNTER"], ["Arrêt", "COUNTER"], ["Perte de balle", "COUNTER"], ["Exclusion 2 min", "COUNTER"]],
  rugby: [["Plaquage", "SUCCESS"], ["Touche", "SUCCESS"], ["Essai", "COUNTER"], ["Franchissement", "COUNTER"], ["Pénalité concédée", "COUNTER"]],
};

describe("SPORT_TEMPLATES", () => {
  it("contient les 5 sports du MVP dans l'ordre", () => {
    expect(SPORT_TEMPLATES.map((s) => s.id)).toEqual(["volley", "football", "basket", "handball", "rugby"]);
  });
  it("volley : 5 types, Attaque en réussite, Bloc en compteur", () => {
    const volley = getSportTemplate("volley")!;
    expect(volley.types).toHaveLength(5);
    expect(volley.types.find((t) => t.name === "Attaque")?.mode).toBe("SUCCESS");
    expect(volley.types.find((t) => t.name === "Bloc")?.mode).toBe("COUNTER");
  });
  it.each(Object.keys(EXPECTED))("%s reprend exactement le tableau d'AGENTS.md", (id) => {
    const types = getSportTemplate(id)!.types.map((t) => [t.name, t.mode]);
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
