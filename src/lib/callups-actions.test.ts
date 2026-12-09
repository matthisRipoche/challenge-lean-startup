// publishCallupsAction et couche données des convocations : coach de l'équipe seulement, publication
// atomique, un joueur ne lit que sa propre ligne (RG-22, RG-23).
import { beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => {
  type Row = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
  const state = {
    role: "COACH",
    userId: "coach1",
    teamId: "t1",
    failCreate: false,
    sessions: [] as Row[],
    members: [] as Row[],
    callups: [] as Row[],
  };
  return { state };
});
const { state } = h;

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
vi.mock("@/lib/db", () => {
  const match = (row: Record<string, any>, where: Record<string, any> = {}): boolean => // eslint-disable-line @typescript-eslint/no-explicit-any
    Object.entries(where).every(([k, v]) => {
      if (k === "session") {
        const s = h.state.sessions.find((x) => x.id === row.sessionId);
        return !!s && match(s, v);
      }
      if (v && typeof v === "object" && "not" in v) return row[k] !== v.not;
      return row[k] === v;
    });
  const tx = {
    callup: {
      deleteMany: async ({ where }: { where: Record<string, unknown> }) => {
        h.state.callups = h.state.callups.filter((c) => !match(c, where));
      },
      createMany: async ({ data }: { data: Record<string, unknown>[] }) => {
        data.forEach((d, i) => {
          if (h.state.failCreate && i === 1) throw new Error("boom");
          h.state.callups.push({ ...d });
        });
      },
      findFirst: async ({ where }: { where: Record<string, unknown> }) => h.state.callups.find((c) => match(c, where)) ?? null,
    },
    teamSession: {
      findFirst: async ({ where }: { where: Record<string, unknown> }) => h.state.sessions.find((s) => match(s, where)) ?? null,
      update: async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => {
        Object.assign(h.state.sessions.find((s) => s.id === where.id)!, data);
      },
    },
    teamMember: {
      findFirst: async ({ where }: { where: Record<string, unknown> }) => {
        const m = h.state.members.find((x) => match(x, where));
        return m ? { ...m, team: { id: m.teamId } } : null;
      },
      findMany: async ({ where }: { where: { teamId: string } }) => h.state.members.filter((m) => m.teamId === where.teamId && m.role === "PLAYER"),
    },
  };
  return {
    db: {
      ...tx,
      $transaction: async (fn: (t: typeof tx) => Promise<void>) => {
        const snapshot = { callups: h.state.callups.map((c) => ({ ...c })), sessions: h.state.sessions.map((s) => ({ ...s })) };
        try {
          await fn(tx);
        } catch (error) {
          h.state.callups = snapshot.callups;
          h.state.sessions = snapshot.sessions;
          throw error;
        }
      },
    },
  };
});
vi.mock("@/lib/team", () => ({
  getMyTeam: async (userId: string) => {
    const m = h.state.members.find((x) => x.userId === userId);
    return m ? { id: m.teamId } : null;
  },
  requireCoachTeam: async () => {
    if (h.state.role !== "COACH") throw new Error("REDIRECT:/accueil");
    const m = h.state.members.find((x) => x.userId === h.state.userId);
    if (!m) throw new Error("REDIRECT:/equipe");
    return { user: { id: h.state.userId }, team: { id: m.teamId } };
  },
}));

import { publishCallupsAction } from "@/app/convocations/actions";
import { getMyCallup } from "@/lib/callups-data";

const FUTURE = new Date(Date.now() + 3 * 86400000);
const PAST = new Date(Date.now() - 3 * 86400000);

function form(sessionId: string, picks: Record<string, string | null>) {
  const fd = new FormData();
  fd.set("sessionId", sessionId);
  for (const [id, reason] of Object.entries(picks)) {
    fd.append("playerId", id);
    if (reason === null) fd.append("selected", id);
    else fd.set(`justification-${id}`, reason);
  }
  return fd;
}

beforeEach(() => {
  state.role = "COACH";
  state.userId = "coach1";
  state.failCreate = false;
  state.sessions = [
    { id: "m1", teamId: "t1", type: "MATCH", date: FUTURE, callupsPublishedAt: null },
    { id: "m0", teamId: "t1", type: "MATCH", date: PAST, callupsPublishedAt: PAST },
    { id: "x1", teamId: "t2", type: "MATCH", date: FUTURE, callupsPublishedAt: null },
  ];
  state.members = [
    { userId: "coach1", teamId: "t1", role: "COACH" },
    { userId: "lea", teamId: "t1", role: "PLAYER" },
    { userId: "lucas", teamId: "t1", role: "PLAYER" },
    { userId: "ines", teamId: "t1", role: "PLAYER" },
    { userId: "coach2", teamId: "t2", role: "COACH" },
  ];
  state.callups = [
    { sessionId: "m0", playerId: "lea", selected: false, justification: "On fait tourner." },
    { sessionId: "m0", playerId: "lucas", selected: false, justification: "Secret de Lucas." },
    { sessionId: "m0", playerId: "ines", selected: true, justification: null },
  ];
});

