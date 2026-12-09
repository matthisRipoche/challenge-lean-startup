// Règles pures du ressenti (EF-50 à EF-52, RG-10, RG-14).
import { describe, expect, it } from "vitest";

import {
  CRITERIA,
  CRITERION_LABELS,
  faceLabel,
  feelingSchema,
  globalMood,
  momentFromSlug,
  pickSessionForFeeling,
  sessionTitle,
  sessionWhen,
  slugFromMoment,
  type FeelingValues,
  type Level,
} from "@/lib/feeling";

const values = (fatigue: Level, pain: Level, stress: Level, motivation: Level, sleep: Level): FeelingValues => ({ fatigue, pain, stress, motivation, sleep });
const valid = { fatigue: 3, pain: 4, stress: 2, motivation: 5, sleep: 1 };

describe("globalMood (RG-14)", () => {
  it("fait la moyenne arrondie des 5 critères", () => {
    expect(globalMood(values(4, 4, 4, 4, 4))).toBe(4);
    expect(globalMood(values(1, 1, 1, 1, 1))).toBe(1);
    expect(globalMood(values(2, 2, 3, 3, 3))).toBe(3); // 2,6
    expect(globalMood(values(1, 2, 2, 2, 2))).toBe(2); // 1,8
  });

  it("arrondit au plus proche autour du seuil « ressenti bas » (RG-13 : humeur arrondie <= 2)", () => {
    expect(globalMood(values(2, 2, 2, 3, 3))).toBe(2); // 2,4 -> 2 (bas)
    expect(globalMood(values(2, 2, 3, 3, 3))).toBe(3); // 2,6 -> 3 (pas bas)
    expect(globalMood(values(1, 1, 1, 2, 2))).toBe(1); // 1,4
    expect(globalMood(values(5, 5, 5, 4, 4))).toBe(5); // 4,6
    expect(globalMood(values(5, 5, 4, 4, 4))).toBe(4); // 4,4
  });
});

describe("feelingSchema (EF-52)", () => {
  it("accepte 5 valeurs de 1 à 5, avec ou sans commentaire", () => {
    expect(feelingSchema.safeParse(valid).success).toBe(true);
    expect(feelingSchema.safeParse({ ...valid, comment: "ok", cyclePhase: "OVULATION" }).success).toBe(true);
  });

  it("accepte les valeurs envoyées par un formulaire (chaînes)", () => {
    const parsed = feelingSchema.safeParse({ fatigue: "3", pain: "4", stress: "2", motivation: "5", sleep: "1" });
    expect(parsed.success && parsed.data.pain).toBe(4);
  });

  it.each([0, 6, 3.5, -1])("refuse la valeur %s", (bad) => {
    for (const criterion of CRITERIA) expect(feelingSchema.safeParse({ ...valid, [criterion]: bad }).success).toBe(false);
  });

  it("refuse une valeur manquante ou vide", () => {
    for (const criterion of CRITERIA) {
      const rest: Record<string, number> = { ...valid };
      delete rest[criterion];
      expect(feelingSchema.safeParse(rest).success).toBe(false);
      expect(feelingSchema.safeParse({ ...valid, [criterion]: "" }).success).toBe(false);
    }
  });

  it("limite le commentaire à 280 caractères", () => {
    expect(feelingSchema.safeParse({ ...valid, comment: "a".repeat(280) }).success).toBe(true);
    expect(feelingSchema.safeParse({ ...valid, comment: "a".repeat(281) }).success).toBe(false);
  });

  it("accepte un commentaire vide et ne compte pas les espaces de bord dans les 280", () => {
    expect(feelingSchema.safeParse({ ...valid, comment: "" }).success).toBe(true);
    expect(feelingSchema.safeParse({ ...valid, comment: `  ${"a".repeat(280)}  ` }).success).toBe(true);
  });

  it("refuse une phase de cycle inconnue", () => {
    expect(feelingSchema.safeParse({ ...valid, cyclePhase: "AUTRE" }).success).toBe(false);
  });
});

