// Actions de saisie : coach de l'équipe seulement, joueur retenu, type actif de l'équipe, annulation et correction,
// saisie terminée, avis du coach (EF-30, EF-31, EF-57).
import { beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => {
  type Row = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
  const state = {
    role: "COACH",
    sessions: [] as Row[],
    actions: [] as Row[],
    callups: [] as Row[],
    types: [] as Row[],
    members: [] as Row[],
    reviews: [] as Row[],
    seq: 0,
  };
  return { state };
});
const { state } = h;

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/session", () => ({
  requireRole: async (role: string) => {
    if (h.state.role !== role) throw new Error("REDIRECT:/accueil");
    return { id: "coach", role };
  },
}));
vi.mock("@/lib/db", () => {
  const match = (row: Record<string, any>, where: Record<string, any> = {}): boolean => // eslint-disable-line @typescript-eslint/no-explicit-any
    Object.entries(where).every(([k, v]) => {
      if (k === "user") return true;
      if (k === "session") {
        const s = h.state.sessions.find((x) => x.id === row.sessionId);
        return !!s && match(s, v);
      }
      if (v && typeof v === "object" && "not" in v) return row[k] !== v.not;
      if (v && typeof v === "object" && "in" in v) return (v.in as unknown[]).includes(row[k]);
      return row[k] === v;
    });
  return {
    db: {
      teamSession: {
        findFirst: async ({ where }: { where: Record<string, unknown> }) => h.state.sessions.find((s) => match(s, where)) ?? null,
        updateMany: async ({ where, data }: { where: Record<string, unknown>; data: Record<string, unknown> }) => {
          const rows = h.state.sessions.filter((s) => match(s, where));
          rows.forEach((r) => Object.assign(r, data));
          return { count: rows.length };
        },
      },
      teamMember: {
        findFirst: async ({ where }: { where: Record<string, unknown> }) => h.state.members.find((m) => match(m, where)) ?? null,
        // Mes équipes (listMyTeams du vrai @/lib/team).
        findMany: async ({ where }: { where: { userId: string } }) =>
          h.state.members.filter((m) => m.userId === where.userId).map((m) => ({ team: { id: m.teamId } })),
      },
      statType: { findFirst: async ({ where }: { where: Record<string, unknown> }) => h.state.types.find((t) => match(t, where)) ?? null },
      callup: { findFirst: async ({ where }: { where: Record<string, unknown> }) => h.state.callups.find((c) => match(c, where)) ?? null },
      statAction: {
        create: async ({ data }: { data: Record<string, unknown> }) => {
          h.state.actions.push({ id: `a${++h.state.seq}`, createdAt: h.state.seq, ...data });
        },
        findFirst: async ({ where, orderBy }: { where: Record<string, unknown>; orderBy?: unknown }) => {
          const rows = h.state.actions.filter((a) => match(a, where));
          return (orderBy ? rows.sort((a, b) => b.createdAt - a.createdAt) : rows)[0] ?? null;
        },
        delete: async ({ where }: { where: { id: string } }) => {
          h.state.actions = h.state.actions.filter((a) => a.id !== where.id);
        },
      },
      coachMatchReview: {
        upsert: async ({ where, create, update }: { where: { sessionId: string }; create: Record<string, unknown>; update: Record<string, unknown> }) => {
          const row = h.state.reviews.find((r) => r.sessionId === where.sessionId);
          if (row) Object.assign(row, update);
          else h.state.reviews.push({ ...create });
        },
      },
    },
  };
});

import { addStatActionAction, deleteStatActionAction, markEntryDoneAction, saveCoachReviewAction, undoLastStatActionAction } from "@/app/saisie/actions";

const tap = (over: Record<string, unknown> = {}) => ({ sessionId: "m1", playerId: "A", statTypeId: "att", result: "SUCCESS", ...over });
const form = (rating: string, comment = "") => {
  const f = new FormData();
  f.set("sessionId", "m1");
  f.set("rating", rating);
  f.set("comment", comment);
  return f;
};

beforeEach(() => {
  state.role = "COACH";
  state.seq = 0;
  state.sessions = [
    { id: "m1", teamId: "t1", type: "MATCH", entryDoneAt: null, callupsPublishedAt: new Date() },
    { id: "other", teamId: "t2", type: "MATCH", entryDoneAt: null, callupsPublishedAt: null },
  ];
  state.members = [{ teamId: "t1", userId: "coach" }, { teamId: "t1", userId: "A" }, { teamId: "t1", userId: "B" }];
  state.types = [
    { id: "att", teamId: "t1", mode: "SUCCESS", archived: false },
    { id: "blo", teamId: "t1", mode: "COUNTER", archived: false },
    { id: "old", teamId: "t1", mode: "COUNTER", archived: true },
    { id: "foreign", teamId: "t2", mode: "COUNTER", archived: false },
  ];
  state.callups = [{ sessionId: "m1", playerId: "B", selected: false }];
  state.actions = [];
  state.reviews = [];
});

