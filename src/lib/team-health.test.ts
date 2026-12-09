import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const NOW = Date.now();
const { requireCoachTeam, db } = vi.hoisted(() => ({
  requireCoachTeam: vi.fn(),
  db: {
    teamMember: { findMany: vi.fn(), findFirst: vi.fn() },
    sharingChoice: { findMany: vi.fn() },
    teamSession: { findMany: vi.fn() },
    mentalConsent: { findMany: vi.fn() },
    feeling: { findMany: vi.fn() },
  },
}));
vi.mock("@/lib/team", () => ({ requireCoachTeam: (...a: unknown[]) => requireCoachTeam(...a) }));
vi.mock("@/lib/db", () => ({ db }));

import { getPlayerSheet, getTeamHealth } from "@/lib/team-health";

const PLAYERS = ["ines", "camille", "lucas", "emma", "sarah", "p6", "p7"];
const NONE = { globalMood: false, detail: false, comments: false, cycle: false };
const sharingRows: Record<string, typeof NONE> = {
  lucas: { ...NONE, globalMood: true },
  emma: { ...NONE, globalMood: true, cycle: true },
  sarah: { ...NONE, comments: true },
};
const feelingFor = (pseudonymId: string, mood: number, extra = {}) => ({
  id: `f-${pseudonymId}`, pseudonymId, moment: "BEFORE", createdAt: new Date(NOW - 3600_000),
  fatigue: mood, pain: mood, stress: mood, motivation: mood, sleep: mood, comment: `texte-${pseudonymId}`, voiceKey: null, cyclePhase: null, ...extra,
});

