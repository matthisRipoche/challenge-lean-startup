// Fiches conseils (EF-70 à EF-72) et règle de choix (RG-16).
import { describe, expect, it } from "vitest";

import type { FeelingValues } from "@/lib/feeling";
import { getCard, KNOWLEDGE_CARDS, suggestCards, THEME_LABELS } from "@/lib/knowledge-cards";

const FORBIDDEN = /d[ée]pressi|trouble|anxi[ée]|anxieu|diagnostic|th[ée]rapi|psychiatr|pathologi|maladie|m[ée]dic|burn-?out|sympt[ôo]m|blessure grave|traitement/i;
const VOUVOIEMENT = /\b(vous|votre|vos|veuillez)\b/i;
const v = (o: Partial<FeelingValues>): FeelingValues => ({ fatigue: 5, pain: 5, stress: 5, motivation: 5, sleep: 5, ...o });
const slugs = (values: FeelingValues, cycle = false) => suggestCards(values, cycle).map((c) => c.slug);

describe("fiches (EF-70)", () => {
  it("10 à 15 fiches, slugs uniques en kebab-case", () => {
    expect(KNOWLEDGE_CARDS.length).toBeGreaterThanOrEqual(10);
    expect(KNOWLEDGE_CARDS.length).toBeLessThanOrEqual(15);
    const all = KNOWLEDGE_CARDS.map((c) => c.slug);
    expect(new Set(all).size).toBe(all.length);
    for (const s of all) expect(s).toMatch(/^[a-z0-9-]+$/);
  });
  it("structure : critère, 3 à 6 paragraphes, à relire", () => {
    for (const c of KNOWLEDGE_CARDS) {
      expect(c.criteria.length, c.slug).toBeGreaterThan(0);
      expect(c.body.length, c.slug).toBeGreaterThanOrEqual(3);
      expect(c.body.length, c.slug).toBeLessThanOrEqual(6);
      expect(c.reviewed, c.slug).toBe(false);
      expect(c.title.length, c.slug).toBeLessThanOrEqual(60);
      expect(c.summary.length, c.slug).toBeLessThanOrEqual(120);
    }
  });
  it("les thèmes de nutrition et de cycle sont présents", () => {
    const themes = KNOWLEDGE_CARDS.map((c) => c.theme);
    expect(themes).toContain("nutrition");
    expect(themes).toContain("cycle");
  });
  it("getCard : slug connu trouvé, inconnu ou ../ non", () => {
    expect(getCard("sommeil")).toBeDefined();
    expect(getCard("../x")).toBeUndefined();
    expect(getCard("inconnu")).toBeUndefined();
  });
});

describe("textes (EF-72, ton)", () => {
  const texts = [
    ...Object.values(THEME_LABELS),
    ...KNOWLEDGE_CARDS.flatMap((c) => [c.title, c.summary, ...c.body]),
  ];
  it("aucun mot médical ni diagnostic", () => {
    for (const t of texts) expect(t, t).not.toMatch(FORBIDDEN);
  });
  it("tutoiement", () => {
    for (const t of texts) expect(t, t).not.toMatch(VOUVOIEMENT);
  });
  it("120 mots au plus par fiche, phrases de 20 mots au plus", () => {
    for (const c of KNOWLEDGE_CARDS) {
      const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
      expect(c.body.reduce((n, p) => n + words(p), 0), c.slug).toBeLessThanOrEqual(120);
      for (const p of c.body) for (const sentence of p.split(/[.!?]+\s*/)) expect(words(sentence), sentence).toBeLessThanOrEqual(20);
    }
  });
  it("la fiche douleur renvoie vers un médecin ou un kiné", () => {
    const text = getCard("douleur")!.body.join(" ");
    expect(text).toContain("médecin");
    expect(text).toContain("kiné");
  });
});

describe("suggestCards (RG-16)", () => {
  it("rien de bas : aucune fiche", () => {
    expect(slugs(v({ fatigue: 3, pain: 3, stress: 3, motivation: 3, sleep: 3 }))).toEqual([]);
    expect(slugs(v({}))).toEqual([]);
  });
  it("la valeur 3 n'est pas basse", () => {
    expect(slugs(v({ sleep: 3 }))).toEqual([]);
  });
  it("critères les plus bas d'abord, coupé à 3", () => {
    expect(slugs({ fatigue: 2, pain: 1, stress: 2, motivation: 4, sleep: 1 })).toEqual(["douleur", "sommeil", "recuperation"]);
  });
  it("stress seul : fiche principale puis complément", () => {
    expect(slugs(v({ stress: 2 }))).toEqual(["stress", "echauffement-mental", "respiration"]);
  });
  it("douleur : fiche cycle seulement si le suivi du cycle est activé", () => {
    expect(slugs(v({ pain: 1 }), false)).toEqual(["douleur"]);
    expect(slugs(v({ pain: 1 }), true)).toEqual(["douleur", "cycle-recuperation"]);
  });
  it("fatigue seule, cycle faux : pas de fiche cycle, 3 au plus", () => {
    const res = slugs(v({ fatigue: 1 }), false);
    expect(res).toEqual(["recuperation", "nutrition-avant-match", "nutrition-apres-match"]);
    expect(res.some((s) => s.startsWith("cycle-"))).toBe(false);
  });
  it("jamais plus de 3 fiches, jamais de fiche cycle sans suivi, même tout à 1", () => {
    const all = v({ fatigue: 1, pain: 1, stress: 1, motivation: 1, sleep: 1 });
    expect(suggestCards(all, false).length).toBeLessThanOrEqual(3);
    expect(suggestCards(all, true).length).toBeLessThanOrEqual(3);
    expect(suggestCards(all, false).some((c) => c.requiresCycle)).toBe(false);
  });
});
