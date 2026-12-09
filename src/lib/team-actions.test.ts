// Autorisation et règles des Server Actions de gestion (EF-21 à EF-23, RG-08).
import { beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => {
  type Row = Record<string, unknown>;
  const state = { types: [] as Row[], actions: [] as Row[], members: [] as Row[], teams: [] as Row[], role: "COACH", userId: "coachA" };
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
    return { id: h.state.userId, role };
  },
}));

vi.mock("@/lib/db", () => {
  const match = (row: Record<string, unknown>, where: Record<string, unknown> = {}) =>
    Object.entries(where).every(([k, v]) => {
      if (v && typeof v === "object" && "not" in (v as object)) return row[k] !== (v as { not: unknown }).not;
      return row[k] === v;
    });
  return {
    db: {
      $transaction: async (ops: Promise<unknown>[]) => Promise.all(ops),
      sharingChoice: { deleteMany: async () => ({ count: 0 }) },
      teamMember: {
        findMany: async ({ where }: { where: Record<string, unknown> }) =>
          h.state.members.filter((x) => match(x, where)).map((m) => ({ ...m, team: h.state.teams.find((t) => t.id === m.teamId) })),
        findFirst: async ({ where }: { where: Record<string, unknown> }) => {
          const m = h.state.members.find((x) => match(x, where));
          return m ? { ...m, team: h.state.teams.find((t) => t.id === m.teamId) } : null;
        },
        deleteMany: async () => ({ count: 0 }),
      },
      statAction: { count: async ({ where }: { where: Record<string, unknown> }) => h.state.actions.filter((a) => match(a, where)).length },
      statType: {
        findFirst: async ({ where }: { where: Record<string, unknown> }) => h.state.types.find((t) => match(t, where)) ?? null,
        findMany: async ({ where }: { where: Record<string, unknown> }) => h.state.types.filter((t) => match(t, where)).sort((a, b) => (a.position as number) - (b.position as number)),
        aggregate: async ({ where }: { where: Record<string, unknown> }) => ({
          _max: { position: Math.max(-1, ...h.state.types.filter((t) => match(t, where)).map((t) => t.position as number)) },
        }),
        create: async ({ data }: { data: Record<string, unknown> }) => {
          if (h.state.types.some((t) => t.teamId === data.teamId && t.code === data.code))
            throw Object.assign(new Error("u"), { code: "P2002" });
          h.state.types.push({ id: `n${h.state.types.length}`, ...data });
        },
        update: async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => {
          Object.assign(h.state.types.find((t) => t.id === where.id)!, data);
        },
        delete: async ({ where }: { where: { id: string } }) => {
          h.state.types = h.state.types.filter((t) => t.id !== where.id);
        },
      },
    },
  };
});

import {
  archiveStatTypeAction,
  createStatTypeAction,
  deleteStatTypeAction,
  moveStatTypeAction,
  regenerateInvitationCodeAction,
  updateStatTypeAction,
} from "@/app/equipe/gestion/actions";
import { joinTeamAction } from "@/app/equipe/actions";

const fd = (o: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(o)) f.set(k, v);
  return f;
};

beforeEach(() => {
  state.role = "COACH";
  state.userId = "coachA";
  state.teams = [
    { id: "A", invitationCode: "AAAAAA" },
    { id: "B", invitationCode: "BBBBBB" },
  ];
  state.members = [
    { id: "m1", teamId: "A", userId: "coachA" },
    { id: "m2", teamId: "B", userId: "coachB" },
  ];
  state.types = [
    { id: "a1", teamId: "A", name: "Attaque", code: "ATT", mode: "SUCCESS", position: 0, archived: false },
    { id: "a2", teamId: "A", name: "Bloc", code: "BLO", mode: "COUNTER", position: 1, archived: false },
    { id: "b1", teamId: "B", name: "Tir", code: "TIR", mode: "SUCCESS", position: 0, archived: false },
  ];
  state.actions = [];
});

describe("accès refusé à un joueur", () => {
  beforeEach(() => {
    state.role = "PLAYER";
    state.userId = "p1";
  });
  it("toutes les actions de gestion redirigent hors de la gestion sans rien modifier", async () => {
    const snapshot = JSON.stringify(state.types);
    await expect(createStatTypeAction({}, fd({ name: "X", code: "XX", mode: "COUNTER" }))).rejects.toThrow("REDIRECT:/accueil");
    await expect(updateStatTypeAction("a1", {}, fd({ name: "Z", code: "ZZ" }))).rejects.toThrow("REDIRECT:/accueil");
    await expect(moveStatTypeAction("a2", "up")).rejects.toThrow("REDIRECT:/accueil");
    await expect(archiveStatTypeAction("a1", true)).rejects.toThrow("REDIRECT:/accueil");
    await expect(deleteStatTypeAction("a1")).rejects.toThrow("REDIRECT:/accueil");
    await expect(regenerateInvitationCodeAction()).rejects.toThrow("REDIRECT:/accueil");
    expect(JSON.stringify(state.types)).toBe(snapshot);
    expect(state.teams[0].invitationCode).toBe("AAAAAA");
  });
});

