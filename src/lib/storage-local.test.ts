// Pilote local et Route Handler /api/fichiers, dans un dossier temporaire (ENF-05). Aucun appel réseau.
import { mkdtemp, readdir, readFile, rm, stat, writeFile, mkdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/server", async (orig) => ({ ...(await orig<typeof import("next/server")>()), connection: async () => {} }));

import { GET, PUT } from "@/app/api/fichiers/[...key]/route";
import { openLocalFile, parseRange, resolveLocalPath, signLocalUrl, verifyLocalUrl, writeLocalFile } from "@/lib/storage-local";

const UUID = "123e4567-e89b-42d3-a456-426614174000";
const KEY = `systeme/t1/${UUID}.png`;
const NOW = new Date("2026-12-09T10:00:00Z");
let dir: string;

const stream = (bytes: number) =>
  new ReadableStream<Uint8Array>({
    start(c) {
      c.enqueue(new Uint8Array(bytes).fill(7));
      c.close();
    },
  });
const parse = (url: string) => {
  const u = new URL(url, "http://localhost");
  return { exp: u.searchParams.get("exp"), sig: u.searchParams.get("sig") };
};
const ctx = (key: string) => ({ params: Promise.resolve({ key: key.split("/") }) });
const files = async () => {
  try {
    return (await readdir(path.join(dir, "systeme", "t1"))).length;
  } catch {
    return 0;
  }
};

beforeAll(async () => {
  dir = await mkdtemp(path.join(tmpdir(), "lucidd-test-"));
  vi.stubEnv("STORAGE_LOCAL_DIR", dir);
  vi.stubEnv("STORAGE_SIGNING_SECRET", "secret-de-test");
  vi.stubGlobal("fetch", () => {
    throw new Error("appel réseau interdit");
  });
});
afterAll(async () => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  await rm(dir, { recursive: true, force: true });
});
beforeEach(async () => {
  vi.stubEnv("STORAGE_DRIVER", "local");
  await rm(path.join(dir, "systeme"), { recursive: true, force: true });
});

describe("signature", () => {
  it("valide à t, t+299 s ; expirée à t+301 s", () => {
    const { exp, sig } = parse(signLocalUrl("PUT", KEY, NOW));
    expect(verifyLocalUrl("PUT", KEY, exp, sig, NOW)).toBe(true);
    expect(verifyLocalUrl("PUT", KEY, exp, sig, new Date(NOW.getTime() + 299_000))).toBe(true);
    expect(verifyLocalUrl("PUT", KEY, exp, sig, new Date(NOW.getTime() + 301_000))).toBe(false);
  });
  it("exp vaut now + 300 s", () => {
    expect(Number(parse(signLocalUrl("GET", KEY, NOW)).exp)).toBe(NOW.getTime() / 1000 + 300);
  });
  it("refuse mauvaise méthode, autre clé, signature altérée, valeurs absentes ou non numériques", () => {
    const { exp, sig } = parse(signLocalUrl("PUT", KEY, NOW));
    expect(verifyLocalUrl("GET", KEY, exp, sig, NOW)).toBe(false);
    expect(verifyLocalUrl("PUT", `systeme/t1/${UUID.replace("4000", "4001")}.png`, exp, sig, NOW)).toBe(false);
    const bad = sig!.slice(0, -1) + (sig!.endsWith("0") ? "1" : "0");
    expect(verifyLocalUrl("PUT", KEY, exp, bad, NOW)).toBe(false);
    expect(verifyLocalUrl("PUT", KEY, null, sig, NOW)).toBe(false);
    expect(verifyLocalUrl("PUT", KEY, exp, null, NOW)).toBe(false);
    expect(verifyLocalUrl("PUT", KEY, "abc", sig, NOW)).toBe(false);
    expect(verifyLocalUrl("PUT", KEY, exp, "zz", NOW)).toBe(false);
  });
});

describe("resolveLocalPath", () => {
  it("chemin dans le dossier pour une clé valide", () => {
    expect(resolveLocalPath(KEY)).toBe(path.join(dir, KEY));
  });
  it.each(["systeme/t1/../../secret.png", "../x", "/etc/passwd", "demo/systeme-1.png", `autre/t1/${UUID}.png`, `systeme/../${UUID}.png`])(
    "null pour %s",
    (key) => expect(resolveLocalPath(key)).toBeNull(),
  );
});

describe("parseRange", () => {
  it.each([
    ["bytes=0-9", { start: 0, end: 9 }],
    ["bytes=90-", { start: 90, end: 99 }],
    ["bytes=-10", { start: 90, end: 99 }],
    ["bytes=0-999", { start: 0, end: 99 }],
    ["bytes=100-", "invalide"],
    ["bytes=0-9,20-29", "invalide"],
    ["bytes=9-0", "invalide"],
    ["n-importe-quoi", "invalide"],
    [null, null],
  ] as const)("%s", (header, expected) => expect(parseRange(header, 100)).toEqual(expected));
});