describe("publishCallupsAction", () => {
  it("cas valide : toutes les lignes et la date de publication", async () => {
    const res = await publishCallupsAction(undefined, form("m1", { lea: null, lucas: "Tu joues dimanche.", ines: null }));
    expect(res?.status).toBe("ok");
    const rows = state.callups.filter((c) => c.sessionId === "m1");
    expect(rows).toHaveLength(3);
    expect(rows.find((r) => r.playerId === "lucas")).toMatchObject({ selected: false, justification: "Tu joues dimanche." });
    expect(rows.find((r) => r.playerId === "lea")).toMatchObject({ selected: true, justification: null });
    expect(state.sessions.find((s) => s.id === "m1")!.callupsPublishedAt).toBeInstanceOf(Date);
  });

  it("justification manquante : erreur, aucune écriture", async () => {
    const res = await publishCallupsAction(undefined, form("m1", { lea: null, lucas: "  ", ines: null }));
    expect(res).toMatchObject({ status: "error", playerIds: ["lucas"] });
    expect(state.callups.filter((c) => c.sessionId === "m1")).toHaveLength(0);
    expect(state.sessions.find((s) => s.id === "m1")!.callupsPublishedAt).toBeNull();
  });

  it("échec en cours d'écriture : rollback complet", async () => {
    state.failCreate = true;
    await expect(publishCallupsAction(undefined, form("m1", { lea: null, lucas: null, ines: null }))).rejects.toThrow("boom");
    expect(state.callups.filter((c) => c.sessionId === "m1")).toHaveLength(0);
    expect(state.sessions.find((s) => s.id === "m1")!.callupsPublishedAt).toBeNull();
  });

  it("republier remplace la publication précédente", async () => {
    await publishCallupsAction(undefined, form("m1", { lea: null, lucas: null, ines: null }));
    await publishCallupsAction(undefined, form("m1", { lea: "Choix du coach.", lucas: null, ines: null }));
    const rows = state.callups.filter((c) => c.sessionId === "m1");
    expect(rows).toHaveLength(3);
    expect(rows.find((r) => r.playerId === "lea")).toMatchObject({ selected: false, justification: "Choix du coach." });
  });

  it("match d'une autre équipe : refus, aucune écriture", async () => {
    const res = await publishCallupsAction(undefined, form("x1", { lea: null, lucas: null, ines: null }));
    expect(res?.status).toBe("error");
    expect(state.callups.filter((c) => c.sessionId === "x1")).toHaveLength(0);
  });

  it("coach d'une autre équipe : son équipe n'a pas ce match", async () => {
    state.userId = "coach2";
    const res = await publishCallupsAction(undefined, form("m1", { lea: null, lucas: null, ines: null }));
    expect(res?.status).toBe("error");
    expect(state.callups.filter((c) => c.sessionId === "m1")).toHaveLength(0);
  });

  it("match déjà commencé : refus", async () => {
    const res = await publishCallupsAction(undefined, form("m0", { lea: null, lucas: null, ines: null }));
    expect(res?.status).toBe("error");
    expect(state.callups.find((c) => c.playerId === "lucas")!.justification).toBe("Secret de Lucas.");
  });

  it("profil joueur : refus", async () => {
    state.role = "PLAYER";
    state.userId = "lea";
    await expect(publishCallupsAction(undefined, form("m1", { lea: null, lucas: null, ines: null }))).rejects.toThrow("REDIRECT:/accueil");
    expect(state.callups.filter((c) => c.sessionId === "m1")).toHaveLength(0);
  });
});

describe("getMyCallup", () => {
  it("match publié : Léa voit sa propre justification", async () => {
    expect(await getMyCallup("lea", "m0")).toEqual({ selected: false, justification: "On fait tourner." });
  });

  it("ne renvoie jamais la ligne d'un autre joueur (aucune fuite)", async () => {
    for (const player of ["lea", "ines", "coach1"]) {
      const json = JSON.stringify(await getMyCallup(player, "m0"));
      expect(json).not.toContain("Secret de Lucas");
      expect(json).not.toContain("lucas");
    }
    expect(await getMyCallup("ines", "m0")).toEqual({ selected: true, justification: null });
  });

  it("match à venir non publié : null, même si des lignes existent", async () => {
    expect(await getMyCallup("lea", "m1")).toBeNull();
    state.callups.push({ sessionId: "m1", playerId: "lea", selected: false, justification: "Brouillon." });
    expect(await getMyCallup("lea", "m1")).toBeNull();
  });

  it("match d'une autre équipe : null", async () => {
    state.sessions.find((s) => s.id === "x1")!.callupsPublishedAt = PAST;
    state.callups.push({ sessionId: "x1", playerId: "lea", selected: true, justification: null });
    expect(await getMyCallup("lea", "x1")).toBeNull();
  });
});
