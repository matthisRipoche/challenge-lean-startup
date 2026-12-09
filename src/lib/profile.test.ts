// Profil choisi (EF-01) : mode d'accès, cookie, garde des comptes réels, requireAccess/requireRole, action de choix.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({
  cookie: undefined as string | undefined,
  set: vi.fn(),
  users: [] as { id: string; firstName: string; email: string; role: "PLAYER" | "COACH"; birthDate: Date }[],
}));

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => (name === "lucidd-profil" && h.cookie ? { name, value: h.cookie } : undefined),
    set: h.set,
  }),
  headers: async () => new Headers(),
}));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT:${url}`);
  },
}));
vi.mock("@/lib/auth", () => ({ auth: { api: { getSession: async () => null } } }));
vi.mock("@/lib/db", () => ({
  db: {
    user: { findUnique: async ({ where }: { where: { id: string } }) => h.users.find((u) => u.id === where.id) ?? null },
    teamMember: {
      findMany: async () => h.users.map((user) => ({ user })),
    },
    parentalConsent: { findUnique: async () => null },
  },
}));

import { chooseProfileAction } from "@/app/profil/actions";
import { getAuthMode, getProfileUser, isDemoEmail, listProfiles } from "@/lib/profile";
import { requireAccess, requireRole } from "@/lib/session";

const BIRTH = new Date("2000-01-01");
const fd = (id: string) => {
  const f = new FormData();
  f.set("id", id);
  return f;
};

beforeEach(() => {
  h.cookie = undefined;
  h.set.mockClear();
  h.users = [
    { id: "demo-user-marc", firstName: "Marc", email: "marc@demo.lucidd.test", role: "COACH", birthDate: BIRTH },
    { id: "demo-user-emma", firstName: "Emma", email: "emma@demo.lucidd.test", role: "PLAYER", birthDate: BIRTH },
    { id: "real-1", firstName: "Vrai", email: "vrai@gmail.com", role: "PLAYER", birthDate: BIRTH },
  ];
  vi.unstubAllEnvs();
});
afterEach(() => vi.unstubAllEnvs());

describe("getAuthMode", () => {
  it("profil par défaut, better-auth seulement si demandé", () => {
    vi.stubEnv("AUTH_MODE", "");
    expect(getAuthMode()).toBe("profil");
    vi.stubEnv("AUTH_MODE", "profil");
    expect(getAuthMode()).toBe("profil");
    vi.stubEnv("AUTH_MODE", "better-auth");
    expect(getAuthMode()).toBe("better-auth");
    vi.stubEnv("AUTH_MODE", "n'importe quoi");
    expect(getAuthMode()).toBe("profil");
  });
  it("variable absente : profil", () => {
    delete process.env.AUTH_MODE;
    expect(getAuthMode()).toBe("profil");
  });
});

describe("getProfileUser", () => {
  it("cookie absent, id inconnu ou compte réel : null", async () => {
    expect(await getProfileUser()).toBeNull();
    h.cookie = "inconnu";
    expect(await getProfileUser()).toBeNull();
    h.cookie = "real-1";
    expect(await getProfileUser()).toBeNull();
  });
  it("joueur de démo : SessionUser", async () => {
    h.cookie = "demo-user-emma";
    expect(await getProfileUser()).toMatchObject({ id: "demo-user-emma", name: "Emma", role: "PLAYER", email: "emma@demo.lucidd.test" });
  });
});

describe("listProfiles", () => {
  it("coach d'abord, jamais un compte réel", async () => {
    const profiles = await listProfiles();
    expect(profiles.map((p) => p.id)).toEqual(["demo-user-marc", "demo-user-emma"]);
  });
});

describe("requireAccess / requireRole en mode profil", () => {
  it("sans cookie : redirection vers /profil", async () => {
    await expect(requireAccess()).rejects.toThrow("REDIRECT:/profil");
  });
  it("avec un cookie joueur : renvoie l'utilisateur", async () => {
    h.cookie = "demo-user-emma";
    await expect(requireAccess()).resolves.toMatchObject({ id: "demo-user-emma" });
  });
  it("requireRole(COACH) : joueur renvoyé vers /accueil, coach accepté", async () => {
    h.cookie = "demo-user-emma";
    await expect(requireRole("COACH")).rejects.toThrow("REDIRECT:/accueil");
    h.cookie = "demo-user-marc";
    await expect(requireRole("COACH")).resolves.toMatchObject({ role: "COACH" });
  });
  it("mode better-auth : sans session, redirection vers /connexion", async () => {
    vi.stubEnv("AUTH_MODE", "better-auth");
    await expect(requireAccess()).rejects.toThrow("REDIRECT:/connexion");
  });
});

describe("isDemoEmail", () => {
  it("domaine de démo uniquement", () => {
    expect(isDemoEmail("emma@demo.lucidd.test")).toBe(true);
    expect(isDemoEmail("x@gmail.com")).toBe(false);
    expect(isDemoEmail("demo.lucidd.test@gmail.com")).toBe(false);
  });
});

describe("chooseProfileAction", () => {
  it("id de démo : cookie httpOnly puis redirection vers /accueil", async () => {
    await expect(chooseProfileAction(fd("demo-user-emma"))).rejects.toThrow("REDIRECT:/accueil");
    expect(h.set).toHaveBeenCalledTimes(1);
    const [name, value, options] = h.set.mock.calls[0];
    expect(name).toBe("lucidd-profil");
    expect(value).toBe("demo-user-emma");
    expect(options).toMatchObject({ httpOnly: true, sameSite: "lax", path: "/" });
  });
  it("id inconnu, compte réel ou vide : aucun cookie", async () => {
    await chooseProfileAction(fd("inconnu"));
    await chooseProfileAction(fd("real-1"));
    await chooseProfileAction(fd(""));
    expect(h.set).not.toHaveBeenCalled();
  });
});
