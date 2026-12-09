import { describe, expect, it } from "vitest";

import { parisToDate, validateNewSession } from "./new-session";

const now = new Date("2026-12-09T12:00:00Z");
const base = { type: "MATCH" as const, date: "2026-12-12", time: "15:00", opponent: "VBC Pantin", venue: "home" };

describe("parisToDate", () => {
  it("hiver : Paris = UTC+1", () => {
    expect(parisToDate("2026-12-10", "19:30")?.toISOString()).toBe("2026-12-10T18:30:00.000Z");
  });
  it("été : Paris = UTC+2", () => {
    expect(parisToDate("2026-07-10", "19:30")?.toISOString()).toBe("2026-07-10T17:30:00.000Z");
  });
  it("date ou heure inexistante : null", () => {
    expect(parisToDate("2026-02-31", "10:00")).toBeNull();
    expect(parisToDate("2026-12-10", "24:00")).toBeNull();
    expect(parisToDate("2026-12-10", "10:60")).toBeNull();
    expect(parisToDate("", "")).toBeNull();
    expect(parisToDate("10/12/2026", "10:00")).toBeNull();
  });
});

describe("validateNewSession", () => {
  it("match valide", () => {
    const r = validateNewSession(base, now);
    expect(r).toMatchObject({ ok: true, data: { type: "MATCH", opponent: "VBC Pantin", home: true } });
  });
  it("extérieur : home false", () => {
    expect(validateNewSession({ ...base, venue: "away" }, now)).toMatchObject({ ok: true, data: { home: false } });
  });
  it("match sans adversaire : refusé", () => {
    expect(validateNewSession({ ...base, opponent: "  " }, now).ok).toBe(false);
  });
  it("match sans domicile ou extérieur : refusé", () => {
    expect(validateNewSession({ ...base, venue: "" }, now).ok).toBe(false);
  });
  it("adversaire trop long : refusé", () => {
    expect(validateNewSession({ ...base, opponent: "a".repeat(61) }, now).ok).toBe(false);
  });
  it("entraînement : ni adversaire ni domicile", () => {
    expect(validateNewSession({ ...base, type: "TRAINING", opponent: "x", venue: "home" }, now)).toMatchObject({
      ok: true,
      data: { type: "TRAINING", opponent: null, home: null },
    });
  });
  it("type inconnu : refusé", () => {
    expect(validateNewSession({ ...base, type: "AUTRE" as never }, now).ok).toBe(false);
  });
  it("date trop ancienne ou trop lointaine : refusée", () => {
    expect(validateNewSession({ ...base, date: "2026-10-01" }, now).ok).toBe(false);
    expect(validateNewSession({ ...base, date: "2028-01-01" }, now).ok).toBe(false);
  });
  it("un match d'il y a quelques jours est accepté (saisie des stats)", () => {
    expect(validateNewSession({ ...base, date: "2026-12-05" }, now).ok).toBe(true);
  });
});