describe("addStatActionAction", () => {
  it("un coach saisit un tap", async () => {
    expect(await addStatActionAction(tap())).toEqual({ ok: true });
    expect(state.actions).toHaveLength(1);
  });
  it("un profil joueur est refusé, rien n'est écrit", async () => {
    state.role = "PLAYER";
    await expect(addStatActionAction(tap())).rejects.toThrow("REDIRECT");
    expect(state.actions).toHaveLength(0);
  });
  it("joueur non retenu : refusé", async () => {
    expect((await addStatActionAction(tap({ playerId: "B" }))).ok).toBe(false);
    expect(state.actions).toHaveLength(0);
  });
  it("type d'une autre équipe : refusé", async () => {
    expect((await addStatActionAction(tap({ statTypeId: "foreign", result: null }))).ok).toBe(false);
  });
  it("match d'une autre équipe : refusé", async () => {
    expect((await addStatActionAction(tap({ sessionId: "other" }))).ok).toBe(false);
  });
  it("joueur hors équipe : refusé", async () => {
    expect((await addStatActionAction(tap({ playerId: "Z" }))).ok).toBe(false);
  });
  it("type archivé, compteur avec résultat, réussite sans résultat : refusés", async () => {
    expect((await addStatActionAction(tap({ statTypeId: "old", result: null }))).ok).toBe(false);
    expect((await addStatActionAction(tap({ statTypeId: "blo", result: "SUCCESS" }))).ok).toBe(false);
    expect((await addStatActionAction(tap({ result: null }))).ok).toBe(false);
    expect(state.actions).toHaveLength(0);
  });
  it("entrée mal formée : refusée", async () => {
    expect((await addStatActionAction({ nope: 1 })).ok).toBe(false);
  });
});

describe("undoLastStatActionAction et deleteStatActionAction", () => {
  it("annule le dernier tap et laisse les autres", async () => {
    await addStatActionAction(tap());
    await addStatActionAction(tap({ result: "FAILURE" }));
    expect(await undoLastStatActionAction("m1")).toEqual({ ok: true });
    expect(state.actions.map((a) => a.result)).toEqual(["SUCCESS"]);
  });
  it("rien à annuler", async () => {
    expect((await undoLastStatActionAction("m1")).ok).toBe(false);
  });
  it("annuler sur un match d'une autre équipe : refusé", async () => {
    state.actions.push({ id: "x", createdAt: 1, sessionId: "other", playerId: "A", statTypeId: "att", result: "SUCCESS" });
    expect((await undoLastStatActionAction("other")).ok).toBe(false);
    expect(state.actions).toHaveLength(1);
  });
  it("corrige : supprime une action de son équipe seulement", async () => {
    await addStatActionAction(tap());
    state.actions.push({ id: "foreign-a", createdAt: 9, sessionId: "other", playerId: "A", statTypeId: "att", result: "SUCCESS" });
    // Action d'une autre équipe : ni via mon match, ni via le sien.
    expect((await deleteStatActionAction("m1", "foreign-a")).ok).toBe(false);
    expect((await deleteStatActionAction("other", "foreign-a")).ok).toBe(false);
    expect(await deleteStatActionAction("m1", "a1")).toEqual({ ok: true });
    expect(state.actions.map((a) => a.id)).toEqual(["foreign-a"]);
  });
});

describe("markEntryDoneAction", () => {
  it("renseigne entryDoneAt, donc le match devient visible au joueur", async () => {
    expect(await markEntryDoneAction("m1")).toEqual({ ok: true });
    expect(state.sessions[0].entryDoneAt).toBeInstanceOf(Date);
  });
  it("match d'une autre équipe : refusé", async () => {
    expect((await markEntryDoneAction("other")).ok).toBe(false);
    expect(state.sessions[1].entryDoneAt).toBeNull();
  });
});

describe("saveCoachReviewAction", () => {
  it("crée puis met à jour le même avis", async () => {
    expect((await saveCoachReviewAction(undefined, form("4", "ok")))?.status).toBe("ok");
    expect((await saveCoachReviewAction(undefined, form("2")))?.status).toBe("ok");
    expect(state.reviews).toEqual([{ sessionId: "m1", rating: 2, comment: null }]);
  });
  it("note 0 ou 6 : refusée", async () => {
    expect((await saveCoachReviewAction(undefined, form("0")))?.status).toBe("error");
    expect((await saveCoachReviewAction(undefined, form("6")))?.status).toBe("error");
    expect(state.reviews).toHaveLength(0);
  });
  it("profil joueur : refusé", async () => {
    state.role = "PLAYER";
    await expect(saveCoachReviewAction(undefined, form("3"))).rejects.toThrow("REDIRECT");
    expect(state.reviews).toHaveLength(0);
  });
});
