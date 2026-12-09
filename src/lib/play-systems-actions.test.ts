// Actions et couche données des systèmes de jeu : coach de l'équipe seulement, équipe tirée du profil (EF-64, ENF-05).
import { beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => {
  type Row = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
  return {
    state: { role: "COACH", teamId: "t1" as string | null, rows: [] as Row[], seq: 0 },
    createUploadUrl: vi.fn(),
    revalidatePath: vi.fn(),
  };
});
const { state } = h;

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: h.revalidatePath }));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT:${url}`);
  },
}));
vi.mock("@/lib/session", () => ({
  requireRole: async (role: string) => {
    if (h.state.role !== role) throw new Error("REDIRECT:/accueil");
    return { id: "u1", name: "Test", role };
  },
}));
vi.mock("@/lib/db", () => ({
  db: {
    teamMember: {
      findMany: async () => (h.state.teamId ? [{ team: { id: h.state.teamId } }] : []),
    },
    // m1 : match de t1, e1 : entraînement de t1, m2 : match d'une équipe dont le coach n'est pas membre.
    teamSession: {
      findFirst: async ({ where }: any) => { // eslint-disable-line @typescript-eslint/no-explicit-any
        const sessions = [{ id: "m1", teamId: "t1", type: "MATCH" }, { id: "e1", teamId: "t1", type: "TRAINING" }, { id: "m2", teamId: "t2", type: "MATCH" }];
        return sessions.find((s) => s.id === where.id && where.teamId.in.includes(s.teamId)) ?? null;
      },
    },
    playSystem: {
      findMany: async ({ where, orderBy, select }: any) => { // eslint-disable-line @typescript-eslint/no-explicit-any
        const rows = h.state.rows.filter((r) => r.teamId === where.teamId && r.sessionId === where.sessionId);
        rows.sort((a, b) => (orderBy.createdAt === "desc" ? b.createdAt - a.createdAt : a.createdAt - b.createdAt));
        return rows.map((r) => Object.fromEntries(Object.keys(select).map((k) => [k, r[k]])));
      },
      findFirst: async ({ where, select }: any) => { // eslint-disable-line @typescript-eslint/no-explicit-any
        const r = h.state.rows.find((x) => x.id === where.id && where.teamId.in.includes(x.teamId));
        return r ? Object.fromEntries(Object.keys(select).map((k) => [k, r[k]])) : null;
      },
      create: async ({ data }: any) => { // eslint-disable-line @typescript-eslint/no-explicit-any
        const row = { id: `s${++h.state.seq}`, createdAt: new Date(), ...data };
        h.state.rows.push(row);
        return { id: row.id };
      },
    },
  },
}));
vi.mock("@/lib/storage", () => ({ createUploadUrl: h.createUploadUrl }));

import { createPlaySystemAction, requestPlaySystemUploadAction } from "@/app/systemes/actions";
import { getPlaySystemFileKey, getPlaySystemView, listPlaySystems } from "@/lib/play-systems-data";
import { keyBelongsTo } from "@/lib/storage-rules";

const U = (n: number) => `123e4567-e89b-42d3-a456-42661417400${n}`;
const MB = 1024 * 1024;

beforeEach(() => {
  state.role = "COACH";
  state.teamId = "t1";
  state.rows = [];
  state.seq = 0;
  h.createUploadUrl.mockReset();
  h.revalidatePath.mockReset();
  h.createUploadUrl.mockImplementation(async (o: { kind: string; teamId: string; contentType: string }) => ({
    key: `${o.kind}/${o.teamId}/${U(0)}.pdf`,
    url: "/x",
    method: "PUT",
    headers: { "Content-Type": o.contentType },
  }));
});

describe("requestPlaySystemUploadAction", () => {
  it("coach : cible d'envoi, équipe tirée du profil", async () => {
    const res = await requestPlaySystemUploadAction({ sessionId: "m1", contentType: "application/pdf", size: 1000 });
    expect(res.ok).toBe(true);
    expect(h.createUploadUrl).toHaveBeenCalledWith({ kind: "systeme", teamId: "t1", contentType: "application/pdf", size: 1000 });
    if (res.ok) expect(keyBelongsTo("systeme", "t1", res.target.key)).toBe(true);
  });
  it.each(["e1", "m2", "nope"])("%s n'est pas un match d'une de mes équipes : aucun envoi", async (sessionId) => {
    const res = await requestPlaySystemUploadAction({ sessionId, contentType: "application/pdf", size: 1000 });
    expect(res).toEqual({ ok: false, error: "Ce match n'existe pas." });
    expect(h.createUploadUrl).not.toHaveBeenCalled();
  });
  it.each([
    ["type refusé", { contentType: "image/svg+xml", size: 10 }, "Choisis une image PNG ou JPG, ou un PDF."],
    ["trop lourd", { contentType: "image/png", size: 10 * MB + 1 }, "Ce fichier est trop lourd : 10 Mo au maximum."],
    ["vide", { contentType: "image/png", size: 0 }, "Ce fichier est vide."],
  ])("%s : message exact", async (_l, input, error) => {
    expect(await requestPlaySystemUploadAction({ sessionId: "m1", ...input })).toEqual({ ok: false, error });
    expect(h.createUploadUrl).not.toHaveBeenCalled();
  });
  it("joueur : REDIRECT:/accueil, aucune URL émise", async () => {
    state.role = "PLAYER";
    await expect(requestPlaySystemUploadAction({ sessionId: "m1", contentType: "application/pdf", size: 1000 })).rejects.toThrow("REDIRECT:/accueil");
    expect(h.createUploadUrl).not.toHaveBeenCalled();
  });
});

describe("createPlaySystemAction", () => {
  const ok = { sessionId: "m1", title: "Réception à 5", key: `systeme/t1/${U(1)}.png`, contentType: "image/png" };

  it("crée la ligne sur l'équipe du coach et revalide", async () => {
    expect(await createPlaySystemAction(ok)).toEqual({ ok: true });
    expect(state.rows).toHaveLength(1);
    expect(state.rows[0]).toMatchObject({ teamId: "t1", sessionId: "m1", title: "Réception à 5", fileKey: ok.key, contentType: "image/png" });
    expect(h.revalidatePath).toHaveBeenCalledWith("/calendrier/m1");
  });
  it.each([
    ["autre équipe", { key: `systeme/t2/${U(1)}.png` }],
    ["genre vidéo", { key: `video/t1/${U(1)}.mp4`, contentType: "video/mp4" }],
    ["clé de démo", { key: "demo/systeme-1.png" }],
    ["traversée", { key: `systeme/t1/../t2/${U(1)}.png` }],
    ["type incohérent", { contentType: "application/pdf" }],
  ])("refuse : %s, aucune ligne", async (_l, patch) => {
    expect(await createPlaySystemAction({ ...ok, ...patch })).toEqual({ ok: false, error: "Ce fichier n'est pas valide. Recommence l'envoi." });
    expect(state.rows).toHaveLength(0);
  });
  it("titre vide : refus, aucune ligne", async () => {
    expect(await createPlaySystemAction({ ...ok, title: "  " })).toEqual({ ok: false, error: "Donne un titre à ton schéma." });
    expect(state.rows).toHaveLength(0);
  });
  it("titre trop long : message exact", async () => {
    expect(await createPlaySystemAction({ ...ok, title: "a".repeat(81) })).toEqual({
      ok: false,
      error: "Le titre est trop long : 80 caractères au maximum.",
    });
  });
  it("joueur : REDIRECT:/accueil, aucune ligne", async () => {
    state.role = "PLAYER";
    await expect(createPlaySystemAction(ok)).rejects.toThrow("REDIRECT:/accueil");
    expect(state.rows).toHaveLength(0);
  });
});

describe("couche données", () => {
  beforeEach(() => {
    state.rows = [
      { id: "a", teamId: "t1", sessionId: "m1", title: "Ancien", fileKey: "k-a", contentType: "image/png", createdAt: new Date("2026-11-01") },
      { id: "b", teamId: "t1", sessionId: "m1", title: "Récent", fileKey: "k-b", contentType: "application/pdf", createdAt: new Date("2026-12-01") },
      { id: "c", teamId: "t2", sessionId: "m2", title: "Autre", fileKey: "k-c", contentType: "image/png", createdAt: new Date("2026-12-05") },
    ];
  });
  it("liste filtrée par équipe et par match, récent d'abord, sans fileKey", async () => {
    const list = await listPlaySystems("t1", "m1");
    expect(list.map((s) => s.id)).toEqual(["b", "a"]);
    for (const s of list) expect(s).not.toHaveProperty("fileKey");
  });
  it("getPlaySystemFileKey : null pour une autre équipe", async () => {
    expect(await getPlaySystemFileKey(["t1"], "c")).toBeNull();
    expect(await getPlaySystemFileKey(["t1"], "a")).toEqual({ key: "k-a", contentType: "image/png" });
  });
  it("getPlaySystemView : inconnu ou autre équipe = null, sans fileKey", async () => {
    expect(await getPlaySystemView(["t1"], "inconnu")).toBeNull();
    expect(await getPlaySystemView(["t1"], "c")).toBeNull();
    expect(await getPlaySystemView(["t1"], "a")).not.toHaveProperty("fileKey");
  });
});
