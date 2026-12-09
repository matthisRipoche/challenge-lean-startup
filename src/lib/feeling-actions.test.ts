// saveFeelingAction et couche données du ressenti : un seul « avant » et un seul « après » par séance,
// jamais la ligne d'un autre joueur, séance de la seule équipe du joueur.
import { beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => {
  type Row = Record<string, unknown>;
  const state = {
    role: "PLAYER",
    userId: "u1",
    consents: [] as Row[],
    feelings: [] as Row[],
    sessions: [] as Row[],
    members: [] as Row[],
    settings: [] as Row[],
  };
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
    return { id: h.state.userId, name: "Test", role };
  },
}));
vi.mock("@/lib/db", () => ({
  db: {
    mentalConsent: {
      findUnique: async ({ where }: { where: { userId: string } }) => h.state.consents.find((c) => c.userId === where.userId) ?? null,
    },
    feelingSettings: {
      findUnique: async ({ where }: { where: { pseudonymId: string } }) => h.state.settings.find((x) => x.pseudonymId === where.pseudonymId) ?? null,
    },
    teamMember: {
      findMany: async ({ where }: { where: { userId: string } }) =>
        h.state.members.filter((x) => x.userId === where.userId).map((m) => ({ ...m, team: { id: m.teamId } })),
    },
    teamSession: {
      findFirst: async ({ where }: { where: { id: string; teamId: { in: string[] } } }) =>
        h.state.sessions.find((s) => s.id === where.id && where.teamId.in.includes(s.teamId as string)) ?? null,
    },
    feeling: {
      findMany: async ({ where }: { where: { pseudonymId: string } }) => h.state.feelings.filter((f) => f.pseudonymId === where.pseudonymId),
      upsert: async ({ where, create, update }: { where: { pseudonymId_sessionId_moment: Record<string, string> }; create: Record<string, unknown>; update: Record<string, unknown> }) => {
        const key = where.pseudonymId_sessionId_moment;
        const existing = h.state.feelings.find((f) => f.pseudonymId === key.pseudonymId && f.sessionId === key.sessionId && f.moment === key.moment);
        if (existing) Object.assign(existing, update);
        else h.state.feelings.push({ ...create, createdAt: new Date() });
      },
    },
  },
}));

import { saveFeelingAction } from "@/app/ressenti/actions";
import { getMyFeelings } from "@/lib/feeling-data";

const fd = (o: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(o)) f.set(k, v);
  return f;
};
const body = (extra: Record<string, string> = {}) =>
  fd({ sessionId: "s1", moment: "BEFORE", fatigue: "3", pain: "4", stress: "2", motivation: "5", sleep: "4", ...extra });

async function run(formData: FormData) {
  try {
    return { result: await saveFeelingAction(undefined, formData), redirect: null as string | null };
  } catch (e) {
    const message = (e as Error).message;
    if (message.startsWith("REDIRECT:")) return { result: undefined, redirect: message.slice(9) };
    throw e;
  }
}

beforeEach(() => {
  state.role = "PLAYER";
  state.userId = "u1";
  state.consents = [
    { userId: "u1", pseudonymId: "p1", withdrawnAt: null },
    { userId: "u2", pseudonymId: "p2", withdrawnAt: null },
  ];
  state.feelings = [];
  state.settings = [];
  state.members = [
    { userId: "u1", teamId: "t1" },
    { userId: "u2", teamId: "t1" },
  ];
  state.sessions = [
    { id: "s1", teamId: "t1", type: "TRAINING", date: new Date(), opponent: null, home: null },
    { id: "s2", teamId: "t1", type: "TRAINING", date: new Date(), opponent: null, home: null },
    { id: "autre", teamId: "t2", type: "TRAINING", date: new Date(), opponent: null, home: null },
  ];
});

