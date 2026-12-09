// Note vocale (EF-53, RG-11) : qui peut l'écouter, et ce que l'enregistrement du ressenti accepte.
import { beforeEach, describe, expect, it, vi } from "vitest";

const KEY = "voix/t1/11111111-1111-4111-8111-111111111111.webm";
const OLD = "voix/t1/22222222-2222-4222-8222-222222222222.webm";

const h = vi.hoisted(() => ({
  comments: false,
  userId: "u1",
  previous: null as string | null,
  upsert: vi.fn(),
  deleteFile: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT:${url}`);
  },
}));
vi.mock("@/lib/session", () => ({ requireRole: async () => ({ id: h.userId, role: "PLAYER" }) }));
vi.mock("@/lib/storage", () => ({ deleteFile: h.deleteFile, createUploadUrl: vi.fn() }));
vi.mock("@/lib/team", () => ({
  getMyTeam: async (userId: string) => ({ id: userId === "coach2" ? "t2" : "t1" }),
  findMySession: async (_userId: string, id: string) =>
    id === "s1" ? { session: { id, type: "TRAINING", date: new Date(), opponent: null, home: null }, team: { id: "t1" } } : null,
}));
vi.mock("@/lib/db", () => ({
  db: {
    feeling: {
      findUnique: async ({ where }: { where: { id?: string } }) =>
        where.id
          ? where.id === "f1" || where.id === "f2"
            ? { pseudonymId: "p1", sessionId: where.id === "f1" ? "s1" : "autre", voiceKey: KEY }
            : null
          : { voiceKey: h.previous },
      upsert: h.upsert,
    },
    feelingSettings: { findUnique: async () => null },
    mentalConsent: {
      findUnique: async ({ where }: { where: { userId?: string; pseudonymId?: string } }) => {
        if (where.pseudonymId) return { userId: "u1", withdrawnAt: null };
        return { pseudonymId: where.userId === "u1" ? "p1" : "p2", withdrawnAt: null };
      },
    },
    teamMember: { findFirst: async ({ where }: { where: { teamId: string } }) => (where.teamId === "t1" ? { userId: "u1" } : null) },
    teamSession: {
      findFirst: async ({ where }: { where: { id: string } }) =>
        where.id === "s1" ? { id: "s1", type: "TRAINING", date: new Date(), opponent: null, home: null } : null,
    },
    sharingChoice: { findUnique: async () => ({ comments: h.comments }) },
  },
}));

import { saveFeelingAction } from "@/app/ressenti/actions";
import { getVoiceKeyFor } from "@/lib/voice-data";

beforeEach(() => {
  h.comments = false;
  h.previous = null;
  h.upsert.mockClear();
  h.deleteFile.mockClear();
});

describe("getVoiceKeyFor", () => {
  const player = (id: string) => ({ id, role: "PLAYER" });
  const coach = (id: string) => ({ id, role: "COACH" });

  it("le joueur écoute sa note, pas celle d'un autre", async () => {
    expect(await getVoiceKeyFor(player("u1"), "f1")).toBe(KEY);
    expect(await getVoiceKeyFor(player("u2"), "f1")).toBeNull();
  });

  it("le coach ne l'écoute que si les commentaires sont partagés", async () => {
    expect(await getVoiceKeyFor(coach("coach1"), "f1")).toBeNull();
    h.comments = true;
    expect(await getVoiceKeyFor(coach("coach1"), "f1")).toBe(KEY);
  });

  it("le coach n'écoute pas la note d'une séance d'une autre équipe", async () => {
    h.comments = true;
    expect(await getVoiceKeyFor(coach("coach1"), "f2")).toBeNull();
  });

  it("refuse le coach d'une autre équipe et un ressenti inconnu", async () => {
    h.comments = true;
    expect(await getVoiceKeyFor(coach("coach2"), "f1")).toBeNull();
    expect(await getVoiceKeyFor(player("u1"), "inconnu")).toBeNull();
  });
});

describe("saveFeelingAction avec une note vocale", () => {
  const send = async (extra: Record<string, string>) => {
    const form = new FormData();
    const values = { sessionId: "s1", moment: "BEFORE", fatigue: "3", pain: "3", stress: "3", motivation: "3", sleep: "3", ...extra };
    for (const [name, value] of Object.entries(values)) form.set(name, value);
    try {
      return await saveFeelingAction(undefined, form);
    } catch (error) {
      if (!(error as Error).message.startsWith("REDIRECT:")) throw error;
    }
  };
  const written = () => h.upsert.mock.calls[0][0].update;

  it.each([
    ["61 secondes", { voiceKey: KEY, voiceSeconds: "61" }],
    ["0 seconde", { voiceKey: KEY, voiceSeconds: "0" }],
    ["clé d'une autre équipe", { voiceKey: KEY.replace("/t1/", "/t2/"), voiceSeconds: "5" }],
    ["clé d'un autre genre", { voiceKey: KEY.replace("voix/", "video/"), voiceSeconds: "5" }],
  ])("refuse : %s", async (_name, extra) => {
    expect((await send(extra))?.message).toMatch(/note vocale/);
    expect(h.upsert).not.toHaveBeenCalled();
  });

  it("sans champ, la note existante est gardée", async () => {
    h.previous = OLD;
    await send({});
    expect(written()).not.toHaveProperty("voiceKey");
    expect(h.deleteFile).not.toHaveBeenCalled();
  });

  it("une nouvelle note remplace l'ancienne et efface son fichier", async () => {
    h.previous = OLD;
    await send({ voiceKey: KEY, voiceSeconds: "12" });
    expect(written()).toMatchObject({ voiceKey: KEY, voiceSeconds: 12 });
    expect(h.deleteFile).toHaveBeenCalledWith(OLD);
  });

  it("un champ vide supprime la note et son fichier", async () => {
    h.previous = OLD;
    await send({ voiceKey: "" });
    expect(written()).toMatchObject({ voiceKey: null, voiceSeconds: null });
    expect(h.deleteFile).toHaveBeenCalledWith(OLD);
  });
});
