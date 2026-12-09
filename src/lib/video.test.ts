// Vidéo de match (EF-40 à EF-42, ENF-05) : droit à l'image, coach de l'équipe seulement, une vidéo par match.
import { beforeEach, describe, expect, it, vi } from "vitest";

const KEY = "video/t1/11111111-1111-4111-8111-111111111111.mp4";

const h = vi.hoisted(() => ({
  role: "COACH",
  teamId: "t1",
  hasVideo: false,
  create: vi.fn(),
  createUploadUrl: vi.fn(),
  getDownloadUrl: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/server", async (orig) => ({ ...(await orig<typeof import("next/server")>()), connection: async () => {} }));
vi.mock("@/lib/storage", () => ({ createUploadUrl: h.createUploadUrl, getDownloadUrl: h.getDownloadUrl }));
vi.mock("@/lib/session", () => ({
  requireAccess: async () => ({ id: "u1", role: h.role }),
  requireRole: async (role: string) => {
    if (h.role !== role) throw new Error("REDIRECT:/accueil");
    return { id: "u1", role };
  },
}));
vi.mock("@/lib/db", () => ({
  db: {
    // h.teamId : l'équipe dont le profil est membre (listMyTeams du vrai @/lib/team). Le match m1 est à t1.
    teamMember: { findMany: async () => [{ team: { id: h.teamId } }] },
    teamSession: {
      findFirst: async ({ where }: { where: { id: string; teamId: string | { in: string[] } } }) => {
        const mine = typeof where.teamId === "string" ? where.teamId === "t1" : where.teamId.in.includes("t1");
        return where.id === "m1" && mine
          ? { id: "m1", teamId: "t1", type: "MATCH", date: new Date(), opponent: "Nord", home: true, video: h.hasVideo ? { deletedAt: null } : null }
          : null;
      },
    },
    video: {
      findFirst: async ({ where }: { where: { sessionId: string; session: { teamId: string } } }) =>
        where.sessionId === "m1" && where.session.teamId === "t1" ? { fileKey: KEY } : null,
      create: h.create,
    },
  },
}));

import { attachVideoAction, requestVideoUploadAction } from "@/app/video/actions";
import { GET } from "@/app/video/[sessionId]/fichier/route";

const request = (extra: object = {}) =>
  requestVideoUploadAction({ sessionId: "m1", contentType: "video/mp4", size: 1000, imageRightConfirmed: true, ...extra });
const attach = (extra: object = {}) => attachVideoAction({ sessionId: "m1", key: KEY, imageRightConfirmed: true, ...extra });
const read = () => GET(new Request("http://localhost/video/m1/fichier"), { params: Promise.resolve({ sessionId: "m1" }) });

beforeEach(() => {
  h.role = "COACH";
  h.teamId = "t1";
  h.hasVideo = false;
  h.create.mockClear();
  h.createUploadUrl.mockClear();
  h.getDownloadUrl.mockReset();
  h.getDownloadUrl.mockResolvedValue("/signee");
});

describe("import", () => {
  it("accepte le coach de l'équipe et enregistre la confirmation du droit à l'image", async () => {
    expect((await request()).ok).toBe(true);
    expect(await attach()).toEqual({ ok: true });
    expect(h.create).toHaveBeenCalledWith({ data: { sessionId: "m1", fileKey: KEY, imageRightConfirmedAt: expect.any(Date) } });
  });

  it("sans confirmation du droit à l'image : ni adresse d'envoi ni écriture", async () => {
    expect((await request({ imageRightConfirmed: false })).ok).toBe(false);
    expect((await attach({ imageRightConfirmed: false })).ok).toBe(false);
    expect(h.createUploadUrl).not.toHaveBeenCalled();
    expect(h.create).not.toHaveBeenCalled();
  });

  it.each([
    ["type AVI", { contentType: "video/x-msvideo" }],
    ["plus de 500 Mo", { size: 501 * 1024 * 1024 }],
    ["match inconnu", { sessionId: "m2" }],
  ])("refuse : %s", async (_name, extra) => {
    expect((await request(extra)).ok).toBe(false);
    expect(h.createUploadUrl).not.toHaveBeenCalled();
  });

  it("refuse une deuxième vidéo et la clé d'une autre équipe", async () => {
    expect((await attach({ key: KEY.replace("/t1/", "/t2/") })).ok).toBe(false);
    h.hasVideo = true;
    expect((await attach()).ok).toBe(false);
    expect(h.create).not.toHaveBeenCalled();
  });

  it("refuse un joueur", async () => {
    h.role = "PLAYER";
    await expect(request()).rejects.toThrow("REDIRECT");
    await expect(attach()).rejects.toThrow("REDIRECT");
  });
});

describe("lecture", () => {
  it("redirige le coach de l'équipe vers l'adresse signée", async () => {
    const response = await read();
    expect(response.status).toBe(307);
    expect(response.headers.get("Location")).toBe("/signee");
  });

  it.each([
    ["un joueur", () => (h.role = "PLAYER")],
    ["le coach d'une autre équipe", () => (h.teamId = "t2")],
  ])("refuse %s", async (_name, setup) => {
    setup();
    expect((await read()).status).toBe(404);
    expect(h.getDownloadUrl).not.toHaveBeenCalled();
  });
});
