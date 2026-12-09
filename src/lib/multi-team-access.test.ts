// Plusieurs équipes (EF-05, EF-06, EF-10 à EF-12, EF-20 à EF-22, EF-30, EF-31, EF-40 à EF-42, EF-55, EF-57, RG-11, RG-23, ENF-05) :
// rien d'une équipe dont je ne suis pas membre, et l'équipe d'un match vient du match, pas du cookie.
// Base en mémoire, vrai @/lib/team : le contrôle d'appartenance est réellement exercé.
// Mes équipes : t1 « Lions » et t2 « Aigles ». t3 « Vautours » est étrangère.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => {
  type Row = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
  return {
    role: "PLAYER",
    userId: "me",
    cookie: undefined as string | undefined,
    setCookie: vi.fn(),
    revalidatePath: vi.fn(),
    createUploadUrl: vi.fn(),
    getDownloadUrl: vi.fn(),
    tables: {} as Record<string, Row[]>,
  };
});

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: h.revalidatePath }));
vi.mock("next/server", async (orig) => ({ ...(await orig<typeof import("next/server")>()), connection: async () => {} }));
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => (h.cookie ? { value: h.cookie } : undefined), set: h.setCookie }),
}));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT:${url}`);
  },
  notFound: () => {
    throw new Error("NOT_FOUND");
  },
}));
vi.mock("@/lib/session", () => ({
  requireAccess: async () => ({ id: h.userId, role: h.role }),
  requireRole: async (role: string) => {
    if (h.role !== role) throw new Error("REDIRECT:/accueil");
    return { id: h.userId, role };
  },
}));
vi.mock("@/lib/storage", () => ({ createUploadUrl: h.createUploadUrl, getDownloadUrl: h.getDownloadUrl, deleteFile: vi.fn() }));
vi.mock("@/lib/db", () => {
  type Row = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
  type Args = { where?: Row; orderBy?: Row; data?: any; create?: Row; update?: Row }; // eslint-disable-line @typescript-eslint/no-explicit-any
  const match = (row: Row, where: Row = {}): boolean =>
    Object.entries(where).every(([key, v]) => {
      if (key === "session") {
        const s = h.tables.teamSession.find((x) => x.id === row.sessionId);
        return !!s && match(s, v);
      }
      if (key === "user") return match(row.user, v);
      // Clés composées : userId_teamId, sessionId_playerId.
      if (key.includes("_")) return match(row, v);
      if (v && typeof v === "object" && !(v instanceof Date)) {
        if ("in" in v) return v.in.includes(row[key]);
        if ("not" in v) return row[key] !== v.not;
        return (!("gt" in v) || row[key] > v.gt) && (!("gte" in v) || row[key] >= v.gte) && (!("lt" in v) || row[key] < v.lt);
      }
      return row[key] === v;
    });
  const table = (name: string) => {
    const rows = () => (h.tables[name] ??= []);
    const find = ({ where, orderBy }: Args = {}) => {
      const found = rows().filter((r) => match(r, where));
      const [key, dir] = Object.entries(orderBy ?? {})[0] ?? [];
      if (key) found.sort((a, b) => (a[key] > b[key] ? 1 : -1) * (dir === "desc" ? -1 : 1));
      // La vidéo d'une séance est une relation.
      if (name === "teamSession") return found.map((s) => ({ ...s, video: (h.tables.video ?? []).find((v) => v.sessionId === s.id) ?? null }));
      return found;
    };
    return {
      findMany: async (a?: Args) => find(a),
      findFirst: async (a?: Args) => find(a)[0] ?? null,
      findUnique: async (a?: Args) => find(a)[0] ?? null,
      create: async ({ data }: Args) => {
        rows().push({ id: `${name}-${rows().length + 1}`, createdAt: new Date(), ...data });
      },
      createMany: async ({ data }: Args) => {
        rows().push(...data.map((d: Row) => ({ ...d })));
      },
      update: async ({ where, data }: Args) => {
        Object.assign(rows().find((r) => match(r, where))!, data);
      },
      updateMany: async ({ where, data }: Args) => {
        const hit = rows().filter((r) => match(r, where));
        hit.forEach((r) => Object.assign(r, data));
        return { count: hit.length };
      },
      upsert: async ({ where, create, update }: Args) => {
        const row = rows().find((r) => match(r, where));
        if (row) Object.assign(row, update);
        else rows().push({ ...create });
      },
      delete: async ({ where }: Args) => {
        h.tables[name] = rows().filter((r) => !match(r, where));
      },
      deleteMany: async ({ where }: Args) => {
        h.tables[name] = rows().filter((r) => !match(r, where));
      },
    };
  };
  const db: any = new Proxy({}, { get: (_t, name: string) => (name === "$transaction" ? (fn: (tx: unknown) => unknown) => fn(db) : table(name)) }); // eslint-disable-line @typescript-eslint/no-explicit-any
  return { db };
});

import CalendrierPage from "@/app/calendrier/page";
import SeancePage from "@/app/calendrier/[sessionId]/page";
import { answerAttendanceAction } from "@/app/calendrier/actions";
import { switchTeamAction } from "@/app/choisir-equipe/actions";
import ConvocationsPage from "@/app/convocations/[sessionId]/page";
import { publishCallupsAction } from "@/app/convocations/actions";
import { setSharingAction } from "@/app/reglages/actions";
import AvisPage from "@/app/saisie/[sessionId]/avis/page";
import SaisiePage from "@/app/saisie/[sessionId]/page";
import {
  addStatActionAction,
  deleteStatActionAction,
  markEntryDoneAction,
  saveCoachReviewAction,
  undoLastStatActionAction,
} from "@/app/saisie/actions";
import VideoPage from "@/app/video/[sessionId]/page";
import { GET } from "@/app/video/[sessionId]/fichier/route";
import { attachVideoAction, requestVideoUploadAction } from "@/app/video/actions";
import { TeamSwitcher } from "@/components/team-switcher";
import { calendarHref, parseTeamFilter } from "@/lib/attendance";
import { getCalendarSessions } from "@/lib/attendance-data";
import { getMyCallup } from "@/lib/callups-data";
import { findMySession, getCoachSessionTeam } from "@/lib/team";

const NOW = new Date("2026-12-09T12:00:00Z");
const DECEMBER = { start: new Date("2026-11-30T23:00:00Z"), end: new Date("2026-12-31T23:00:00Z") };
const TEAMS = { t1: "Lions", t2: "Aigles", t3: "Vautours" } as const;

function member(userId: string, teamId: keyof typeof TEAMS, role: "PLAYER" | "COACH", firstName: string) {
  return { id: `${userId}-${teamId}`, userId, teamId, role, user: { role, firstName }, team: { id: teamId, name: TEAMS[teamId] }, joinedAt: teamId };
}
function session(id: string, teamId: keyof typeof TEAMS, date: string, opponent: string) {
  return { id, teamId, type: "MATCH", date: new Date(date), opponent, home: true, callupsPublishedAt: null as Date | null, entryDoneAt: null as Date | null };
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
  h.role = "PLAYER";
  h.userId = "me";
  h.cookie = "t1";
  h.setCookie.mockClear();
  h.revalidatePath.mockClear();
  h.createUploadUrl.mockReset();
  h.createUploadUrl.mockResolvedValue({ url: "/envoi" });
  h.getDownloadUrl.mockReset();
  h.getDownloadUrl.mockResolvedValue("/signee");
  h.tables = {
    teamMember: [
      member("me", "t1", "PLAYER", "Moi"),
      member("me", "t2", "PLAYER", "Moi"),
      member("coach", "t1", "COACH", "Marc"),
      member("coach", "t2", "COACH", "Marc"),
      member("ana", "t1", "PLAYER", "Anaelle"),
      member("bea", "t2", "PLAYER", "Beatrix"),
      member("zed", "t3", "PLAYER", "Zebulon"),
      member("coach3", "t3", "COACH", "Yvan"),
    ],
    teamSession: [
      session("m2", "t2", "2026-12-11T18:00:00Z", "Nord"),
      session("m1", "t1", "2026-12-10T18:00:00Z", "Sud"),
      session("m3", "t3", "2026-12-10T19:00:00Z", "Secret"),
      session("vieux2", "t2", "2026-12-07T18:00:00Z", "Est"),
    ],
    attendance: [
      { sessionId: "m1", playerId: "ana", status: "PRESENT" },
      { sessionId: "m2", playerId: "bea", status: "ABSENT" },
      { sessionId: "m3", playerId: "zed", status: "PRESENT" },
    ],
    callup: [],
    statType: [
      { id: "att1", teamId: "t1", name: "Attaque", code: "ATT", mode: "SUCCESS", archived: false, position: 0 },
      { id: "att2", teamId: "t2", name: "Attaque", code: "ATT", mode: "SUCCESS", archived: false, position: 0 },
    ],
    statAction: [{ id: "action-t1", sessionId: "m1", playerId: "ana", statTypeId: "att1", result: "SUCCESS", createdAt: 1 }],
    coachMatchReview: [],
    video: [],
    sharingChoice: [],
  };
});
afterEach(() => vi.useRealTimers());

// Une page est un <Suspense> autour d'un composant serveur : on exécute ce composant et on lit son arbre.
async function render(Page: (props: any) => any, props: object): Promise<string> { // eslint-disable-line @typescript-eslint/no-explicit-any
  const inner = Page(props).props.children;
  const seen = new WeakSet<object>();
  return JSON.stringify(await inner.type(inner.props), (_key, value) => {
    if (typeof value !== "object" || value === null) return value;
    if (seen.has(value)) return undefined;
    seen.add(value);
    return value;
  });
}
const open = (Page: (props: any) => any, sessionId: string) => render(Page, { params: Promise.resolve({ sessionId }) }); // eslint-disable-line @typescript-eslint/no-explicit-any
const calendarDay = (searchParams: object) => render(CalendrierPage, { searchParams: Promise.resolve(searchParams) });
// Le calendrier détaille un jour à la fois : on lit le 10 (m1, équipe t1) puis le 11 (m2, équipe t2).
const calendar = async (searchParams: object = {}) =>
  (await calendarDay({ jour: "2026-12-10", ...searchParams })) + (await calendarDay({ jour: "2026-12-11", ...searchParams }));

const form = (o: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(o)) f.set(k, v);
  return f;
};
const snapshot = () => JSON.stringify(h.tables);

const asCoach = () => {
  h.role = "COACH";
  h.userId = "coach";
};

// Rien de t3 ne doit sortir : nom d'équipe, adversaire, joueur, id de séance.
function expectNothingForeign(dump: string) {
  for (const secret of ["Vautours", "Secret", "Zebulon", "m3"]) expect(dump).not.toContain(secret);
}

describe("switchTeamAction (EF-05, EF-06)", () => {
  it("une de mes équipes : cookie écrit, tout est rafraîchi, aucune redirection", async () => {
    await expect(switchTeamAction(form({ teamId: "t2" }))).resolves.toBeUndefined();
    expect(h.setCookie).toHaveBeenCalledWith("lucidd-equipe", "t2", expect.objectContaining({ httpOnly: true }));
    expect(h.revalidatePath).toHaveBeenCalledWith("/", "layout");
  });
  it.each([{ teamId: "t3" }, { teamId: "t9" }, {}])("%o : cookie non écrit", async (fields) => {
    await switchTeamAction(form(fields as Record<string, string>));
    expect(h.setCookie).not.toHaveBeenCalled();
  });
});

describe("TeamSwitcher", () => {
  const buttons = async () => {
    const tree = (await TeamSwitcher({ userId: "me" })) as any; // eslint-disable-line @typescript-eslint/no-explicit-any
    return tree.props.children[0].map((b: any) => [b.props.name, b.props.value, b.props.children, b.props["aria-pressed"]]); // eslint-disable-line @typescript-eslint/no-explicit-any
  };

  it("0 équipe : rien", async () => {
    h.tables.teamMember = [];
    expect(await TeamSwitcher({ userId: "me" })).toBeNull();
  });
  it("0 équipe : le contenu de remplacement", async () => {
    h.tables.teamMember = [];
    expect(await TeamSwitcher({ userId: "me", fallback: "Rien" })).toBe("Rien");
  });
  it("1 équipe : son nom et le lien pour en ajouter une", async () => {
    const tree = (await TeamSwitcher({ userId: "ana" })) as any; // eslint-disable-line @typescript-eslint/no-explicit-any
    const [pills, add] = tree.props.children;
    expect(pills.map((b: any) => [b.props.children, b.props["aria-pressed"]])).toEqual([["Lions", true]]); // eslint-disable-line @typescript-eslint/no-explicit-any
    expect(add.props.href).toBe("/equipe/ajouter");
  });
  it("2 équipes : un bouton par équipe, la courante seule est enfoncée", async () => {
    h.cookie = "t2";
    expect(await buttons()).toEqual([
      ["teamId", "t1", "Lions", false],
      ["teamId", "t2", "Aigles", true],
    ]);
  });
  it("cookie forgé vers une équipe étrangère : aucune enfoncée, l'équipe étrangère n'apparaît pas", async () => {
    h.cookie = "t3";
    expect((await buttons()).map((b: unknown[]) => [b[1], b[3]])).toEqual([
      ["t1", false],
      ["t2", false],
    ]);
  });
});

describe("setSharingAction : l'interrupteur ne vise que l'équipe affichée (EF-55, RG-11)", () => {
  const share = (extra: Record<string, string> = {}) => setSharingAction(form({ category: "detail", value: "true", ...extra }));

  it("teamId de l'équipe courante : écrit pour elle seule", async () => {
    await share({ teamId: "t1" });
    expect(h.tables.sharingChoice).toEqual([{ userId: "me", teamId: "t1", detail: true }]);
  });
  it.each(["t2", "t3", ""])("deux onglets, écran sur « %s » alors que l'équipe courante est t1 : rien n'est écrit", async (teamId) => {
    await share({ teamId });
    expect(h.tables.sharingChoice).toEqual([]);
    expect(h.revalidatePath).toHaveBeenCalledWith("/reglages");
  });
  it("sans teamId : écrit pour l'équipe courante", async () => {
    await share();
    expect(h.tables.sharingChoice).toEqual([{ userId: "me", teamId: "t1", detail: true }]);
  });
  it("partager dans une équipe ne change pas l'autre", async () => {
    h.tables.sharingChoice = [{ userId: "me", teamId: "t1", detail: false }];
    h.cookie = "t2";
    await share({ teamId: "t2" });
    expect(h.tables.sharingChoice).toEqual([
      { userId: "me", teamId: "t1", detail: false },
      { userId: "me", teamId: "t2", detail: true },
    ]);
  });
});

describe("parseTeamFilter et calendarHref (EF-10)", () => {
  it.each([undefined, "t9", "", ["t9", "t1"]])("%o : « Toutes »", (value) => {
    expect(parseTeamFilter(value, ["t1", "t2"])).toBeNull();
  });
  it.each(["t2", ["t2", "t9"]])("%o : t2", (value) => {
    expect(parseTeamFilter(value, ["t1", "t2"])).toBe("t2");
  });
  it("formes d'URL", () => {
    expect(calendarHref(null, null)).toBe("/calendrier");
    expect(calendarHref("2026-12-14", null)).toBe("/calendrier?jour=2026-12-14");
    expect(calendarHref(null, "t2")).toBe("/calendrier?equipe=t2");
    expect(calendarHref("2026-12-14", "t2")).toBe("/calendrier?jour=2026-12-14&equipe=t2");
  });
});

describe("getCalendarSessions (EF-10, EF-12)", () => {
  it("les équipes demandées, par date, chacune avec son nom et le décompte de son effectif", async () => {
    const list = await getCalendarSessions(
      [
        { id: "t1", name: "Lions" },
        { id: "t2", name: "Aigles" },
      ],
      DECEMBER,
    );
    expect(list.map((s) => [s.id, s.teamName, s.summary.present, s.summary.absent, s.summary.noAnswer])).toEqual([
      ["vieux2", "Aigles", 0, 0, 2],
      ["m1", "Lions", 1, 0, 1],
      ["m2", "Aigles", 0, 1, 1],
    ]);
  });
  it("aucune équipe : aucune séance", async () => {
    expect(await getCalendarSessions([], DECEMBER)).toEqual([]);
  });
});

describe("page /calendrier (EF-10)", () => {
  it.each([undefined, "t1"])("plusieurs équipes, cookie %s : toutes mes séances, aucune redirection, rien d'étranger", async (cookie) => {
    h.cookie = cookie;
    const dump = await calendar();
    for (const text of ["Lions", "Aigles", "/calendrier/m1", "/calendrier/m2", "Toutes", "Filtrer par équipe"]) expect(dump).toContain(text);
    expectNothingForeign(dump);
  });

  it("?equipe=t2 : les séances de t2 seulement, et la grille garde le filtre", async () => {
    const dump = await calendar({ equipe: "t2" });
    expect(dump).toContain("/calendrier/m2");
    expect(dump).not.toContain("/calendrier/m1");
    expect(dump).toContain('"teamId":"t2"');
  });

  it.each([{ equipe: "t3" }, { equipe: ["t3", "t1"] }, { equipe: ["t3", "t3"] }])("filtre forgé %o : « Toutes », rien de t3", async (params) => {
    const dump = await calendar(params);
    expect(dump).toContain("/calendrier/m1");
    expect(dump).toContain("/calendrier/m2");
    expectNothingForeign(dump);
    expect(dump).not.toContain("equipe=t3");
  });

  it("filtre répété [t1, t3] : la première valeur", async () => {
    const dump = await calendar({ equipe: ["t1", "t3"] });
    expect(dump).toContain("/calendrier/m1");
    expect(dump).not.toContain("/calendrier/m2");
    expectNothingForeign(dump);
  });

  it("filtre sur une équipe quittée : plus rien d'elle", async () => {
    h.tables.teamMember = h.tables.teamMember.filter((m) => !(m.userId === "me" && m.teamId === "t2"));
    const dump = await calendar({ equipe: "t2" });
    expect(dump).toContain("/calendrier/m1");
    expect(dump).not.toContain("Aigles");
    expect(dump).not.toContain("/calendrier/m2");
  });

  it("une seule équipe : ni filtre ni nom d'équipe", async () => {
    h.userId = "ana";
    const dump = await calendar();
    expect(dump).toContain("/calendrier/m1");
    expect(dump).not.toContain("Filtrer par équipe");
    expect(dump).not.toContain("Lions");
    expect(dump).not.toContain("/calendrier/m2");
  });

  it("sans équipe : « Pas encore d'équipe », aucune séance", async () => {
    h.userId = "personne";
    const dump = await calendar();
    expect(dump).toContain("Pas encore d");
    expect(dump).not.toContain("/calendrier/m");
  });
});

describe("fiche séance /calendrier/[sessionId]", () => {
  it.each([undefined, "t1"])("séance de t2, cookie %s : le nom et l'effectif de t2, aucune redirection", async (cookie) => {
    h.cookie = cookie;
    const dump = await open(SeancePage, "m2");
    expect(dump).toContain("Aigles");
    expect(dump).toContain("Beatrix");
    expect(dump).not.toContain("Anaelle");
  });
  it.each(["m3", "inconnue"])("%s : 404", async (id) => {
    await expect(open(SeancePage, id)).rejects.toThrow("NOT_FOUND");
  });
  it("joueur : aucun lien vers un écran coach", async () => {
    const dump = await open(SeancePage, "m2");
    for (const path of ["/convocations/", "/saisie/", "/video/"]) expect(dump).not.toContain(path);
  });
});

describe("findMySession et getCoachSessionTeam", () => {
  it("séance d'une de mes équipes sans cookie : séance et équipe, sans redirection, sans teamId dans la séance", async () => {
    h.cookie = undefined;
    const found = await findMySession("me", "m2");
    expect(found?.team.id).toBe("t2");
    expect(found?.session.id).toBe("m2");
    expect(found?.session).not.toHaveProperty("teamId");
  });
  it("équipe étrangère ou aucune équipe : null", async () => {
    expect(await findMySession("me", "m3")).toBeNull();
    expect(await findMySession("personne", "m1")).toBeNull();
  });
  it("joueur : renvoyé à l'accueil", async () => {
    await expect(getCoachSessionTeam("m1")).rejects.toThrow("REDIRECT:/accueil");
  });
  it.each([undefined, "t1"])("coach, cookie %s : l'équipe est celle de la séance ; null pour une séance étrangère", async (cookie) => {
    asCoach();
    h.cookie = cookie;
    expect((await getCoachSessionTeam("m2")).team?.id).toBe("t2");
    expect((await getCoachSessionTeam("m3")).team).toBeNull();
  });
});

describe("présence et convocation d'une autre de mes équipes", () => {
  it("répondre à une séance de t2 avec le cookie sur t1 : écrit pour moi", async () => {
    await answerAttendanceAction(form({ sessionId: "m2", status: "PRESENT" }));
    expect(h.tables.attendance).toContainEqual(expect.objectContaining({ sessionId: "m2", playerId: "me", status: "PRESENT" }));
  });
  it("séance de t3 : aucune écriture", async () => {
    const before = snapshot();
    await answerAttendanceAction(form({ sessionId: "m3", status: "PRESENT" }));
    expect(snapshot()).toBe(before);
  });
  it("getMyCallup : ma ligne seulement ; t3 ou non publiée : null (RG-23)", async () => {
    for (const id of ["m2", "m3"]) h.tables.teamSession.find((s) => s.id === id)!.callupsPublishedAt = NOW;
    h.tables.callup = [
      { sessionId: "m2", playerId: "bea", selected: false, justification: "Pour Beatrix." },
      { sessionId: "m2", playerId: "me", selected: false, justification: "Pour moi." },
      { sessionId: "m3", playerId: "me", selected: true, justification: null },
      { sessionId: "m1", playerId: "me", selected: true, justification: null },
    ];
    expect(await getMyCallup("me", "m2")).toEqual({ selected: false, justification: "Pour moi." });
    expect(await getMyCallup("me", "m3")).toBeNull();
    expect(await getMyCallup("me", "m1")).toBeNull();
  });
});

const COACH_PAGES = [
  ["convocations", ConvocationsPage],
  ["saisie", SaisiePage],
  ["avis", AvisPage],
  ["vidéo", VideoPage],
] as const;

describe.each(COACH_PAGES)("écran coach %s d'un match", (_name, Page) => {
  it("joueur membre de l'équipe : renvoyé à l'accueil", async () => {
    await expect(open(Page, "m1")).rejects.toThrow("REDIRECT:/accueil");
  });
  it("match d'une équipe étrangère ou inconnu : 404", async () => {
    asCoach();
    await expect(open(Page, "m3")).rejects.toThrow("NOT_FOUND");
    await expect(open(Page, "inconnu")).rejects.toThrow("NOT_FOUND");
  });
  it.each([undefined, "t1"])("match de t2, cookie %s : s'ouvre, sans redirection ni joueur d'une autre équipe", async (cookie) => {
    asCoach();
    h.cookie = cookie;
    const dump = await open(Page, "m2");
    expect(dump).toContain("m2");
    // Les écrans qui listent l'effectif montrent celui de t2.
    if (_name === "convocations" || _name === "saisie") expect(dump).toContain("Beatrix");
    expect(dump).not.toContain("Anaelle");
    expect(dump).not.toContain("Zebulon");
  });
});

const callups = (sessionId: string) => {
  const f = form({ sessionId });
  f.append("playerId", "bea");
  f.append("selected", "bea");
  f.append("playerId", "me");
  f.append("selected", "me");
  return f;
};
const tap = (over: object = {}) => ({ sessionId: "m2", playerId: "bea", statTypeId: "att2", result: "SUCCESS", ...over });
const review = (sessionId: string) => form({ sessionId, rating: "4", comment: "" });

describe("actions coach : l'équipe vient du match (cookie sur t1)", () => {
  beforeEach(asCoach);

  it("match de t2 : convocations, saisie, annulation, correction, fin de saisie et avis réussissent", async () => {
    expect((await publishCallupsAction(undefined, callups("m2")))?.status).toBe("ok");
    expect(h.tables.callup.map((c) => c.playerId)).toEqual(["bea", "me"]);
    expect(await addStatActionAction(tap())).toEqual({ ok: true });
    expect(await undoLastStatActionAction("m2")).toEqual({ ok: true });
    await addStatActionAction(tap());
    const added = h.tables.statAction.find((a) => a.sessionId === "m2")!;
    expect(await deleteStatActionAction("m2", added.id)).toEqual({ ok: true });
    expect(await markEntryDoneAction("m2")).toEqual({ ok: true });
    expect((await saveCoachReviewAction(undefined, review("m2")))?.status).toBe("ok");
    expect(h.tables.statAction.map((a) => a.id)).toEqual(["action-t1"]);
    expect(h.tables.coachMatchReview).toEqual([{ sessionId: "m2", rating: 4, comment: null }]);
  });

  it("match de t3 : chaque action est refusée, rien n'est écrit", async () => {
    h.tables.statAction.push({ id: "action-t3", sessionId: "m3", playerId: "zed", statTypeId: "x", result: null, createdAt: 2 });
    const before = snapshot();
    const gone = { ok: false, error: "Ce match n'existe pas." };
    const goneForm = { status: "error", message: "Ce match n'existe pas." };
    expect(await publishCallupsAction(undefined, callups("m3"))).toEqual(goneForm);
    expect(await addStatActionAction(tap({ sessionId: "m3", playerId: "zed" }))).toEqual(gone);
    expect(await undoLastStatActionAction("m3")).toEqual(gone);
    expect(await deleteStatActionAction("m3", "action-t3")).toEqual(gone);
    expect(await markEntryDoneAction("m3")).toEqual(gone);
    expect(await saveCoachReviewAction(undefined, review("m3"))).toEqual(goneForm);
    // Séance à moi, action étrangère : refusée aussi.
    expect((await deleteStatActionAction("m2", "action-t3")).ok).toBe(false);
    expect(snapshot()).toBe(before);
  });

  it("match de t2 avec un joueur ou un type de stat de t1 : refus (EF-30)", async () => {
    const before = snapshot();
    expect((await addStatActionAction(tap({ playerId: "ana" }))).ok).toBe(false);
    expect((await addStatActionAction(tap({ statTypeId: "att1" }))).ok).toBe(false);
    expect((await deleteStatActionAction("m2", "action-t1")).ok).toBe(false);
    expect(snapshot()).toBe(before);
  });

  it("joueur : renvoyé à l'accueil avant toute validation ou écriture", async () => {
    h.role = "PLAYER";
    h.userId = "me";
    const before = snapshot();
    const calls = [
      () => publishCallupsAction(undefined, callups("m1")),
      () => publishCallupsAction(undefined, form({})),
      () => addStatActionAction(tap({ sessionId: "m1" })),
      () => addStatActionAction(null),
      () => undoLastStatActionAction("m1"),
      () => undoLastStatActionAction(42),
      () => deleteStatActionAction("m1", "action-t1"),
      () => deleteStatActionAction(null, null),
      () => markEntryDoneAction("m1"),
      () => markEntryDoneAction(null),
      () => saveCoachReviewAction(undefined, review("m1")),
      () => saveCoachReviewAction(undefined, form({})),
      () => requestVideoUploadAction({ sessionId: "vieux2", contentType: "video/mp4", size: 10, imageRightConfirmed: true }),
      () => attachVideoAction({ sessionId: "vieux2", key: "x", imageRightConfirmed: true }),
    ];
    for (const call of calls) await expect(call()).rejects.toThrow("REDIRECT:/accueil");
    expect(snapshot()).toBe(before);
    expect(h.createUploadUrl).not.toHaveBeenCalled();
  });
});

describe("vidéo d'un match (EF-40 à EF-42, ENF-05)", () => {
  const key = (teamId: string) => `video/${teamId}/11111111-1111-4111-8111-111111111111.mp4`;
  const upload = (sessionId: string) => requestVideoUploadAction({ sessionId, contentType: "video/mp4", size: 1000, imageRightConfirmed: true });
  const read = (sessionId: string) => GET(new Request(`http://localhost/video/${sessionId}/fichier`), { params: Promise.resolve({ sessionId }) });

  it("la clé d'envoi est créée avec l'équipe du match, pas celle du cookie", async () => {
    asCoach();
    expect((await upload("vieux2")).ok).toBe(true);
    expect(h.createUploadUrl).toHaveBeenCalledWith(expect.objectContaining({ kind: "video", teamId: "t2" }));
  });
  it("une clé d'une autre de mes équipes est refusée, celle de l'équipe du match acceptée", async () => {
    asCoach();
    expect((await attachVideoAction({ sessionId: "vieux2", key: key("t1"), imageRightConfirmed: true })).ok).toBe(false);
    expect(h.tables.video).toEqual([]);
    expect((await attachVideoAction({ sessionId: "vieux2", key: key("t2"), imageRightConfirmed: true })).ok).toBe(true);
    expect(h.tables.video).toHaveLength(1);
  });
  it("match d'une équipe étrangère : ni adresse d'envoi ni écriture", async () => {
    asCoach();
    expect((await upload("m3")).ok).toBe(false);
    expect((await attachVideoAction({ sessionId: "m3", key: key("t3"), imageRightConfirmed: true })).ok).toBe(false);
    expect(h.createUploadUrl).not.toHaveBeenCalled();
    expect(h.tables.video).toEqual([]);
  });

  it.each([undefined, "t1"])("lecture, coach membre, cookie %s : 307 vers l'adresse signée", async (cookie) => {
    asCoach();
    h.cookie = cookie;
    h.tables.video = [{ sessionId: "vieux2", fileKey: key("t2"), deletedAt: null }];
    const response = await read("vieux2");
    expect(response.status).toBe(307);
    expect(response.headers.get("Location")).toBe("/signee");
  });
  it.each([
    ["coach non membre", "COACH", "coach3"],
    ["joueur de l'équipe", "PLAYER", "me"],
  ])("lecture, %s : 404, aucune URL signée", async (_name, role, userId) => {
    h.role = role;
    h.userId = userId;
    h.tables.video = [{ sessionId: "vieux2", fileKey: key("t2"), deletedAt: null }];
    expect((await read("vieux2")).status).toBe(404);
    expect(h.getDownloadUrl).not.toHaveBeenCalled();
  });
});
