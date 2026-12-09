// Message au groupe : coach seulement, équipe et auteur pris du profil, dernier message par équipe (EF-63).
import { beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({
  role: "COACH",
  rows: [] as { id: string; teamId: string; authorId: string; body: string; createdAt: Date; author: { firstName: string } }[],
}));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/team", () => ({
  requireCoachTeam: async () => {
    if (h.role !== "COACH") throw new Error("REDIRECT:/accueil");
    return { user: { id: "coach", role: "COACH" }, team: { id: "t1" } };
  },
}));
vi.mock("@/lib/db", () => ({
  db: {
    teamMessage: {
      create: async ({ data }: { data: { teamId: string; authorId: string; body: string } }) => {
        h.rows.push({ id: `m${h.rows.length + 1}`, createdAt: new Date(2026, 11, 9, 10, h.rows.length), author: { firstName: "Marc" }, ...data });
      },
      findFirst: async ({ where }: { where: { teamId: string } }) =>
        h.rows.filter((r) => r.teamId === where.teamId).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())[0] ?? null,
      findMany: async ({ where }: { where: { teamId: string } }) =>
        h.rows.filter((r) => r.teamId === where.teamId).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()),
    },
  },
}));

import { postMessageAction } from "@/app/groupe/actions";
import { getLatestMessage } from "@/lib/team-message-data";

function form(body: string) {
  const f = new FormData();
  f.set("body", body);
  f.set("teamId", "t1");
  return f;
}

beforeEach(() => {
  h.role = "COACH";
  h.rows = [];
});

describe("postMessageAction", () => {
  it("équipe changée dans un autre onglet : rien n'est envoyé", async () => {
    const stale = form("Pour l'autre groupe");
    stale.set("teamId", "t2");
    expect((await postMessageAction(undefined, stale))?.status).toBe("error");
    expect(h.rows).toHaveLength(0);
  });
  it("enregistre le message avec l'équipe et l'auteur du profil", async () => {
    const res = await postMessageAction(undefined, form("Bravo !"));
    expect(res?.status).toBe("ok");
    expect(h.rows).toMatchObject([{ teamId: "t1", authorId: "coach", body: "Bravo !" }]);
  });
  it("refuse un message vide ou de 281 caractères, sans rien écrire", async () => {
    expect((await postMessageAction(undefined, form("  ")))?.status).toBe("error");
    expect((await postMessageAction(undefined, form("a".repeat(281))))?.status).toBe("error");
    expect(h.rows).toHaveLength(0);
  });
  it("accepte 280 caractères", async () => {
    expect((await postMessageAction(undefined, form("a".repeat(280))))?.status).toBe("ok");
  });
  it("refuse un profil joueur", async () => {
    h.role = "PLAYER";
    await expect(postMessageAction(undefined, form("Salut"))).rejects.toThrow("REDIRECT");
    expect(h.rows).toHaveLength(0);
  });
});

describe("getLatestMessage", () => {
  it("renvoie le plus récent de l'équipe, jamais celui d'une autre", async () => {
    await postMessageAction(undefined, form("Premier"));
    await postMessageAction(undefined, form("Second"));
    h.rows.push({ id: "x", teamId: "t2", authorId: "other", body: "Autre équipe", createdAt: new Date(2026, 11, 9, 23), author: { firstName: "Zoé" } });
    expect((await getLatestMessage("t1"))?.body).toBe("Second");
    expect(await getLatestMessage("t3")).toBeNull();
  });
});