describe("libellés (ENF-04)", () => {
  it("donne un libellé par critère et par valeur", () => {
    for (const criterion of CRITERIA) {
      const labels = ([1, 2, 3, 4, 5] as const).map((level) => faceLabel(criterion, level));
      expect(new Set(labels).size).toBe(5);
      for (const label of labels) expect(label.startsWith(CRITERION_LABELS[criterion])).toBe(true);
    }
  });

  it("5 veut toujours dire que ça va bien (RG-10)", () => {
    expect(faceLabel("pain", 5)).toBe("Douleur : aucune douleur");
    expect(faceLabel("stress", 5)).toBe("Stress : très calme");
    expect(faceLabel("fatigue", 1)).toBe("Fatigue : à plat");
  });
});

describe("pickSessionForFeeling (EF-50, EF-51)", () => {
  const now = new Date("2026-12-09T10:00:00Z");
  const at = (iso: string) => new Date(iso);
  const sessions = [
    { id: "passee-1", date: at("2026-12-05T14:00:00Z") },
    { id: "passee-2", date: at("2026-12-08T18:00:00Z") },
    { id: "avenir-2", date: at("2026-12-12T14:00:00Z") },
    { id: "avenir-1", date: at("2026-12-09T18:00:00Z") },
  ];

  it("avant : la séance à venir la plus proche", () => {
    expect(pickSessionForFeeling(sessions, [], now, "BEFORE")).toBe("avenir-1");
  });

  it("avant : déjà fait pour la plus proche, on passe à la suivante, puis null", () => {
    const one = [{ sessionId: "avenir-1", moment: "BEFORE" as const }];
    expect(pickSessionForFeeling(sessions, one, now, "BEFORE")).toBe("avenir-2");
    const two = [...one, { sessionId: "avenir-2", moment: "BEFORE" as const }];
    expect(pickSessionForFeeling(sessions, two, now, "BEFORE")).toBeNull();
  });

  it("avant : un ressenti « après » ne compte pas", () => {
    expect(pickSessionForFeeling(sessions, [{ sessionId: "avenir-1", moment: "AFTER" }], now, "BEFORE")).toBe("avenir-1");
  });

  it("après : la séance passée la plus récente", () => {
    expect(pickSessionForFeeling(sessions, [], now, "AFTER")).toBe("passee-2");
  });

  it("après : null si déjà fait, même s'il reste une séance plus ancienne", () => {
    expect(pickSessionForFeeling(sessions, [{ sessionId: "passee-2", moment: "AFTER" }], now, "AFTER")).toBeNull();
  });

  it("sans séance, rien à proposer", () => {
    expect(pickSessionForFeeling([], [], now, "BEFORE")).toBeNull();
    expect(pickSessionForFeeling([], [], now, "AFTER")).toBeNull();
  });

  it("une séance à l'heure pile est passée", () => {
    const s = [{ id: "pile", date: now }];
    expect(pickSessionForFeeling(s, [], now, "BEFORE")).toBeNull();
    expect(pickSessionForFeeling(s, [], now, "AFTER")).toBe("pile");
  });
});

describe("affichage d'une séance", () => {
  it("titre", () => {
    expect(sessionTitle({ type: "TRAINING", opponent: null })).toBe("Entraînement");
    expect(sessionTitle({ type: "MATCH", opponent: "ASM Volley" })).toBe("Match contre ASM Volley");
  });

  it("jour et heure à Paris", () => {
    const now = new Date("2026-12-09T10:00:00Z");
    expect(sessionWhen(new Date("2026-12-09T18:30:00Z"), now)).toBe("Aujourd'hui · 19h30");
    expect(sessionWhen(new Date("2026-12-12T14:00:00Z"), now)).toBe("samedi 12 décembre · 15h");
  });

  it("moment dans l'URL", () => {
    expect(momentFromSlug("avant")).toBe("BEFORE");
    expect(momentFromSlug("apres")).toBe("AFTER");
    expect(momentFromSlug("BEFORE")).toBeNull();
    expect(slugFromMoment("AFTER")).toBe("apres");
  });
});