describe("saveFeelingAction (EF-50, EF-51)", () => {
  it("crée un ressenti avec le pseudonymId du joueur et redirige vers l'écran de fin", async () => {
    const { redirect } = await run(body());
    expect(redirect).toBe("/ressenti/s1/avant/merci");
    expect(state.feelings).toHaveLength(1);
    expect(state.feelings[0]).toMatchObject({ pseudonymId: "p1", sessionId: "s1", moment: "BEFORE", fatigue: 3, pain: 4, sleep: 4 });
  });

  it("la phase du cycle est ignorée par le serveur si le suivi du cycle est coupé", async () => {
    await run(body({ cyclePhase: "MENSTRUATION" }));
    expect(state.feelings).toHaveLength(1);
    expect(state.feelings[0].cyclePhase).toBeNull();
  });

  it("la phase du cycle est enregistrée si le joueur a activé le suivi", async () => {
    state.settings = [{ pseudonymId: "p1", cycleEnabled: true }];
    await run(body({ cyclePhase: "MENSTRUATION" }));
    expect(state.feelings[0].cyclePhase).toBe("MENSTRUATION");
  });

  it("second envoi, même séance et même moment : mise à jour, pas de doublon", async () => {
    await run(body());
    await run(body({ fatigue: "1", comment: "fatigué ce soir" }));
    expect(state.feelings).toHaveLength(1);
    expect(state.feelings[0]).toMatchObject({ fatigue: 1, comment: "fatigué ce soir" });
  });

  it("« avant » et « après » de la même séance sont deux lignes", async () => {
    await run(body());
    const { redirect } = await run(body({ moment: "AFTER" }));
    expect(redirect).toBe("/ressenti/s1/apres/merci");
    expect(state.feelings).toHaveLength(2);
  });

  it("séance d'une autre équipe : refus, rien d'écrit", async () => {
    const { result, redirect } = await run(body({ sessionId: "autre" }));
    expect(redirect).toBeNull();
    expect(result?.message).toBeTruthy();
    expect(state.feelings).toHaveLength(0);
  });

  it("séance de ma deuxième équipe, ouverte depuis le calendrier : enregistré", async () => {
    state.members.push({ userId: "u1", teamId: "t2" });
    const { redirect } = await run(body({ sessionId: "autre" }));
    expect(redirect).toBe("/ressenti/autre/avant/merci");
  });

  it("séance inconnue : refus", async () => {
    const { result } = await run(body({ sessionId: "nope" }));
    expect(result?.message).toBeTruthy();
    expect(state.feelings).toHaveLength(0);
  });

  it("profil coach : redirigé vers /accueil", async () => {
    state.role = "COACH";
    const { redirect } = await run(body());
    expect(redirect).toBe("/accueil");
    expect(state.feelings).toHaveLength(0);
  });

  it("valeur 7 : erreur de formulaire, rien d'écrit, aucune valeur renvoyée", async () => {
    const { result } = await run(body({ pain: "7" }));
    expect(result?.errors?.pain).toBeTruthy();
    expect(result?.message).toBeTruthy();
    expect(result?.values).toBeUndefined();
    expect(state.feelings).toHaveLength(0);
  });

  it("critère manquant : refus", async () => {
    const f = body();
    f.delete("sleep");
    const { result } = await run(f);
    expect(result?.errors?.sleep).toBeTruthy();
    expect(state.feelings).toHaveLength(0);
  });

  it("commentaire de 281 caractères : refus", async () => {
    const { result } = await run(body({ comment: "a".repeat(281) }));
    expect(result?.errors?.comment).toBeTruthy();
    expect(state.feelings).toHaveLength(0);
  });

  it("ni log ni écho : aucune valeur de ressenti dans console.* ni dans l'état renvoyé", async () => {
    const spies = (["log", "info", "warn", "error", "debug"] as const).map((m) => vi.spyOn(console, m).mockImplementation(() => {}));
    const secret = "mot-secret-du-joueur";
    const bad = await run(body({ pain: "7", comment: secret }));
    await run(body({ comment: secret }));
    expect(JSON.stringify(bad.result)).not.toContain(secret);
    for (const spy of spies) expect(spy).not.toHaveBeenCalled();
    spies.forEach((spy) => spy.mockRestore());
  });

  it("les valeurs sont refusées en bornes : 0, 6, 3.5", async () => {
    for (const bad of ["0", "6", "3.5"]) {
      const { result } = await run(body({ stress: bad }));
      expect(result?.errors?.stress).toBeTruthy();
    }
    expect(state.feelings).toHaveLength(0);
  });

  it("moment inconnu : refus", async () => {
    const { result } = await run(body({ moment: "PENDANT" }));
    expect(result?.message).toBeTruthy();
    expect(state.feelings).toHaveLength(0);
  });

  it("l'id du joueur envoyé par le formulaire est ignoré", async () => {
    await run(body({ userId: "u2", pseudonymId: "p2" }));
    expect(state.feelings[0]?.pseudonymId).toBe("p1");
  });

  it("consentement retiré ou absent : refus", async () => {
    state.consents = [{ userId: "u1", pseudonymId: "p1", withdrawnAt: new Date() }];
    const { result } = await run(body());
    expect(result?.message).toBeTruthy();
    expect(state.feelings).toHaveLength(0);
  });
});

describe("getMyFeelings", () => {
  it("ne renvoie jamais la ligne d'un autre joueur", async () => {
    const row = { sessionId: "s1", moment: "BEFORE", fatigue: 3, pain: 3, stress: 3, motivation: 3, sleep: 3, comment: null, cyclePhase: null, createdAt: new Date() };
    state.feelings = [
      { ...row, pseudonymId: "p1", comment: "à moi" },
      { ...row, pseudonymId: "p2", comment: "à un autre" },
    ];
    const mine = await getMyFeelings("u1");
    expect(mine).toHaveLength(1);
    expect(mine[0]?.comment).toBe("à moi");
    expect(JSON.stringify(mine)).not.toContain("p2");
    expect(JSON.stringify(mine)).not.toContain("pseudonymId");
  });

  it("sans consentement : liste vide", async () => {
    state.consents = [];
    expect(await getMyFeelings("u1")).toEqual([]);
  });
});
