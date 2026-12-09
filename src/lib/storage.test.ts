// Module de stockage : choix du pilote, URL signées hors ligne (aucun appel réseau), ENF-05.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { createUploadUrl, deleteFile, getDownloadUrl, getStorageDriver, SIGNED_URL_TTL_SECONDS } from "@/lib/storage";
import { keyBelongsTo } from "@/lib/storage-rules";

const UUID = "123e4567-e89b-42d3-a456-426614174000";
const S3 = {
  S3_ENDPOINT: "https://s3.gra.io.cloud.ovh.net",
  S3_REGION: "gra",
  S3_BUCKET: "lucidd-test",
  S3_ACCESS_KEY: "fake-access-key",
  S3_SECRET_KEY: "fake-secret-key",
};
const useS3 = () => Object.entries(S3).forEach(([k, v]) => vi.stubEnv(k, v));
const MB = 1024 * 1024;

beforeEach(() => {
  vi.stubGlobal("fetch", () => {
    throw new Error("appel réseau interdit");
  });
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("getStorageDriver", () => {
  it("local sans variables, s3 avec les 5, local avec 4", () => {
    expect(getStorageDriver({})).toBe("local");
    expect(getStorageDriver(S3)).toBe("s3");
    expect(getStorageDriver({ ...S3, S3_SECRET_KEY: "" })).toBe("local");
    const { S3_BUCKET: _omit, ...four } = S3; // eslint-disable-line @typescript-eslint/no-unused-vars
    expect(getStorageDriver(four)).toBe("local");
  });
  it("STORAGE_DRIVER force le choix, une valeur inconnue lève", () => {
    expect(getStorageDriver({ STORAGE_DRIVER: "local", ...S3 })).toBe("local");
    expect(getStorageDriver({ STORAGE_DRIVER: "s3" })).toBe("s3");
    expect(() => getStorageDriver({ STORAGE_DRIVER: "ftp" })).toThrow();
  });
  it("la durée de vie des URL est de 300 secondes", () => {
    expect(SIGNED_URL_TTL_SECONDS).toBe(300);
  });
});

describe("createUploadUrl, pilote s3 (clés fictives)", () => {
  beforeEach(useS3);

  it("URL signée de 5 minutes, sans somme de contrôle, Content-Length signé", async () => {
    const target = await createUploadUrl({ kind: "systeme", teamId: "t1", contentType: "application/pdf", size: 1000 });
    expect(keyBelongsTo("systeme", "t1", target.key)).toBe(true);
    expect(target.method).toBe("PUT");
    expect(target.url).toContain("X-Amz-Expires=300");
    expect(target.url).toContain("X-Amz-Signature");
    expect(target.url.toLowerCase()).not.toContain("x-amz-checksum");
    expect(target.url.toLowerCase()).not.toContain("x-amz-sdk-checksum-algorithm");
    const signed = new URL(target.url).searchParams.get("X-Amz-SignedHeaders") ?? "";
    expect(signed.split(";")).toContain("content-length");
    expect(target.headers).toEqual({ "Content-Type": "application/pdf" });
  });
  it("la clé ne contient pas le bucket et change à chaque appel", async () => {
    const opts = { kind: "systeme", teamId: "t1", contentType: "image/png", size: 10 } as const;
    const a = await createUploadUrl(opts);
    const b = await createUploadUrl(opts);
    expect(a.key).not.toBe(b.key);
    expect(a.key).not.toContain("lucidd-test");
  });
  it("accepte audio/webm;codecs=opus et normalise", async () => {
    const t = await createUploadUrl({ kind: "voix", teamId: "t1", contentType: "audio/webm;codecs=opus", size: 5000 });
    expect(t.headers["Content-Type"]).toBe("audio/webm");
    expect(t.key.endsWith(".webm")).toBe(true);
  });
  it.each([
    ["svg", { kind: "systeme", contentType: "image/svg+xml", size: 10 }],
    ["trop lourd", { kind: "systeme", contentType: "image/png", size: 10 * MB + 1 }],
    ["vide", { kind: "systeme", contentType: "image/png", size: 0 }],
    ["voix + mp4 vidéo", { kind: "voix", contentType: "video/mp4", size: 10 }],
  ] as const)("refuse : %s", async (_l, input) => {
    await expect(createUploadUrl({ ...input, teamId: "t1" })).rejects.toThrow();
  });
  it("getDownloadUrl signe 5 minutes pour le bucket", async () => {
    const url = await getDownloadUrl(`systeme/t1/${UUID}.png`);
    expect(url).toContain("X-Amz-Expires=300");
    expect(url).toContain("lucidd-test");
  });
});

describe("pilote local", () => {
  it("l'URL d'envoi est signée et sous /api/fichiers/", async () => {
    vi.stubEnv("STORAGE_DRIVER", "local");
    const t = await createUploadUrl({ kind: "systeme", teamId: "t1", contentType: "image/png", size: 10 });
    expect(t.url.startsWith("/api/fichiers/systeme/t1/")).toBe(true);
    expect(t.url).toContain("exp=");
    expect(t.url).toContain("sig=");
  });
});

describe("getDownloadUrl et deleteFile", () => {
  it("clé de démo : fichier statique, sans signature", async () => {
    expect(await getDownloadUrl("demo/systeme-1.png")).toBe("/demo/systeme-1.png");
  });
  it("clés inconnues ou avec .. : erreur", async () => {
    await expect(getDownloadUrl("demo/../x")).rejects.toThrow();
    await expect(getDownloadUrl("n-importe-quoi")).rejects.toThrow();
    await expect(getDownloadUrl(`systeme/../t1/${UUID}.png`)).rejects.toThrow();
  });
  it("deleteFile d'une clé de démo ne lève pas", async () => {
    await expect(deleteFile("demo/systeme-1.png")).resolves.toBeUndefined();
  });
});
