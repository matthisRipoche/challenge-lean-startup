// Proxy : contrôle optimiste du cookie, selon le mode d'accès (EF-01). Il ne vaut pas autorisation.
import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import { config, proxy } from "@/proxy";

const req = (path: string, cookie?: string) =>
  new NextRequest(`http://localhost:3000${path}`, cookie ? { headers: { cookie } } : undefined);

afterEach(() => vi.unstubAllEnvs());

describe("proxy en mode profil (défaut)", () => {
  it("sans cookie lucidd-profil : redirection vers /profil", () => {
    for (const path of ["/accueil", "/equipe", "/equipe/gestion"]) {
      const res = proxy(req(path));
      expect(res.status).toBe(307);
      expect(new URL(res.headers.get("location")!).pathname).toBe("/profil");
    }
  });
  it("avec le cookie : la requête passe", () => {
    const res = proxy(req("/accueil", "lucidd-profil=demo-user-emma"));
    expect(res.headers.get("location")).toBeNull();
    expect(res.status).toBe(200);
  });
  it("un cookie Better Auth ne suffit pas en mode profil", () => {
    const res = proxy(req("/accueil", "better-auth.session_token=abc"));
    expect(new URL(res.headers.get("location")!).pathname).toBe("/profil");
  });
});

describe("proxy en mode better-auth (ancien comportement)", () => {
  it("sans cookie de session : redirection vers /connexion", () => {
    vi.stubEnv("AUTH_MODE", "better-auth");
    const res = proxy(req("/accueil"));
    expect(new URL(res.headers.get("location")!).pathname).toBe("/connexion");
  });
  it("le cookie du profil ne donne rien", () => {
    vi.stubEnv("AUTH_MODE", "better-auth");
    const res = proxy(req("/accueil", "lucidd-profil=demo-user-emma"));
    expect(new URL(res.headers.get("location")!).pathname).toBe("/connexion");
  });
  it("avec le cookie de session : la requête passe", () => {
    vi.stubEnv("AUTH_MODE", "better-auth");
    const res = proxy(req("/accueil", "better-auth.session_token=abc"));
    expect(res.headers.get("location")).toBeNull();
  });
});

describe("matcher", () => {
  it("couvre /accueil, /accord-parental et /equipe", () => {
    expect(config.matcher).toEqual(expect.arrayContaining(["/accueil", "/accord-parental", "/equipe/:path*"]));
  });
  it("couvre /conseils et laisse /ressources ouvert à tous (EF-82)", () => {
    expect(config.matcher).toContain("/conseils/:path*");
    expect(config.matcher.some((m) => m.startsWith("/ressources"))).toBe(false);
  });
  it("couvre /systemes, pas /api/fichiers (la signature fait foi)", () => {
    expect(config.matcher).toContain("/systemes/:path*");
    expect(config.matcher.some((m) => m.startsWith("/api/fichiers"))).toBe(false);
  });
  it("/conseils/sommeil sans profil : redirection vers /profil", () => {
    const res = proxy(req("/conseils/sommeil"));
    expect(new URL(res.headers.get("location")!).pathname).toBe("/profil");
  });
});
