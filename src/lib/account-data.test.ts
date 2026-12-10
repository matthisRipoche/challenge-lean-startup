// Suppression de compte : ce qui part, ce qui reste.
import { beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({
  teams: [] as { id: string; name: string; members: { userId: string; user: { role: string } }[] }[],
  deleted: [] as [string, unknown][],
  files: [] as string[],
  remove: (name: string) => async ({ where }: { where: unknown }) => void h.deleted.push([name, where]),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/storage", () => ({ deleteFile: async (key: string) => void h.files.push(key) }));
vi.mock("@/lib/photo-data", () => ({ getPhotoKey: async () => "photo/c1/p.jpg" }));
vi.mock("@/lib/db", () => ({
  db: {
    $transaction: async (ops: Promise<unknown>[]) => Promise.all(ops),
    mentalConsent: { findUnique: async () => ({ pseudonymId: "pseudo" }) },
    team: { findMany: async () => h.teams, deleteMany: h.remove("team") },
    user: { deleteMany: h.remove("user") },
    statAction: { deleteMany: h.remove("statAction") },
    feeling: { findMany: async () => [{ voiceKey: "voix/t1/v.webm" }], deleteMany: h.remove("feeling") },
    feelingSettings: { deleteMany: h.remove("feelingSettings") },
    playSystem: { findMany: async ({ where }: { where: { teamId: { in: string[] } } }) => where.teamId.in.map((id) => ({ fileKey: `systeme/${id}/s.png` })) },
    video: { findMany: async () => [] },
  },
}));

import { deleteAccount, getSoleCoachTeams } from "@/lib/account-data";

const member = (userId: string, role: string) => ({ userId, user: { role } });
const user = (id: string, role: "COACH" | "PLAYER") => ({ id, role, name: "X", email: "x@demo.test", birthDate: new Date("2000-01-01") });

beforeEach(() => {
  h.teams = [
    { id: "t1", name: "Seul", members: [member("c1", "COACH"), member("a", "PLAYER"), member("b", "PLAYER")] },
    { id: "t2", name: "À deux", members: [member("c1", "COACH"), member("c2", "COACH")] },
  ];
  h.deleted = [];
  h.files = [];
});

describe("getSoleCoachTeams", () => {
  it("seulement les équipes sans autre coach", async () => {
    expect(await getSoleCoachTeams("c1")).toEqual([{ id: "t1", name: "Seul", players: 2 }]);
  });
});

describe("deleteAccount", () => {
  it("coach : son compte, son ressenti, ses équipes à lui seul et leurs fichiers", async () => {
    await deleteAccount(user("c1", "COACH"));
    expect(h.deleted).toEqual([
      ["feeling", { pseudonymId: "pseudo" }],
      ["feelingSettings", { pseudonymId: "pseudo" }],
      ["statAction", { session: { teamId: { in: ["t1"] } } }],
      ["team", { id: { in: ["t1"] } }],
      ["user", { id: "c1" }],
    ]);
    expect(h.files.sort()).toEqual(["photo/c1/p.jpg", "systeme/t1/s.png", "voix/t1/v.webm"]);
  });

  it("joueur : aucune équipe supprimée", async () => {
    await deleteAccount(user("a", "PLAYER"));
    expect(h.deleted).toContainEqual(["team", { id: { in: [] } }]);
    expect(h.deleted).toContainEqual(["user", { id: "a" }]);
  });
});
