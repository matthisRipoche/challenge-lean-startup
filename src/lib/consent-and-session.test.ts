// Consentement au ressenti (EF-49) et création de séances par le coach (EF-14).
import { beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({
  role: "PLAYER",
  consent: null as { pseudonymId: string; withdrawnAt: Date | null } | null,
  upsert: vi.fn(),
  update: vi.fn(),
  deleteFeelings: vi.fn(),
  deleteSettings: vi.fn(),
  unshare: vi.fn(),
  deleteFile: vi.fn(),
  createSession: vi.fn(async () => ({ id: "s-new" })),
}));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT:${url}`);
  },
}));
vi.mock("@/lib/session", () => ({
  requireRole: async (role: string) => {
    if (h.role !== role) throw new Error("REDIRECT:/accueil");
    return { id: "u1", role };
  },
}));
vi.mock("@/lib/team", () => ({
  requireCoachTeam: async () => {
    if (h.role !== "COACH") throw new Error("REDIRECT:/accueil");
    return { team: { id: "t1" } };
  },
}));
vi.mock("@/lib/storage", () => ({ deleteFile: h.deleteFile }));
vi.mock("@/lib/db", () => ({
  db: {
    $transaction: async (ops: Promise<unknown>[]) => Promise.all(ops),
    mentalConsent: { findUnique: async () => h.consent, upsert: h.upsert, update: h.update },
    feeling: { findMany: async () => [{ voiceKey: "voix/t1/a.webm" }], deleteMany: h.deleteFeelings },
    feelingSettings: { deleteMany: h.deleteSettings },
    sharingChoice: { updateMany: h.unshare },
    teamSession: { create: h.createSession },
  },
}));

import { createSessionAction } from "@/app/calendrier/nouveau/actions";
import { grantConsentAction, withdrawConsentAction } from "@/app/consentement-ressenti/actions";

const form = (values: Record<string, string>) => {
  const data = new FormData();
  for (const [name, value] of Object.entries(values)) data.set(name, value);
  return data;
};

beforeEach(() => {
  h.role = "PLAYER";
  h.consent = { pseudonymId: "p1", withdrawnAt: null };
  vi.clearAllMocks();
});

describe("consentement au ressenti", () => {
  it("case non cochée : rien n'est enregistré", async () => {
    expect((await grantConsentAction(undefined, form({})))?.message).toMatch(/Coche/);
    expect(h.upsert).not.toHaveBeenCalled();
  });

  it("case cochée : preuve avec date et version du texte", async () => {
    await expect(grantConsentAction(undefined, form({ consent: "on" }))).rejects.toThrow("REDIRECT:/ressenti");
    expect(h.upsert).toHaveBeenCalledWith({
      where: { userId: "u1" },
      create: { userId: "u1", grantedAt: expect.any(Date), textVersion: "2026-12-09-journalier" },
      update: { grantedAt: expect.any(Date), textVersion: "2026-12-09-journalier", withdrawnAt: null },
    });
  });

  it("un coach ne peut pas consentir pour un suivi", async () => {
    h.role = "COACH";
    await expect(grantConsentAction(undefined, form({ consent: "on" }))).rejects.toThrow("REDIRECT:/accueil");
    expect(h.upsert).not.toHaveBeenCalled();
  });

  it("retrait : ressentis et notes vocales effacés, plus rien n'est partagé", async () => {
    await expect(withdrawConsentAction()).rejects.toThrow("REDIRECT:/reglages");
    expect(h.deleteFeelings).toHaveBeenCalledWith({ where: { pseudonymId: "p1" } });
    expect(h.deleteSettings).toHaveBeenCalledWith({ where: { pseudonymId: "p1" } });
    expect(h.unshare).toHaveBeenCalledWith({ where: { userId: "u1" }, data: { globalMood: false, detail: false, comments: false, cycle: false } });
    expect(h.deleteFile).toHaveBeenCalledWith("voix/t1/a.webm");
    expect(h.update).toHaveBeenCalledWith({ where: { userId: "u1" }, data: { withdrawnAt: expect.any(Date) } });
  });
});

describe("createSessionAction", () => {
  const tomorrow = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);
  const match = { teamId: "t1", type: "MATCH", date: tomorrow, time: "15:00", opponent: "AS Nord", venue: "away" };
  beforeEach(() => {
    h.role = "COACH";
  });

  it("ajoute le match à l'équipe du coach", async () => {
    await expect(createSessionAction(undefined, form(match))).rejects.toThrow("REDIRECT:/calendrier/s-new");
    expect(h.createSession).toHaveBeenCalledWith({
      data: { teamId: "t1", type: "MATCH", date: expect.any(Date), opponent: "AS Nord", home: false },
      select: { id: true },
    });
  });

  it.each([
    ["équipe changée dans un autre onglet", { teamId: "t2" }],
    ["adversaire vide", { opponent: " " }],
    ["date absente", { date: "" }],
  ])("refuse : %s", async (_name, extra) => {
    const result = await createSessionAction(undefined, form({ ...match, ...extra }));
    expect(result?.message).toBeTruthy();
    expect(h.createSession).not.toHaveBeenCalled();
  });

  it("refuse un joueur", async () => {
    h.role = "PLAYER";
    await expect(createSessionAction(undefined, form(match))).rejects.toThrow("REDIRECT:/accueil");
    expect(h.createSession).not.toHaveBeenCalled();
  });
});
