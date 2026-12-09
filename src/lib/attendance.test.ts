// Règles de présence (EF-10 à EF-12, RG-21) : règles pures, action avec base simulée, couche données.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  type Row = { [k: string]: any };
  const state = {
    role: "PLAYER",
    userId: "u1",
    members: [] as Row[],
    sessions: [] as Row[],
    attendances: [] as Row[],
    writes: 0,
  };
  return { state };
});
const { state } = h;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type W = { where: any };
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type U = { where: any; create: any; update: any };

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT:${url}`);
  },
}));
vi.mock("@/lib/session", () => ({
  requireRole: async (role: string) => {
    if (h.state.role !== role) throw new Error("REDIRECT:/accueil");
    return { id: h.state.userId, name: "Test", role };
  },
}));
vi.mock("@/lib/db", () => ({
  db: {
    teamMember: {
      findFirst: async ({ where }: W) => {
        const m = h.state.members.find((x) => x.userId === where.userId);
        return m ? { ...m, team: { id: m.teamId } } : null;
      },
      findMany: async ({ where }: W) =>
        h.state.members
          .filter((m) => m.teamId === where.teamId && m.role === "PLAYER")
          .map((m) => ({ userId: m.userId, user: { firstName: m.firstName } })),
    },
    teamSession: {
      findFirst: async ({ where }: W) => h.state.sessions.find((s) => s.id === where.id && s.teamId === where.teamId) ?? null,
      findMany: async ({ where }: W) =>
        h.state.sessions
          .filter((s) => s.teamId === where.teamId && s.date >= where.date.gte && s.date < where.date.lt)
          .sort((a, b) => a.date.getTime() - b.date.getTime()),
    },
    attendance: {
      findMany: async ({ where }: W) =>
        h.state.attendances.filter(
          (a) => where.sessionId.in.includes(a.sessionId) && h.state.sessions.find((s) => s.id === a.sessionId)?.teamId === where.session.teamId,
        ),
      upsert: async ({ where, create, update }: U) => {
        h.state.writes++;
        const k = where.sessionId_playerId;
        const existing = h.state.attendances.find((a) => a.sessionId === k.sessionId && a.playerId === k.playerId);
        if (existing) Object.assign(existing, update);
        else h.state.attendances.push({ ...create });
      },
    },
  },
}));

import { answerAttendanceAction } from "@/app/calendrier/actions";
import { canAnswerAttendance, summarizeAttendance, weekBounds } from "@/lib/attendance";
import { getAttendanceSummaries, getWeekSessions } from "@/lib/attendance-data";

const iso = (d: Date) => d.toISOString();

describe("canAnswerAttendance (RG-21)", () => {
  const start = new Date("2026-12-10T18:00:00Z");
  it("1 minute avant le début : vrai", () => expect(canAnswerAttendance(start, new Date("2026-12-10T17:59:00Z"))).toBe(true));
  it("pile à l'heure : faux", () => expect(canAnswerAttendance(start, new Date(start))).toBe(false));
  it("séance passée : faux", () => expect(canAnswerAttendance(start, new Date("2026-12-11T09:00:00Z"))).toBe(false));
});

describe("summarizeAttendance (EF-12)", () => {
  const players = Array.from({ length: 12 }, (_, i) => ({ id: `p${i + 1}` }));
  const answers = [
    ...[1, 2, 3, 4, 5, 6, 7].map((i) => ({ playerId: `p${i}`, status: "PRESENT" as const })),
    ...[8, 9].map((i) => ({ playerId: `p${i}`, status: "ABSENT" as const })),
  ];
  it("12 joueurs, 7 présents, 2 absents : 3 sans réponse", () => {
    const s = summarizeAttendance(players, answers);
    expect([s.present, s.absent, s.noAnswer]).toEqual([7, 2, 3]);
    expect(s.rows).toHaveLength(12);
  });
  it("un joueur sans ligne est NO_ANSWER, jamais ABSENT", () => {
    const s = summarizeAttendance(players, answers);
    expect(s.rows.find((r) => r.playerId === "p12")?.status).toBe("NO_ANSWER");
    expect(s.rows.find((r) => r.playerId === "p8")?.status).toBe("ABSENT");
  });
  it("une réponse d'un id hors effectif n'est pas comptée", () => {
    const s = summarizeAttendance([{ id: "a" }], [{ playerId: "zzz", status: "PRESENT" }]);
    expect([s.present, s.absent, s.noAnswer]).toEqual([0, 0, 1]);
  });
  it("aucun joueur : tout à zéro", () => {
    expect(summarizeAttendance([], [])).toEqual({ present: 0, absent: 0, noAnswer: 0, rows: [] });
  });
});

describe("weekBounds (lundi 00h, Europe/Paris)", () => {
  it("semaine d'hiver : lundi 7 déc. 00h Paris = 6 déc. 23h UTC", () => {
    const { start, end } = weekBounds(new Date("2026-12-09T12:00:00Z"));
    expect(iso(start)).toBe("2026-12-06T23:00:00.000Z");
    expect(iso(end)).toBe("2026-12-13T23:00:00.000Z");
  });
  it("semaine d'été : lundi 29 juin 00h Paris = 28 juin 22h UTC", () => {
    const { start, end } = weekBounds(new Date("2026-07-01T10:00:00Z"));
    expect(iso(start)).toBe("2026-06-28T22:00:00.000Z");
    expect(iso(end)).toBe("2026-07-05T22:00:00.000Z");
  });
  it("semaine du passage à l'heure d'été (29 mars 2026) : 167 heures", () => {
    const { start, end } = weekBounds(new Date("2026-03-25T12:00:00Z"));
    expect(iso(start)).toBe("2026-03-22T23:00:00.000Z");
    expect(iso(end)).toBe("2026-03-29T22:00:00.000Z");
    expect((end.getTime() - start.getTime()) / 3600000).toBe(167);
  });
  it("semaine du passage à l'heure d'hiver (25 oct. 2026) : 169 heures", () => {
    const { start, end } = weekBounds(new Date("2026-10-22T12:00:00Z"));
    expect(iso(start)).toBe("2026-10-18T22:00:00.000Z");
    expect(iso(end)).toBe("2026-10-25T23:00:00.000Z");
    expect((end.getTime() - start.getTime()) / 3600000).toBe(169);
  });
  it("dimanche 23h30 Paris est encore dans la semaine ; lundi 00h30 est dans la suivante", () => {
    expect(iso(weekBounds(new Date("2026-12-13T22:30:00Z")).start)).toBe("2026-12-06T23:00:00.000Z");
    expect(iso(weekBounds(new Date("2026-12-13T23:30:00Z")).start)).toBe("2026-12-13T23:00:00.000Z");
  });
  it("lundi pile 00h00 Paris ouvre la semaine", () => {
    expect(iso(weekBounds(new Date("2026-12-06T23:00:00Z")).start)).toBe("2026-12-06T23:00:00.000Z");
    expect(iso(weekBounds(new Date("2026-12-06T22:59:59Z")).start)).toBe("2026-11-29T23:00:00.000Z");
  });
  it("le décalage en semaines traverse un changement d'heure", () => {
    const prev = weekBounds(new Date("2026-03-30T12:00:00Z"), -1);
    expect(iso(prev.start)).toBe("2026-03-22T23:00:00.000Z");
    expect(iso(prev.end)).toBe("2026-03-29T22:00:00.000Z");
    const next = weekBounds(new Date("2026-03-25T12:00:00Z"), 1);
    expect(iso(next.start)).toBe("2026-03-29T22:00:00.000Z");
  });
});

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-10T12:00:00Z")); // jeudi
  state.role = "PLAYER";
  state.userId = "u1";
  state.writes = 0;
  state.attendances = [];
  state.members = [
    { userId: "c1", teamId: "t1", role: "COACH", firstName: "Marc" },
    { userId: "u1", teamId: "t1", role: "PLAYER", firstName: "Ines" },
    { userId: "u2", teamId: "t1", role: "PLAYER", firstName: "Lea" },
    { userId: "u3", teamId: "t1", role: "PLAYER", firstName: "Zoe" },
    { userId: "x1", teamId: "t2", role: "PLAYER", firstName: "Autre" },
  ];
  const mk = (id: string, teamId: string, date: string) => ({ id, teamId, type: "TRAINING", date: new Date(date), opponent: null, home: null });
  state.sessions = [
    mk("futur", "t1", "2026-12-10T18:00:00Z"),
    mk("passe", "t1", "2026-12-10T11:00:00Z"),
    mk("autre", "t2", "2026-12-10T18:00:00Z"),
    mk("sam", "t1", "2026-12-12T09:00:00Z"),
    mk("mardi", "t1", "2026-12-08T18:00:00Z"),
    mk("semaine-suivante", "t1", "2026-12-14T18:00:00Z"),
  ];
});
afterEach(() => vi.useRealTimers());

const fd = (o: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(o)) f.set(k, v);
  return f;
};
const answer = async (o: Record<string, string>) => {
  try {
    await answerAttendanceAction(fd(o));
    return null;
  } catch (e) {
    return (e as Error).message;
  }
};

describe("answerAttendanceAction (EF-11, RG-21)", () => {
  it("avant le début : crée la ligne du joueur connecté", async () => {
    expect(await answer({ sessionId: "futur", status: "PRESENT" })).toBeNull();
    expect(state.attendances).toHaveLength(1);
    expect(state.attendances[0]).toMatchObject({ sessionId: "futur", playerId: "u1", status: "PRESENT" });
  });
  it("second appel : mise à jour, pas de doublon", async () => {
    await answer({ sessionId: "futur", status: "PRESENT" });
    await answer({ sessionId: "futur", status: "ABSENT" });
    await answer({ sessionId: "futur", status: "ABSENT" });
    expect(state.attendances).toHaveLength(1);
    expect(state.attendances[0].status).toBe("ABSENT");
  });
  it("après le début : refus, aucune écriture", async () => {
    await answer({ sessionId: "passe", status: "PRESENT" });
    expect(state.writes).toBe(0);
    expect(state.attendances).toHaveLength(0);
  });
  it("pile à l'heure : refus, aucune écriture", async () => {
    vi.setSystemTime(new Date("2026-12-10T18:00:00Z"));
    await answer({ sessionId: "futur", status: "PRESENT" });
    expect(state.writes).toBe(0);
  });
  it("1 ms avant : accepté", async () => {
    vi.setSystemTime(new Date("2026-12-10T17:59:59.999Z"));
    await answer({ sessionId: "futur", status: "PRESENT" });
    expect(state.writes).toBe(1);
  });
  it("profil coach : refus, aucune écriture", async () => {
    state.role = "COACH";
    state.userId = "c1";
    expect(await answer({ sessionId: "futur", status: "PRESENT" })).toBe("REDIRECT:/accueil");
    expect(state.writes).toBe(0);
  });
  it("séance d'une autre équipe : refus, aucune écriture", async () => {
    await answer({ sessionId: "autre", status: "PRESENT" });
    expect(state.writes).toBe(0);
  });
  it("séance inexistante : aucune écriture", async () => {
    await answer({ sessionId: "nope", status: "PRESENT" });
    expect(state.writes).toBe(0);
  });
  it("un id de joueur forgé dans le formulaire est ignoré", async () => {
    await answer({ sessionId: "futur", status: "PRESENT", playerId: "u2", userId: "u2" });
    expect(state.attendances).toHaveLength(1);
    expect(state.attendances[0].playerId).toBe("u1");
  });
  it("statut invalide ou absent : refus, aucune écriture", async () => {
    await answer({ sessionId: "futur", status: "NO_ANSWER" });
    await answer({ sessionId: "futur", status: "present" });
    await answer({ sessionId: "futur", status: "" });
    await answer({ sessionId: "futur" });
    expect(state.writes).toBe(0);
  });
  it("joueur sans équipe : aucune écriture", async () => {
    state.members = [];
    await answer({ sessionId: "futur", status: "PRESENT" });
    expect(state.writes).toBe(0);
  });
});

describe("getWeekSessions / getAttendanceSummaries", () => {
  it("jeudi : séances de l'équipe du lundi au dimanche, par date, sans autre équipe ni autre semaine", async () => {
    const list = await getWeekSessions("t1", new Date("2026-12-10T12:00:00Z"));
    expect(list.map((s) => s.id)).toEqual(["mardi", "passe", "futur", "sam"]);
  });
  it("décalage d'une semaine", async () => {
    const list = await getWeekSessions("t1", new Date("2026-12-10T12:00:00Z"), 1);
    expect(list.map((s) => s.id)).toEqual(["semaine-suivante"]);
  });
  it("décompte : joueurs de l'équipe seulement, sans réponse = NO_ANSWER", async () => {
    state.attendances = [
      { sessionId: "futur", playerId: "u1", status: "PRESENT" },
      { sessionId: "futur", playerId: "u2", status: "ABSENT" },
      { sessionId: "futur", playerId: "x1", status: "PRESENT" },
    ];
    const m = await getAttendanceSummaries("t1", ["futur", "sam"]);
    const f = m.get("futur")!;
    expect([f.present, f.absent, f.noAnswer]).toEqual([1, 1, 1]);
    expect(f.rows.map((r) => [r.firstName, r.status])).toEqual([
      ["Ines", "PRESENT"],
      ["Lea", "ABSENT"],
      ["Zoe", "NO_ANSWER"],
    ]);
    const s = m.get("sam")!;
    expect([s.present, s.absent, s.noAnswer]).toEqual([0, 0, 3]);
  });
  it("une séance d'une autre équipe ne remonte aucune réponse", async () => {
    state.attendances = [{ sessionId: "autre", playerId: "x1", status: "PRESENT" }];
    const m = await getAttendanceSummaries("t1", ["autre"]);
    expect(m.get("autre")!.present).toBe(0);
  });
  it("aucune séance : Map vide", async () => {
    expect((await getAttendanceSummaries("t1", [])).size).toBe(0);
  });
});
