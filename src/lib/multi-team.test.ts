// Plusieurs équipes : le choix mémorisé n'ouvre que les miennes, et sans choix on passe par la sélection.
import { beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({ cookie: undefined as string | undefined, teams: [] as string[], set: vi.fn() }));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => (h.cookie ? { value: h.cookie } : undefined), set: h.set }),
}));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT:${url}`);
  },
}));
vi.mock("@/lib/session", () => ({ requireAccess: async () => ({ id: "u1" }), requireRole: vi.fn() }));
vi.mock("@/lib/db", () => ({
  db: { teamMember: { findMany: async () => h.teams.map((id) => ({ team: { id } })) } },
}));

import { chooseTeamAction } from "@/app/choisir-equipe/actions";
import { getMyTeam } from "@/lib/team";

const choose = (teamId: string) => {
  const form = new FormData();
  form.set("teamId", teamId);
  return chooseTeamAction(form);
};

beforeEach(() => {
  h.cookie = undefined;
  h.teams = ["t1", "t2"];
  h.set.mockClear();
});

describe("getMyTeam", () => {
  it("sans équipe : null", async () => {
    h.teams = [];
    expect(await getMyTeam("u1")).toBeNull();
  });
  it("une seule équipe : elle, sans écran de sélection", async () => {
    h.teams = ["t1"];
    expect(await getMyTeam("u1")).toMatchObject({ id: "t1" });
  });
  it("plusieurs équipes : celle qui est choisie", async () => {
    h.cookie = "t2";
    expect(await getMyTeam("u1")).toMatchObject({ id: "t2" });
  });
  it.each([undefined, "equipe-d-un-autre"])("plusieurs équipes, choix %s : écran de sélection", async (cookie) => {
    h.cookie = cookie;
    await expect(getMyTeam("u1")).rejects.toThrow("REDIRECT:/choisir-equipe");
  });
});

describe("chooseTeamAction", () => {
  it("mémorise une de mes équipes", async () => {
    await expect(choose("t2")).rejects.toThrow("REDIRECT:/accueil");
    expect(h.set).toHaveBeenCalledWith("lucidd-equipe", "t2", expect.objectContaining({ httpOnly: true }));
  });
  it("ignore une équipe dont je ne suis pas membre", async () => {
    await choose("t9");
    expect(h.set).not.toHaveBeenCalled();
  });
});
