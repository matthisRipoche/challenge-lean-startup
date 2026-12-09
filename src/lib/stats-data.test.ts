// Couche données des stats : un joueur ne lit que ses actions, les matchs non terminés sont réservés au coach,
// pas de zéro pour un joueur non convoqué, classement nominatif pour le coach seulement.
import { beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => {
  type Row = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
  const state = {
    sessions: [] as Row[],
    actions: [] as Row[],
    callups: [] as Row[],
    types: [] as Row[],
    members: [] as Row[],
  };
  return { state };
});
const { state } = h;

vi.mock("server-only", () => ({}));
vi.mock("@/lib/team", () => ({ getMyTeam: async () => ({ id: "t1" }) }));
vi.mock("@/lib/db", () => {
  const match = (row: Record<string, any>, where: Record<string, any> = {}): boolean => // eslint-disable-line @typescript-eslint/no-explicit-any
    Object.entries(where).every(([k, v]) => {
      if (k === "actions") return h.state.actions.some((a) => a.sessionId === row.id);
      if (k === "session") {
        const s = h.state.sessions.find((x) => x.id === row.sessionId);
        return !!s && match(s, v);
      }
      if (k === "user") return true;
      if (v && typeof v === "object" && "not" in v) return row[k] !== v.not;
      if (v && typeof v === "object" && "in" in v) return v.in.includes(row[k]);
      return row[k] === v;
    });
  const table = (rows: () => Record<string, any>[]) => ({ // eslint-disable-line @typescript-eslint/no-explicit-any
    findMany: async ({ where }: { where?: Record<string, unknown> } = {}) => rows().filter((r) => match(r, where)),
    findFirst: async ({ where }: { where?: Record<string, unknown> } = {}) => rows().find((r) => match(r, where)) ?? null,
  });
  return {
    db: {
      teamSession: table(() => h.state.sessions),
      statAction: table(() => h.state.actions),
      callup: table(() => h.state.callups),
      statType: table(() => h.state.types),
      teamMember: table(() => h.state.members),
    },
  };
});

import { getMatchStats, getMyStats, getTeamStats } from "./stats-data";

const base = { teamId: "t1", type: "MATCH", opponent: "X", home: true };

beforeEach(() => {
  state.types = [
    { id: "att", teamId: "t1", name: "Attaque", code: "ATT", position: 1, archived: false },
    { id: "blo", teamId: "t1", name: "Bloc", code: "BLO", position: 2, archived: false },
  ];
  state.sessions = [
    { ...base, id: "m1", date: new Date("2026-12-01"), entryDoneAt: new Date("2026-12-02"), callupsPublishedAt: new Date() },
    { ...base, id: "m2", date: new Date("2026-12-08"), entryDoneAt: null, callupsPublishedAt: null },
  ];
  state.actions = [
    { sessionId: "m1", playerId: "A", statTypeId: "att", result: "SUCCESS" },
    { sessionId: "m1", playerId: "B", statTypeId: "att", result: "FAILURE" },
    { sessionId: "m1", playerId: "B", statTypeId: "att", result: "FAILURE" },
    { sessionId: "m1", playerId: "B", statTypeId: "blo", result: "SUCCESS" },
    { sessionId: "m1", playerId: "B", statTypeId: "blo", result: "SUCCESS" },
    { sessionId: "m2", playerId: "A", statTypeId: "blo", result: "FAILURE" },
  ];
  state.callups = [];
  state.members = [
    { teamId: "t1", userId: "A", user: { firstName: "Anna" } },
    { teamId: "t1", userId: "B", user: { firstName: "Bob" } },
  ];
});

describe("getMyStats", () => {
  it("ne compte que les actions du joueur, jamais celles d'un autre", async () => {
    const data = await getMyStats("A");
    expect(data!.matches).toHaveLength(1);
    expect(data!.matches[0].values.att).toEqual({ rate: 1, attempts: 1, successes: 1 });
    expect(data!.matches[0].values.blo).toEqual({ rate: null, attempts: 0, successes: 0 });
  });

  it("un match dont la saisie n'est pas terminée n'apparaît pas côté joueur", async () => {
    const data = await getMyStats("A");
    expect(data!.matches.map((m) => m.session.id)).toEqual(["m1"]);
  });

  it("joueur non convoqué : aucune valeur, pas de zéro", async () => {
    state.callups = [{ sessionId: "m1", playerId: "A", selected: false }];
    const [match] = (await getMyStats("A"))!.matches;
    expect(match.played).toBe(false);
    expect(match.values).toEqual({});
  });

  it("joueur sans aucune action sur le match : pas de stats", async () => {
    const [match] = (await getMyStats("C"))!.matches;
    expect(match.played).toBe(false);
    expect(match.values).toEqual({});
  });

  it("les types archivés sont ignorés", async () => {
    state.types[1].archived = true;
    const [match] = (await getMyStats("A"))!.matches;
    expect(Object.keys(match.values)).toEqual(["att"]);
  });
});

describe("getTeamStats", () => {
  it("le coach voit tous les matchs créés, même sans stat, avec l'état de la convocation", async () => {
    state.sessions.push({ ...base, id: "m3", date: new Date("2026-12-20"), entryDoneAt: null, callupsPublishedAt: null });
    const data = await getTeamStats("coach", true);
    expect(data!.matches.map((m) => [m.session.id, m.sent])).toEqual([["m1", true], ["m2", false], ["m3", false]]);
  });

  it("joueur : totaux d'équipe, aucun classement nominatif", async () => {
    const data = await getTeamStats("A", false);
    expect(data!.rankings).toBeNull();
    expect(data!.matches).toHaveLength(1);
    expect(data!.matches[0].values.att).toEqual({ rate: 1 / 3, attempts: 3, successes: 1 });
    expect(JSON.stringify(data)).not.toContain("Bob");
  });

  it("coach : voit aussi le match non terminé, avec le classement", async () => {
    const data = await getTeamStats("coach", true);
    expect(data!.matches.map((m) => m.session.id)).toEqual(["m1", "m2"]);
    expect(data!.rankings!.blo.map((r) => [r.firstName, r.rank])).toEqual([["Bob", 1], ["Anna", 2]]);
  });
});

describe("getMatchStats", () => {
  it("joueur : match non terminé introuvable", async () => {
    expect(await getMatchStats("A", false, "m2")).toBeNull();
  });

  it("coach : match non terminé visible", async () => {
    const data = await getMatchStats("coach", true, "m2");
    expect(data?.kind).toBe("coach");
  });

  it("joueur : ses propres valeurs seulement", async () => {
    const data = await getMatchStats("A", false, "m1");
    expect(data?.kind).toBe("player");
    expect(JSON.stringify(data)).not.toContain("Bob");
  });
});
