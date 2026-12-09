import { describe, expect, it } from "vitest";

import { coachViewOfFeeling, isLowForCoach, sortForCoach, type CoachFeelingView, type FeelingRow } from "@/lib/feeling-sharing";
import type { SharingState } from "@/lib/sharing";

const NONE: SharingState = { globalMood: false, detail: false, comments: false, cycle: false };
const LOW: FeelingRow = { fatigue: 2, pain: 2, stress: 2, motivation: 2, sleep: 2, comment: "fatigue énorme", voiceKey: "voix/t/secret.webm", cyclePhase: "MENSTRUATION" };
const MID: FeelingRow = { fatigue: 3, pain: 3, stress: 3, motivation: 3, sleep: 3, comment: null, voiceKey: null, cyclePhase: null };

describe("coachViewOfFeeling (RG-11, RG-12)", () => {
  it("rien partagé + ressenti bas : non-partage, jamais un nombre", () => {
    const view = coachViewOfFeeling(LOW, NONE);
    expect(view).toEqual({ state: "non-partage" });
    expect(JSON.stringify(view)).not.toMatch(/\d/);
  });

  it("rien partagé et pas de ressenti : même vue que s'il y en avait un", () => {
    expect(coachViewOfFeeling(null, NONE)).toEqual(coachViewOfFeeling(LOW, NONE));
  });

  it("globalMood seul : humeur sans detail, comment, voiceKey, cyclePhase", () => {
    const view = coachViewOfFeeling(LOW, { ...NONE, globalMood: true });
    expect(view).toEqual({ state: "partage", globalMood: 2 });
    for (const key of ["detail", "comment", "voiceKey", "cyclePhase"]) expect(view).not.toHaveProperty(key);
  });

  it("detail seul : detail et globalMood, pas de commentaire", () => {
    const view = coachViewOfFeeling(LOW, { ...NONE, detail: true });
    expect(view).toHaveProperty("globalMood", 2);
    expect(view).toHaveProperty("detail", { fatigue: 2, pain: 2, stress: 2, motivation: 2, sleep: 2 });
    expect(view).not.toHaveProperty("comment");
    expect(view).not.toHaveProperty("voiceKey");
  });

  it("comments seul : comment et voiceKey, pas de globalMood", () => {
    const view = coachViewOfFeeling(LOW, { ...NONE, comments: true });
    expect(view).toEqual({ state: "partage", comment: "fatigue énorme", voiceKey: "voix/t/secret.webm" });
    expect(view).not.toHaveProperty("globalMood");
    expect(view).not.toHaveProperty("detail");
  });

  it("cycle seul : la phase, rien d'autre", () => {
    expect(coachViewOfFeeling(LOW, { ...NONE, cycle: true })).toEqual({ state: "partage", cyclePhase: "MENSTRUATION" });
  });

  it("cycle partagé sans phase saisie : pas de cyclePhase, pas d'erreur", () => {
    const view = coachViewOfFeeling(MID, { ...NONE, cycle: true });
    expect(view).toEqual({ state: "partage" });
    expect(view).not.toHaveProperty("cyclePhase");
  });

  it("partagé mais aucun ressenti : pas-de-reponse", () => {
    for (const key of ["globalMood", "detail", "comments", "cycle"] as const) {
      expect(coachViewOfFeeling(null, { ...NONE, [key]: true })).toEqual({ state: "pas-de-reponse" });
    }
  });

  it("commentaire vide ou absent : pas de clé comment", () => {
    expect(coachViewOfFeeling(MID, { ...NONE, comments: true })).toEqual({ state: "partage" });
  });

  it("aucune fuite : la vue d'un non-partageant ne contient aucune valeur du joueur", () => {
    const json = JSON.stringify(coachViewOfFeeling(LOW, NONE));
    for (const secret of ["fatigue", "énorme", "secret", "MENSTRUATION", "voix"]) expect(json).not.toContain(secret);
  });

  it("aucune fuite : humeur seule ne laisse pas passer le détail ni le texte", () => {
    const json = JSON.stringify(coachViewOfFeeling(LOW, { ...NONE, globalMood: true }));
    for (const secret of ["fatigue", "énorme", "secret", "MENSTRUATION", "pain", "sleep"]) expect(json).not.toContain(secret);
  });
});

describe("isLowForCoach (RG-13)", () => {
  it("humeur 2 partagée : vrai", () => {
    expect(isLowForCoach(coachViewOfFeeling(LOW, { ...NONE, globalMood: true }))).toBe(true);
  });
  it("humeur 2 non partagée : faux", () => {
    expect(isLowForCoach(coachViewOfFeeling(LOW, NONE))).toBe(false);
  });
  it("humeur 2 mais seuls les commentaires sont partagés : faux", () => {
    expect(isLowForCoach(coachViewOfFeeling(LOW, { ...NONE, comments: true }))).toBe(false);
  });
  it("humeur 3 partagée : faux", () => {
    expect(isLowForCoach(coachViewOfFeeling(MID, { ...NONE, globalMood: true }))).toBe(false);
  });
  it("moyenne 2,4 arrondie à 2 : vrai", () => {
    const row = { ...MID, fatigue: 3, pain: 2, stress: 2, motivation: 3, sleep: 2 };
    expect(isLowForCoach(coachViewOfFeeling(row, { ...NONE, globalMood: true }))).toBe(true);
  });
  it("pas-de-reponse : faux", () => {
    expect(isLowForCoach({ state: "pas-de-reponse" })).toBe(false);
  });
});

describe("sortForCoach", () => {
  const low: CoachFeelingView = { state: "partage", globalMood: 1 };
  const ok: CoachFeelingView = { state: "partage", globalMood: 4 };
  const none: CoachFeelingView = { state: "non-partage" };
  const noAnswer: CoachFeelingView = { state: "pas-de-reponse" };

  it("bas partagés d'abord, non partagés en dernier, ordre stable sinon", () => {
    const rows = [
      { playerId: "a", view: none },
      { playerId: "b", view: ok },
      { playerId: "c", view: low },
      { playerId: "d", view: none },
      { playerId: "e", view: noAnswer },
      { playerId: "f", view: low },
    ];
    expect(sortForCoach(rows).map((r) => r.playerId)).toEqual(["c", "f", "b", "e", "a", "d"]);
  });

  it("ne modifie pas le tableau d'entrée", () => {
    const rows = [{ playerId: "a", view: none }, { playerId: "b", view: low }];
    sortForCoach(rows);
    expect(rows.map((r) => r.playerId)).toEqual(["a", "b"]);
  });

  it("indiscernable : un non-partageant au ressenti bas et un autre sont dans le même ordre relatif", () => {
    const withLowSecret = [
      { playerId: "ines", view: coachViewOfFeeling(LOW, NONE) },
      { playerId: "camille", view: coachViewOfFeeling(MID, NONE) },
    ];
    const swapped = [
      { playerId: "ines", view: coachViewOfFeeling(MID, NONE) },
      { playerId: "camille", view: coachViewOfFeeling(LOW, NONE) },
    ];
    expect(sortForCoach(withLowSecret)).toEqual(sortForCoach(swapped));
  });
});