describe("coach d'une autre équipe (identifiant forgé)", () => {
  it("ne peut ni renommer, ni déplacer, ni archiver, ni supprimer un type de l'équipe B", async () => {
    const snapshot = JSON.stringify(state.types);
    await expect(updateStatTypeAction("b1", {}, fd({ name: "Pirate", code: "PIR" }))).rejects.toThrow("REDIRECT:/equipe/gestion");
    await moveStatTypeAction("b1", "down");
    await archiveStatTypeAction("b1", true);
    await expect(deleteStatTypeAction("b1")).rejects.toThrow("REDIRECT:/equipe/gestion");
    expect(JSON.stringify(state.types)).toBe(snapshot);
  });
  it("un coach sans équipe est renvoyé vers /equipe", async () => {
    state.userId = "coachZ";
    await expect(createStatTypeAction({}, fd({ name: "X", code: "XX", mode: "COUNTER" }))).rejects.toThrow("REDIRECT:/equipe");
  });
});

describe("règles de gestion", () => {
  it("création : le type va en fin de liste des actifs", async () => {
    await expect(createStatTypeAction({}, fd({ name: "Service", code: "srv", mode: "SUCCESS" }))).rejects.toThrow("REDIRECT:/equipe/gestion");
    const created = state.types.find((t) => t.name === "Service")!;
    expect(created).toMatchObject({ teamId: "A", code: "SRV", position: 2, archived: false, mode: "SUCCESS" });
  });
  it("unicité du nom insensible à la casse, même parmi les archivés", async () => {
    state.types[1].archived = true;
    const r = await createStatTypeAction({}, fd({ name: " bloc ", code: "BL2", mode: "COUNTER" }));
    expect(r?.message).toBe("Ce nom ou ce code existe déjà, même parmi les types archivés.");
    expect(state.types).toHaveLength(3);
  });
  it("un code archivé reste réservé", async () => {
    state.types[1].archived = true;
    const r = await createStatTypeAction({}, fd({ name: "Autre", code: "blo", mode: "COUNTER" }));
    expect(r?.message).toMatch(/existe déjà/);
  });
  it("le même nom dans une autre équipe est permis", async () => {
    await expect(createStatTypeAction({}, fd({ name: "Tir", code: "TIR", mode: "COUNTER" }))).rejects.toThrow("REDIRECT:/equipe/gestion");
  });
  it("mise à jour : un mode forgé est ignoré", async () => {
    await expect(updateStatTypeAction("a1", {}, fd({ name: "Attaque+", code: "ATT", mode: "COUNTER" }))).rejects.toThrow("REDIRECT:/equipe/gestion");
    expect(state.types[0]).toMatchObject({ name: "Attaque+", mode: "SUCCESS" });
  });
  it("renommer en son propre nom en changeant la casse est permis", async () => {
    await expect(updateStatTypeAction("a1", {}, fd({ name: "ATTAQUE", code: "ATT" }))).rejects.toThrow("REDIRECT:/equipe/gestion");
  });
  it("renommer en le nom d'un autre type : refusé", async () => {
    const r = await updateStatTypeAction("a1", {}, fd({ name: "bloc", code: "ATT" }));
    expect(r?.message).toMatch(/existe déjà/);
  });
  it("monter/descendre échange les positions, sans effet aux extrémités", async () => {
    await moveStatTypeAction("a2", "up");
    expect(state.types.find((t) => t.id === "a2")!.position).toBe(0);
    expect(state.types.find((t) => t.id === "a1")!.position).toBe(1);
    await moveStatTypeAction("a2", "up");
    expect(state.types.find((t) => t.id === "a2")!.position).toBe(0);
  });
  it("archiver puis réactiver : le type repasse en fin de liste", async () => {
    await archiveStatTypeAction("a1", true);
    expect(state.types[0].archived).toBe(true);
    await archiveStatTypeAction("a1", false);
    expect(state.types[0]).toMatchObject({ archived: false, position: 2 });
  });
  it("un type utilisé ne se supprime pas (RG-08)", async () => {
    state.actions.push({ statTypeId: "a1" });
    const r = await deleteStatTypeAction("a1");
    expect(r?.message).toMatch(/archiver/);
    expect(state.types.some((t) => t.id === "a1")).toBe(true);
  });
  it("un type jamais utilisé se supprime", async () => {
    await expect(deleteStatTypeAction("a2")).rejects.toThrow("REDIRECT:/equipe/gestion");
    expect(state.types.some((t) => t.id === "a2")).toBe(false);
  });
});

describe("joinTeamAction", () => {
  it("un coach ne peut pas rejoindre (redirigé, rien créé)", async () => {
    await expect(joinTeamAction({}, fd({ code: "AAAAAA" }))).rejects.toThrow("REDIRECT:/accueil");
  });
});