function setup(feelings: ReturnType<typeof feelingFor>[]) {
  db.teamMember.findMany.mockResolvedValue(PLAYERS.map((id) => ({ userId: id, user: { firstName: id.toUpperCase() } })));
  db.teamMember.findFirst.mockImplementation(async ({ where }: { where: { teamId: string; userId: string } }) =>
    where.teamId === "team1" && PLAYERS.includes(where.userId) ? { user: { firstName: where.userId.toUpperCase() } } : null);
  db.teamSession.findMany.mockResolvedValue([{ id: "s1" }]);
  db.sharingChoice.findMany.mockImplementation(async ({ where }: { where: { userId: { in: string[] } } }) =>
    where.userId.in.filter((u) => sharingRows[u]).map((u) => ({ userId: u, ...sharingRows[u] })));
  db.mentalConsent.findMany.mockImplementation(async ({ where }: { where: { userId: { in: string[] } } }) =>
    where.userId.in.map((u) => ({ userId: u, pseudonymId: `ps-${u}` })));
  db.feeling.findMany.mockImplementation(async ({ where }: { where: { pseudonymId: string | { in: string[] } } }) => {
    const ids = typeof where.pseudonymId === "string" ? [where.pseudonymId] : where.pseudonymId.in;
    return feelings.filter((f) => ids.includes(f.pseudonymId));
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  requireCoachTeam.mockResolvedValue({ team: { id: "team1", name: "Equipe" } });
});

describe("getTeamHealth", () => {
  it("accès refusé à un joueur : la redirection de requireCoachTeam remonte, rien n'est lu", async () => {
    requireCoachTeam.mockRejectedValue(new Error("REDIRECT:/accueil"));
    await expect(getTeamHealth("team1")).rejects.toThrow("REDIRECT");
    expect(db.teamMember.findMany).not.toHaveBeenCalled();
    expect(db.feeling.findMany).not.toHaveBeenCalled();
  });

  it("coach d'une autre équipe : null, rien n'est lu", async () => {
    expect(await getTeamHealth("autre-equipe")).toBeNull();
    expect(db.teamMember.findMany).not.toHaveBeenCalled();
    expect(db.feeling.findMany).not.toHaveBeenCalled();
  });

  it("un non-partageant n'a jamais son ressenti lu, et sa vue est « non partagé »", async () => {
    setup(PLAYERS.map((p) => feelingFor(`ps-${p}`, p === "ines" ? 1 : 4)));
    const health = await getTeamHealth("team1");
    const asked = db.feeling.findMany.mock.calls.flatMap((c) => c[0].where.pseudonymId.in as string[]);
    expect(asked.sort()).toEqual(["ps-emma", "ps-lucas", "ps-sarah"]);
    for (const id of ["ines", "camille", "p6", "p7"]) {
      expect(health!.rows.find((r) => r.playerId === id)).toMatchObject({ view: { state: "non-partage" }, low: false });
    }
    const json = JSON.stringify(health);
    expect(json).not.toContain("texte-ps-ines");
    expect(json).not.toContain("ps-ines");
  });

  it("Lucas (bas partagé) est en tête, les non-partageants à la fin", async () => {
    setup(PLAYERS.map((p) => feelingFor(`ps-${p}`, p === "lucas" ? 1 : 4)));
    const health = await getTeamHealth("team1");
    expect(health!.rows[0]).toMatchObject({ playerId: "lucas", low: true });
    expect(health!.rows.slice(-4).map((r) => r.view.state)).toEqual(["non-partage", "non-partage", "non-partage", "non-partage"]);
  });

  it("Sarah (commentaires seuls) : pas d'humeur, aucun nombre", async () => {
    setup(PLAYERS.map((p) => feelingFor(`ps-${p}`, 1)));
    const sarah = (await getTeamHealth("team1"))!.rows.find((r) => r.playerId === "sarah")!;
    expect(sarah.view).not.toHaveProperty("globalMood");
    expect(sarah.low).toBe(false);
  });

  it("partage seulement les commentaires et pas de ressenti : pas-de-reponse", async () => {
    setup([]);
    const sarah = (await getTeamHealth("team1"))!.rows.find((r) => r.playerId === "sarah")!;
    expect(sarah.view).toEqual({ state: "pas-de-reponse" });
  });

  it("tendance : identique que le ressenti d'un non-partageant soit bas ou haut", async () => {
    const withLowInes = (await (async () => { setup(PLAYERS.map((p) => feelingFor(`ps-${p}`, p === "ines" ? 1 : 4))); return getTeamHealth("team1"); })())!;
    const withHighInes = (await (async () => { setup(PLAYERS.map((p) => feelingFor(`ps-${p}`, 4))); return getTeamHealth("team1"); })())!;
    expect(withLowInes.mood).toEqual(withHighInes.mood);
    expect(withLowInes.rows.map((r) => r.playerId)).toEqual(withHighInes.rows.map((r) => r.playerId));
  });
});

describe("getPlayerSheet", () => {
  it("joueur d'une autre équipe ou inconnu : null", async () => {
    setup([]);
    expect(await getPlayerSheet("team1", "etranger")).toBeNull();
  });

  it("coach d'une autre équipe : null, rien n'est lu", async () => {
    setup([]);
    expect(await getPlayerSheet("autre-equipe", "lucas")).toBeNull();
    expect(db.teamMember.findFirst).not.toHaveBeenCalled();
  });

  it("accès refusé à un joueur : la redirection remonte", async () => {
    requireCoachTeam.mockRejectedValue(new Error("REDIRECT:/accueil"));
    await expect(getPlayerSheet("team1", "lucas")).rejects.toThrow("REDIRECT");
    expect(db.feeling.findMany).not.toHaveBeenCalled();
  });

  it("non-partageant : aucune lecture du ressenti, aucune ligne, shared = false", async () => {
    setup([feelingFor("ps-ines", 1)]);
    const sheet = await getPlayerSheet("team1", "ines");
    expect(db.feeling.findMany).not.toHaveBeenCalled();
    expect(sheet).toMatchObject({ shared: false, feelings: [] });
    expect(JSON.stringify(sheet)).not.toContain("texte-");
  });

  it("partageant humeur seule : humeur sans commentaire ni détail", async () => {
    setup([feelingFor("ps-lucas", 1)]);
    const sheet = await getPlayerSheet("team1", "lucas");
    expect(sheet!.feelings).toHaveLength(1);
    expect(sheet!.feelings[0].view).toEqual({ state: "partage", globalMood: 1 });
    expect(JSON.stringify(sheet)).not.toContain("texte-");
  });

  it("cycle partagé : phase visible", async () => {
    setup([feelingFor("ps-emma", 4, { cyclePhase: "OVULATION" })]);
    const sheet = await getPlayerSheet("team1", "emma");
    expect(sheet!.feelings[0].view).toMatchObject({ cyclePhase: "OVULATION" });
  });
});
