// Filet de sécurité (EF-80, EF-81, RG-17).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { buildDemoData } from "@/lib/demo-data";
import type { FeelingValues } from "@/lib/feeling";
import { lastMoods, needsSafetyNet, SAFETY_NET_COPY, showSafetyNet } from "@/lib/safety-net";

const f = (values: [number, number, number, number, number], day: number) => ({
  fatigue: values[0], pain: values[1], stress: values[2], motivation: values[3], sleep: values[4],
  createdAt: new Date(Date.UTC(2026, 11, day)),
}) as FeelingValues & { createdAt: Date };
const low = (day: number) => f([2, 2, 2, 2, 2], day);
const high = (day: number) => f([4, 4, 4, 4, 4], day);

describe("needsSafetyNet (RG-17)", () => {
  it.each([
    [[2, 2, 1], true],
    [[1, 1, 1], true],
    [[2, 2, 2, 5], true],
    [[2, 2, 3], false],
    [[3, 2, 2], false],
    [[2, 2], false],
    [[], false],
  ])("%j -> %s", (moods, expected) => {
    expect(needsSafetyNet(moods)).toBe(expected);
  });
});

describe("lastMoods", () => {
  it("trie par date, les 3 plus récents, du plus récent au plus ancien", () => {
    const list = [low(1), high(4), low(2), f([5, 5, 5, 5, 5], 3)];
    expect(lastMoods(list)).toEqual([4, 5, 2]);
  });
  it("humeur arrondie (RG-14)", () => {
    expect(lastMoods([f([2, 3, 2, 2, 2], 1)])).toEqual([2]);
    expect(lastMoods([f([3, 3, 2, 2, 2], 1)])).toEqual([2]);
    expect(lastMoods([f([3, 3, 3, 2, 2], 1)])).toEqual([3]);
  });
});

describe("showSafetyNet", () => {
  it("aucun ressenti : faux", () => expect(showSafetyNet([])).toBe(false));
  it("2 ressentis bas : faux", () => expect(showSafetyNet([low(1), low(2)])).toBe(false));
  it("3 ressentis bas : vrai", () => expect(showSafetyNet([low(3), low(1), low(2)])).toBe(true));
  it("3 bas puis un ressenti haut plus récent : faux", () => {
    expect(showSafetyNet([low(1), low(2), low(3), high(4)])).toBe(false);
  });
});

describe("textes du filet", () => {
  const text = `${SAFETY_NET_COPY.title} ${SAFETY_NET_COPY.body}`;
  it("aucun mot médical, tutoiement", () => {
    expect(text).not.toMatch(/d[ée]pressi|trouble|anxi[ée]|anxieu|diagnostic|th[ée]rapi|psychiatr|pathologi|maladie|m[ée]dic|burn-?out|sympt[ôo]m|blessure grave|traitement/i);
    expect(text).not.toMatch(/\b(vous|votre|vos|veuillez)\b/i);
  });
  it("dit que le coach n'est pas prévenu", () => {
    expect(SAFETY_NET_COPY.body).toContain("Ton coach n'est pas prévenu");
  });
});

describe("isolation : le coach ne voit ni ne déduit le filet (EF-81)", () => {
  const files = ["src/lib/team-health.ts", "src/lib/feeling-sharing.ts", "src/app/sante/page.tsx", "src/app/sante/[playerId]/page.tsx", "src/app/sante/layout.tsx"];
  it.each(files)("%s n'importe pas le filet", (file) => {
    const src = readFileSync(file, "utf8");
    expect(src).not.toMatch(/safety-net|SafetyNet/);
  });
});

describe("jeu de démo : seule Inès déclenche le filet", () => {
  const data = buildDemoData(new Date("2026-12-09T10:00:00.000Z"));
  const nameOf = (pseudonymId: string) => {
    const consent = data.mentalConsents.find((c) => c.pseudonymId === pseudonymId)!;
    return data.users.find((u) => u.id === consent.userId)!.firstName;
  };
  it("Inès vrai, les 11 autres faux", () => {
    const results = new Map<string, boolean>();
    for (const c of data.mentalConsents) {
      results.set(nameOf(c.pseudonymId), showSafetyNet(data.feelings.filter((x) => x.pseudonymId === c.pseudonymId)));
    }
    expect(results.size).toBe(12);
    expect(results.get("Inès")).toBe(true);
    for (const [name, shown] of results) if (name !== "Inès") expect(shown, name).toBe(false);
  });
});