describe("writeLocalFile et openLocalFile", () => {
  it("100 octets pour un plafond de 100 : ok, relisible", async () => {
    expect(await writeLocalFile(KEY, stream(100), 100)).toBe("ok");
    const f = await openLocalFile(KEY);
    expect(f?.size).toBe(100);
    expect(Buffer.from(await new Response(f!.stream).arrayBuffer())).toEqual(Buffer.alloc(100, 7));
  });
  it("101 octets pour un plafond de 100 : trop-gros, aucun fichier", async () => {
    expect(await writeLocalFile(KEY, stream(101), 100)).toBe("trop-gros");
    expect(await openLocalFile(KEY)).toBeNull();
    expect(await files()).toBe(0);
  });
  it("fichier absent : null ; plage 10-19 : 10 octets", async () => {
    expect(await openLocalFile(KEY)).toBeNull();
    await writeLocalFile(KEY, stream(100), 100);
    const f = await openLocalFile(KEY, { start: 10, end: 19 });
    expect((await new Response(f!.stream).arrayBuffer()).byteLength).toBe(10);
  });
});

describe("Route Handler PUT", () => {
  const put = (key: string, init: { type?: string; body?: BodyInit | null; url?: string } = {}) => {
    const url = init.url ?? signLocalUrl("PUT", key);
    return PUT(
      new Request(`http://localhost${url}`, {
        method: "PUT",
        headers: init.type === undefined ? { "Content-Type": "image/png" } : { "Content-Type": init.type },
        body: init.body === undefined ? new Uint8Array(100) : init.body,
      }),
      ctx(key),
    );
  };
  it("URL signée valide : 200 et fichier écrit", async () => {
    expect((await put(KEY)).status).toBe(200);
    expect((await stat(path.join(dir, KEY))).size).toBe(100);
  });
  it("sans signature : 403, rien écrit", async () => {
    expect((await put(KEY, { url: `/api/fichiers/${KEY}` })).status).toBe(403);
    expect(await files()).toBe(0);
  });
  it("URL expirée : 403", async () => {
    const url = signLocalUrl("PUT", KEY, new Date(Date.now() - 600_000));
    expect((await put(KEY, { url })).status).toBe(403);
  });
  it("URL de lecture utilisée pour écrire (mauvaise méthode) : 403", async () => {
    expect((await put(KEY, { url: signLocalUrl("GET", KEY) })).status).toBe(403);
  });
  it("Content-Type différent de la clé : 400", async () => {
    expect((await put(KEY, { type: "application/pdf" })).status).toBe(400);
    expect(await files()).toBe(0);
  });
  it("plus de 10 Mo : 413 et aucun fichier", async () => {
    const res = await put(KEY, { body: new Uint8Array(10 * 1024 * 1024 + 1) });
    expect(res.status).toBe(413);
    expect(await files()).toBe(0);
  });
  it("clé hors forme (.. ou hors des trois genres) : 404", async () => {
    expect((await put(`systeme/t1/../x.png`)).status).toBe(404);
    expect((await put(`autre/t1/${UUID}.png`)).status).toBe(404);
  });
  it("pilote s3 actif : 404", async () => {
    vi.stubEnv("STORAGE_DRIVER", "s3");
    expect((await put(KEY)).status).toBe(404);
  });
});

describe("Route Handler GET", () => {
  const get = (key: string, headers: Record<string, string> = {}, url = signLocalUrl("GET", key)) =>
    GET(new Request(`http://localhost${url}`, { headers }), ctx(key));

  beforeEach(async () => {
    await mkdir(path.dirname(path.join(dir, KEY)), { recursive: true });
    await writeFile(path.join(dir, KEY), Buffer.alloc(100, 7));
  });

  it("200 avec les en-têtes de sécurité", async () => {
    const res = await get(KEY);
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toBe("image/png");
    expect(res.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(res.headers.get("Cache-Control")).toContain("no-store");
    expect((await readFile(path.join(dir, KEY))).length).toBe(100);
    expect((await res.arrayBuffer()).byteLength).toBe(100);
  });
  it("Range valide : 206 et Content-Range", async () => {
    const res = await get(KEY, { Range: "bytes=0-9" });
    expect(res.status).toBe(206);
    expect(res.headers.get("Content-Range")).toBe("bytes 0-9/100");
    expect((await res.arrayBuffer()).byteLength).toBe(10);
  });
  it("Range invalide : 416", async () => {
    expect((await get(KEY, { Range: "bytes=500-" })).status).toBe(416);
  });
  it("URL expirée : 403 ; URL d'envoi : 403", async () => {
    expect((await get(KEY, {}, signLocalUrl("GET", KEY, new Date(Date.now() - 600_000)))).status).toBe(403);
    expect((await get(KEY, {}, signLocalUrl("PUT", KEY))).status).toBe(403);
  });
  it("clés avec .. ou hors des trois genres : 404", async () => {
    expect((await get("systeme/t1/../../x.png")).status).toBe(404);
    expect((await get(`autre/t1/${UUID}.png`)).status).toBe(404);
  });
  it("fichier absent mais URL valide : 404", async () => {
    expect((await get(`systeme/t1/${UUID.replace("4000", "4001")}.png`)).status).toBe(404);
  });
});
