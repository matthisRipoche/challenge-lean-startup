// Réglages de partage et du cycle (EF-54, EF-55, RG-11) : privé par défaut, une catégorie à la fois.
import { beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => {
  type Row = Record<string, unknown>;
  return { state: { role: "PLAYER", userId: "u1", consents: [] as Row[], sharing: [] as Row[], settings: [] as Row[] } };
});
const { state } = h;
const revalidatePath = vi.hoisted(() => vi.fn());

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath }));
vi.mock("@/lib/session", () => ({
  requireRole: async (role: string) => {
    if (h.state.role !== role) throw new Error("REDIRECT:/accueil");
    return { id: h.state.userId, role };
  },
}));
vi.mock("@/lib/db", () => ({
  db: {
    mentalConsent: {
      findUnique: async ({ where }: { where: { userId: string } }) => h.state.consents.find((c) => c.userId === where.userId) ?? null,
    },
    teamMember: { findMany: async () => [{ team: { id: "t1" } }] },
    sharingChoice: {
      findUnique: async ({ where }: { where: { userId_teamId: { userId: string } } }) => h.state.sharing.find((s) => s.userId === where.userId_teamId.userId) ?? null,
      updateMany: async ({ where, data }: { where: { userId: string }; data: Record<string, unknown> }) => {
        h.state.sharing.filter((s) => s.userId === where.userId).forEach((s) => Object.assign(s, data));
      },
      upsert: async ({ where, create, update }: { where: { userId_teamId: { userId: string } }; create: Record<string, unknown>; update: Record<string, unknown> }) => {
        const row = h.state.sharing.find((s) => s.userId === where.userId_teamId.userId);
        if (row) Object.assign(row, update);
        else h.state.sharing.push({ globalMood: false, detail: false, comments: false, cycle: false, ...create });
      },
    },
    feelingSettings: {
      findUnique: async ({ where }: { where: { pseudonymId: string } }) => h.state.settings.find((s) => s.pseudonymId === where.pseudonymId) ?? null,
      upsert: async ({ where, create, update }: { where: { pseudonymId: string }; create: Record<string, unknown>; update: Record<string, unknown> }) => {
        const row = h.state.settings.find((s) => s.pseudonymId === where.pseudonymId);
        if (row) Object.assign(row, update);
        else h.state.settings.push(create);
      },
    },
  },
}));

import { setCycleEnabledAction, setSharingAction } from "@/app/reglages/actions";
import { SHARING_CATEGORIES, getSharing, sharingSummary } from "@/lib/sharing";

const fd = (o: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(o)) f.set(k, v);
  return f;
};

beforeEach(() => {
  state.role = "PLAYER";
  state.userId = "u1";
  state.consents = [{ userId: "u1", pseudonymId: "p1", withdrawnAt: null }];
  state.sharing = [];
  state.settings = [];
  revalidatePath.mockClear();
});

describe("getSharing", () => {
  it("sans ligne : quatre false (rien n'est partagé par défaut)", async () => {
    expect(await getSharing("u1")).toEqual({ globalMood: false, detail: false, comments: false, cycle: false });
    expect(SHARING_CATEGORIES).toHaveLength(4);
  });

  it("renvoie la ligne du joueur", async () => {
    state.sharing = [{ userId: "u1", globalMood: true, detail: false, comments: true, cycle: false }];
    expect(await getSharing("u1")).toEqual({ globalMood: true, detail: false, comments: true, cycle: false });
    expect(await getSharing("u2")).toEqual({ globalMood: false, detail: false, comments: false, cycle: false });
  });

  it("le résumé dit « privé » (null) quand rien n'est partagé", () => {
    expect(sharingSummary({ globalMood: false, detail: false, comments: false, cycle: false })).toBeNull();
    expect(sharingSummary({ globalMood: true, detail: true, comments: false, cycle: false })).toContain("humeur globale");
  });
});

