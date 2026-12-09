// Lecture d'un système de jeu : équipe propriétaire seulement, 404 sinon, URL signée générée après contrôle (EF-65, ENF-05).
import { beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({
  state: { userId: "u1", teamId: "t1" as string | null, systems: { s1: { teamId: "t1", key: "systeme/t1/k.png", contentType: "image/png" } } as Record<string, { teamId: string; key: string; contentType: string }> },
  getDownloadUrl: vi.fn(),
}));
const { state } = h;

vi.mock("server-only", () => ({}));
vi.mock("next/server", async (orig) => ({ ...(await orig<typeof import("next/server")>()), connection: async () => {} }));
vi.mock("@/lib/session", () => ({ requireAccess: async () => ({ id: h.state.userId }) }));
vi.mock("@/lib/team", () => ({ listMyTeams: async () => (h.state.teamId ? [{ id: h.state.teamId }] : []) }));
vi.mock("@/lib/play-systems-data", () => ({
  getPlaySystemFileKey: async (teamIds: string[], id: string) => {
    const s = h.state.systems[id];
    return s && teamIds.includes(s.teamId) ? { key: s.key, contentType: s.contentType } : null;
  },
}));
vi.mock("@/lib/storage", () => ({ getDownloadUrl: h.getDownloadUrl }));

import { GET } from "@/app/systemes/[id]/fichier/route";

const call = (id: string) => GET(new Request(`http://localhost/systemes/${id}/fichier`), { params: Promise.resolve({ id }) });

beforeEach(() => {
  state.teamId = "t1";
  h.getDownloadUrl.mockReset();
  h.getDownloadUrl.mockResolvedValue("/api/fichiers/signee?exp=1&sig=2");
});

describe("GET /systemes/[id]/fichier", () => {
  it("membre de l'équipe : 307 vers l'URL signée, no-store", async () => {
    const res = await call("s1");
    expect(res.status).toBe(307);
    expect(res.headers.get("Location")).toBe("/api/fichiers/signee?exp=1&sig=2");
    expect(res.headers.get("Cache-Control")).toContain("no-store");
    expect(h.getDownloadUrl).toHaveBeenCalledWith("systeme/t1/k.png");
  });
  it("autre équipe : 404, getDownloadUrl non appelée", async () => {
    state.teamId = "t2";
    const res = await call("s1");
    expect(res.status).toBe(404);
    expect(res.headers.get("Location")).toBeNull();
    expect(h.getDownloadUrl).not.toHaveBeenCalled();
  });
  it("id inconnu : 404", async () => {
    expect((await call("nope")).status).toBe(404);
    expect(h.getDownloadUrl).not.toHaveBeenCalled();
  });
  it("sans équipe : 404", async () => {
    state.teamId = null;
    expect((await call("s1")).status).toBe(404);
    expect(h.getDownloadUrl).not.toHaveBeenCalled();
  });
});
