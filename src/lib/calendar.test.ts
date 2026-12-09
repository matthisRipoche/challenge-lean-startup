import { describe, expect, it } from "vitest";

import { dayKey, monthView, parseDay, weekView } from "@/lib/calendar";

const TODAY = "2026-12-09";

describe("dayKey (heure de Paris)", () => {
  it("23h30 UTC est déjà le lendemain à Paris", () => expect(dayKey(new Date("2026-12-09T23:30:00Z"))).toBe("2026-12-10"));
});

describe("parseDay (EF-10)", () => {
  it.each([undefined, "", "abc", "2026-02-30", "2026-13-01", "2030-01-01", "2024-01-01"])("%o : aujourd'hui", (value) => {
    expect(parseDay(value, TODAY)).toBe(TODAY);
  });
  it("un jour valide est gardé, la première valeur d'une liste aussi", () => {
    expect(parseDay("2027-01-15", TODAY)).toBe("2027-01-15");
    expect(parseDay(["2026-11-02", "2026-12-01"], TODAY)).toBe("2026-11-02");
  });
});

describe("monthView (EF-10)", () => {
  it("décembre 2026 : 5 semaines, du lundi 30 novembre au dimanche 3 janvier", () => {
    const view = monthView(TODAY, TODAY);
    expect(view.label).toBe("Décembre 2026");
    expect(view.cells).toHaveLength(35);
    expect(view.cells[0]).toEqual({ day: "2026-11-30", n: 30, inMonth: false });
    expect(view.cells[34]).toEqual({ day: "2027-01-03", n: 3, inMonth: false });
    expect(view.cells.filter((c) => c.inMonth)).toHaveLength(31);
  });
  it("bornes du mois à minuit, heure de Paris", () => {
    const { start, end } = monthView(TODAY, TODAY).range;
    expect([start.toISOString(), end.toISOString()]).toEqual(["2026-11-30T23:00:00.000Z", "2026-12-31T23:00:00.000Z"]);
  });
  it("mois avec changement d'heure : début en hiver, fin en été", () => {
    const { start, end } = monthView("2026-03-15", TODAY).range;
    expect([start.toISOString(), end.toISOString()]).toEqual(["2026-02-28T23:00:00.000Z", "2026-03-31T22:00:00.000Z"]);
  });
  it("mois voisins : le 1er, ou aujourd'hui pour le mois en cours", () => {
    expect(monthView(TODAY, TODAY).previous).toBe("2026-11-01");
    expect(monthView(TODAY, TODAY).next).toBe("2027-01-01");
    expect(monthView("2027-01-20", TODAY).previous).toBe(TODAY);
  });
});

describe("weekView (agenda du coach)", () => {
  it("va du lundi au dimanche, à l'heure de Paris", () => {
    const week = weekView("2026-12-10");
    expect(week.label).toBe("Semaine du 7 au 13 décembre");
    expect(week.range.start.toISOString()).toBe("2026-12-06T23:00:00.000Z");
    expect(week.range.end.toISOString()).toBe("2026-12-13T23:00:00.000Z");
    expect([week.previous, week.next]).toEqual(["2026-12-03", "2026-12-17"]);
  });

  it("nomme les deux mois quand la semaine est à cheval", () => {
    expect(weekView("2027-01-03").label).toBe("Semaine du 28 décembre au 3 janvier");
  });
});
