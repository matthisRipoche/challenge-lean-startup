import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT:${url}`);
  },
}));

type Row = Record<string, unknown>;
const { requireRole, state, tx } = vi.hoisted(() => {
  const state = { teams: [] as Record<string, unknown>[], members: [] as Record<string, unknown>[], types: [] as Record<string, unknown>[], actions: [] as Record<string, unknown>[], failTeamCreate: 0, seq: 0 };
  const uniq = (): Error => Object.assign(new Error("unique"), { code: "P2002" });

  const tx = {
    team: {
      create: vi.fn(async ({ data }: { data: Row }) => {
        if (state.failTeamCreate > 0) {
          state.failTeamCreate--;
          throw uniq();
        }
        if (state.teams.some((t) => t.invitationCode === data.invitationCode)) throw uniq();
        const row = { id: `team${++state.seq}`, ...data };
        state.teams.push(row);
        return row;
      }),
    },
    teamMember: {
      create: vi.fn(async ({ data }: { data: Row }) => {
        if (state.members.some((m) => m.teamId === data.teamId && m.userId === data.userId)) throw uniq();
        const row = { id: `m${++state.seq}`, ...data };
        state.members.push(row);
        return row;
      }),
    },
    statType: {
      createMany: vi.fn(async ({ data }: { data: Row[] }) => {
        state.types.push(...data.map((d) => ({ id: `t${++state.seq}`, ...d })));
      }),
    },
  };


  return { requireRole: vi.fn(), state, tx };
});
vi.mock("@/lib/session", () => ({ requireRole: (...a: unknown[]) => requireRole(...a) }));

vi.mock("@/lib/db", () => ({
  db: {
    $transaction: vi.fn(async (fn: (t: typeof tx) => unknown) => fn(tx)),
    team: {
      findUnique: vi.fn(async ({ where }: { where: Row }) => state.teams.find((t) => t.invitationCode === where.invitationCode) ?? null),
      update: vi.fn(async ({ where, data }: { where: Row; data: Row }) => {
        const t = state.teams.find((x) => x.id === where.id)!;
        Object.assign(t, data);
        return t;
      }),
    },
    sharingChoice: { deleteMany: vi.fn() },
    teamMember: {
      findMany: vi.fn(async ({ where }: { where: Row }) =>
        state.members.filter((x) => x.userId === where.userId).map((m) => ({ ...m, team: state.teams.find((t) => t.id === m.teamId) }))),
      findFirst: vi.fn(async ({ where }: { where: { id: string; teamId: string; userId: { not: string } } }) =>
        state.members.find((m) => m.id === where.id && m.teamId === where.teamId && m.userId !== where.userId.not) ?? null),
      create: tx.teamMember.create,
      deleteMany: vi.fn(async ({ where }: { where: { id: string; teamId: string; userId: { not: string } } }) => {
        const before = state.members.length;
        state.members = state.members.filter(
          (m) => !(m.id === where.id && m.teamId === where.teamId && m.userId !== where.userId.not),
        );
        return { count: before - state.members.length };
      }),
    },
    statType: {
      findFirst: vi.fn(async ({ where }: { where: Row }) => state.types.find((t) => t.id === where.id && t.teamId === where.teamId) ?? null),
    },
    statAction: {
      count: vi.fn(async ({ where }: { where: Row }) => state.actions.filter((a) => a.statTypeId === where.statTypeId).length),
    },
  },
}));

import { SPORT_TEMPLATES } from "./stat-templates";
import {
  createTeamWithTypes,
  getStatTypeForCoach,
  isStatTypeUsed,
  joinTeamByCode,
  regenerateInvitationCode,
  removeMember,
  requireCoachTeam,
} from "./team";

beforeEach(() => {
  state.teams = [];
  state.members = [];
  state.types = [];
  state.actions = [];
  state.failTeamCreate = 0;
  state.seq = 0;
  requireRole.mockReset();
});

describe("createTeamWithTypes", () => {
  it("volley + ATT, REC : 2 types aux positions 0 et 1, mode du modèle, non archivés", async () => {
    const { id } = await createTeamWithTypes("coach1", { name: "Aigles", sport: "volley", typeCodes: ["ATT", "REC"] });
    const types = state.types.filter((t) => t.teamId === id);
    expect(types.map((t) => [t.name, t.code, t.mode, t.position, t.archived])).toEqual([
      ["Attaque", "ATT", "SUCCESS", 0, false],
      ["Réception", "REC", "SUCCESS", 1, false],
    ]);
  });
  it("positions 0..4 pour le volley complet, dans l'ordre du modèle", async () => {
    await createTeamWithTypes("c", { name: "A", sport: "volley", typeCodes: ["ATT", "REC", "SRV", "BLO", "FAU"] });
    expect(state.types.map((t) => t.position)).toEqual([0, 1, 2, 3, 4]);
    expect(state.types.find((t) => t.code === "BLO")?.mode).toBe("COUNTER");
  });
  it("« autre » sans code : aucun type", async () => {
    await createTeamWithTypes("c", { name: "A", sport: "autre", typeCodes: [] });
    expect(state.types).toHaveLength(0);
  });
  it("le coach devient membre, le code fait 6 caractères", async () => {
    const { id } = await createTeamWithTypes("coach1", { name: "A", sport: "autre", typeCodes: [] });
    expect(state.members).toMatchObject([{ teamId: id, userId: "coach1" }]);
    expect(state.teams[0].invitationCode).toMatch(/^[2-9A-HJKMNP-Z]{6}$/);
  });
  it("copie sans référence au modèle : modifier le modèle ne change pas les types créés", async () => {
    await createTeamWithTypes("c", { name: "A", sport: "volley", typeCodes: ["ATT"] });
    for (const row of state.types) expect(Object.keys(row).sort()).toEqual(["archived", "code", "id", "mode", "name", "position", "teamId"]);
    const original = SPORT_TEMPLATES[0].types[0].name;
    SPORT_TEMPLATES[0].types[0].name = "Renommé";
    try {
      expect(state.types[0].name).toBe("Attaque");
    } finally {
      SPORT_TEMPLATES[0].types[0].name = original;
    }
  });
  it("un coach peut créer une deuxième équipe", async () => {
    await createTeamWithTypes("c", { name: "A", sport: "autre", typeCodes: [] });
    await createTeamWithTypes("c", { name: "B", sport: "autre", typeCodes: [] });
    expect(state.members.filter((m) => m.userId === "c")).toHaveLength(2);
  });
  it("réessaie sur collision du code (P2002) puis réussit", async () => {
    state.failTeamCreate = 3;
    await expect(createTeamWithTypes("c", { name: "A", sport: "autre", typeCodes: [] })).resolves.toBeDefined();
  });
  it("abandonne après 5 collisions", async () => {
    state.failTeamCreate = 5;
    await expect(createTeamWithTypes("c", { name: "A", sport: "autre", typeCodes: [] })).rejects.toBeDefined();
  });
});

describe("joinTeamByCode", () => {
  beforeEach(async () => {
    await createTeamWithTypes("coach1", { name: "A", sport: "autre", typeCodes: [] });
    state.teams[0].invitationCode = "ABC234";
    await createTeamWithTypes("coach2", { name: "B", sport: "autre", typeCodes: [] });
    state.teams[1].invitationCode = "XYZ789";
  });
  it("code inconnu : code-invalide", async () => {
    expect(await joinTeamByCode("p1", "AAAAAA")).toEqual({ ok: false, reason: "code-invalide" });
  });
  it("cas nominal : crée un TeamMember", async () => {
    expect(await joinTeamByCode("p1", "ABC234")).toEqual({ ok: true, teamId: state.teams[0].id });
    expect(state.members.some((m) => m.userId === "p1" && m.teamId === state.teams[0].id)).toBe(true);
  });
  it("déjà membre de cette équipe : deja-membre", async () => {
    await joinTeamByCode("p1", "ABC234");
    expect(await joinTeamByCode("p1", "ABC234")).toEqual({ ok: false, reason: "deja-membre" });
    expect(state.members.filter((m) => m.userId === "p1")).toHaveLength(1);
  });
  it("membre d'une équipe, peut en rejoindre une autre", async () => {
    await joinTeamByCode("p1", "ABC234");
    expect(await joinTeamByCode("p1", "XYZ789")).toEqual({ ok: true, teamId: state.teams[1].id });
    expect(state.members.filter((m) => m.userId === "p1")).toHaveLength(2);
  });
});

describe("EF-12 : code régénéré et retrait", () => {
  it("l'ancien code ne marche plus après régénération", async () => {
    const { id } = await createTeamWithTypes("coach1", { name: "A", sport: "autre", typeCodes: [] });
    state.teams[0].invitationCode = "ABC234";
    await regenerateInvitationCode(id);
    expect(state.teams[0].invitationCode).not.toBe("ABC234");
    expect(await joinTeamByCode("p1", "ABC234")).toEqual({ ok: false, reason: "code-invalide" });
  });
  it("retire un joueur, pas le coach, pas un membre d'une autre équipe", async () => {
    const a = await createTeamWithTypes("coachA", { name: "A", sport: "autre", typeCodes: [] });
    const b = await createTeamWithTypes("coachB", { name: "B", sport: "autre", typeCodes: [] });
    state.teams[0].invitationCode = "ABC234";
    await joinTeamByCode("p1", "ABC234");
    const coachMember = state.members.find((m) => m.userId === "coachA")!.id as string;
    const player = state.members.find((m) => m.userId === "p1")!.id as string;

    await removeMember(a.id, "coachA", coachMember);
    expect(state.members.some((m) => m.id === coachMember)).toBe(true);

    await removeMember(b.id, "coachB", player); // coach d'une autre équipe
    expect(state.members.some((m) => m.id === player)).toBe(true);

    await removeMember(a.id, "coachA", player);
    expect(state.members.some((m) => m.id === player)).toBe(false);
  });
});

describe("getStatTypeForCoach / isStatTypeUsed", () => {
  it("null pour un type d'une autre équipe", async () => {
    const a = await createTeamWithTypes("cA", { name: "A", sport: "volley", typeCodes: ["ATT"] });
    const b = await createTeamWithTypes("cB", { name: "B", sport: "volley", typeCodes: ["ATT"] });
    const typeB = state.types.find((t) => t.teamId === b.id)!.id as string;
    const typeA = state.types.find((t) => t.teamId === a.id)!.id as string;
    expect(await getStatTypeForCoach(a.id, typeB)).toBeNull();
    expect(await getStatTypeForCoach(a.id, typeA)).not.toBeNull();
  });
  it("isStatTypeUsed vrai seulement s'il existe une action", async () => {
    expect(await isStatTypeUsed("t1")).toBe(false);
    state.actions.push({ statTypeId: "t1" });
    expect(await isStatTypeUsed("t1")).toBe(true);
    expect(await isStatTypeUsed("t2")).toBe(false);
  });
});

describe("requireCoachTeam", () => {
  it("un coach sans équipe est renvoyé vers /equipe", async () => {
    requireRole.mockResolvedValue({ id: "coach9", role: "COACH" });
    await expect(requireCoachTeam()).rejects.toThrow("REDIRECT:/equipe");
  });
  it("demande le rôle COACH et renvoie l'équipe du coach", async () => {
    const { id } = await createTeamWithTypes("coach1", { name: "A", sport: "autre", typeCodes: [] });
    requireRole.mockResolvedValue({ id: "coach1", role: "COACH" });
    const r = await requireCoachTeam();
    expect(requireRole).toHaveBeenCalledWith("COACH");
    expect(r.team.id).toBe(id);
  });
  it("un joueur est refusé par requireRole (propagé)", async () => {
    requireRole.mockRejectedValue(new Error("REDIRECT:/accueil"));
    await expect(requireCoachTeam()).rejects.toThrow("REDIRECT:/accueil");
  });
});
