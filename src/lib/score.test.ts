// Score d'un match : saisie et résultat vu de mon équipe.
import { describe, expect, it } from "vitest";

import { matchResult, parseScore, scoreLabel } from "@/lib/score";

describe("matchResult", () => {
  const score = { scoreHome: 3, scoreAway: 1 };
  it("à domicile, le premier chiffre est le nôtre ; à l'extérieur, le second", () => {
    expect(matchResult({ home: true, ...score })).toBe("Gagné");
    expect(matchResult({ home: false, ...score })).toBe("Perdu");
    expect(matchResult({ home: true, scoreHome: 2, scoreAway: 2 })).toBe("Nul");
  });
  it("sans score : rien, jamais 0 – 0", () => {
    expect(matchResult({ home: true, scoreHome: null, scoreAway: null })).toBeNull();
    expect(scoreLabel({ home: true })).toBeNull();
    expect(scoreLabel({ home: true, scoreHome: 0, scoreAway: 0 })).toBe("0 – 0");
  });
});

describe("parseScore", () => {
  it("deux nombres, ou deux champs vides pour effacer", () => {
    expect(parseScore(" 3 ", "1")).toEqual({ scoreHome: 3, scoreAway: 1 });
    expect(parseScore("", "")).toEqual({ scoreHome: null, scoreAway: null });
  });
  it.each([["3", ""], ["", "1"], ["-1", "2"], ["2.5", "1"], ["1000", "1"], ["a", "1"]])("refuse %s / %s", (home, away) => {
    expect(parseScore(home, away)).toBeNull();
  });
});