describe("setSharingAction", () => {
  it("ne change que la catégorie demandée", async () => {
    await setSharingAction(fd({ category: "detail", value: "true" }));
    expect(await getSharing("u1")).toEqual({ globalMood: false, detail: true, comments: false, cycle: false });
    await setSharingAction(fd({ category: "globalMood", value: "true" }));
    await setSharingAction(fd({ category: "detail", value: "false" }));
    expect(await getSharing("u1")).toEqual({ globalMood: true, detail: false, comments: false, cycle: false });
  });

  it("effet immédiat côté coach : revalide /reglages et /sante", async () => {
    await setSharingAction(fd({ category: "comments", value: "true" }));
    expect(revalidatePath).toHaveBeenCalledWith("/reglages");
    expect(revalidatePath).toHaveBeenCalledWith("/sante");
  });

  it("catégorie inconnue ou valeur invalide : refus, rien d'écrit", async () => {
    await setSharingAction(fd({ category: "tout", value: "true" }));
    await setSharingAction(fd({ category: "detail", value: "oui" }));
    expect(state.sharing).toHaveLength(0);
  });

  it("un coach ne peut pas appeler l'action", async () => {
    state.role = "COACH";
    await expect(setSharingAction(fd({ category: "detail", value: "true" }))).rejects.toThrow("REDIRECT:/accueil");
    expect(state.sharing).toHaveLength(0);
  });

  it("le cycle ne se partage pas tant que le suivi est coupé", async () => {
    await setSharingAction(fd({ category: "cycle", value: "true" }));
    expect((await getSharing("u1")).cycle).toBe(false);
  });

  it("rejouer le même envoi est sans effet de plus (pas de ligne en double)", async () => {
    await setSharingAction(fd({ category: "comments", value: "true" }));
    await setSharingAction(fd({ category: "comments", value: "true" }));
    expect(state.sharing).toHaveLength(1);
    expect((await getSharing("u1")).comments).toBe(true);
  });

  it("éteindre un interrupteur effet immédiat : la lecture suivante le voit éteint", async () => {
    await setSharingAction(fd({ category: "globalMood", value: "true" }));
    expect((await getSharing("u1")).globalMood).toBe(true);
    await setSharingAction(fd({ category: "globalMood", value: "false" }));
    expect((await getSharing("u1")).globalMood).toBe(false);
  });

  it("le cycle peut toujours être éteint, suivi coupé ou non", async () => {
    state.sharing = [{ userId: "u1", globalMood: false, detail: false, comments: false, cycle: true }];
    await setSharingAction(fd({ category: "cycle", value: "false" }));
    expect((await getSharing("u1")).cycle).toBe(false);
  });

  it("le joueur du profil est toujours celui de la session", async () => {
    await setSharingAction(fd({ category: "detail", value: "true", userId: "u2" }));
    expect(state.sharing).toHaveLength(1);
    expect(state.sharing[0]?.userId).toBe("u1");
  });
});

describe("setCycleEnabledAction : cycle privé par défaut", () => {
  it("le suivi est coupé par défaut, l'activer ne partage rien", async () => {
    await setCycleEnabledAction(fd({ value: "true" }));
    expect(state.settings).toEqual([{ pseudonymId: "p1", cycleEnabled: true }]);
    expect((await getSharing("u1")).cycle).toBe(false);
  });

  it("une fois le suivi actif, le cycle peut être partagé", async () => {
    await setCycleEnabledAction(fd({ value: "true" }));
    await setSharingAction(fd({ category: "cycle", value: "true" }));
    expect((await getSharing("u1")).cycle).toBe(true);
  });

  it("désactiver le suivi remet le partage du cycle à false", async () => {
    await setCycleEnabledAction(fd({ value: "true" }));
    await setSharingAction(fd({ category: "cycle", value: "true" }));
    await setSharingAction(fd({ category: "detail", value: "true" }));
    await setCycleEnabledAction(fd({ value: "false" }));
    expect(state.settings[0]).toMatchObject({ cycleEnabled: false });
    expect(await getSharing("u1")).toEqual({ globalMood: false, detail: true, comments: false, cycle: false });
  });

  it("un coach ne peut pas appeler l'action", async () => {
    state.role = "COACH";
    await expect(setCycleEnabledAction(fd({ value: "true" }))).rejects.toThrow("REDIRECT:/accueil");
    expect(state.settings).toHaveLength(0);
  });
});
