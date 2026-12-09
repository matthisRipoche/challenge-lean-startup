// Règles du stockage (pures) : types, tailles, forme des clés (EF-64, ENF-05).
import { describe, expect, it } from "vitest";

import {
  contentTypeForKey,
  extensionFor,
  isAllowedContentType,
  isAllowedSize,
  isDemoKey,
  keyBelongsTo,
  kindOfKey,
  maxBytes,
  normalizeContentType,
} from "@/lib/storage-rules";

const UUID = "123e4567-e89b-42d3-a456-426614174000";
const MB = 1024 * 1024;

describe("isAllowedContentType", () => {
  it.each([
    ["systeme", "application/pdf", true],
    ["systeme", "image/png", true],
    ["systeme", "image/jpeg", true],
    ["systeme", "image/svg+xml", false],
    ["systeme", "text/html", false],
    ["systeme", "video/mp4", false],
    ["voix", "audio/webm", true],
    ["video", "video/quicktime", true],
    ["video", "video/x-msvideo", false],
  ] as const)("%s / %s : %s", (kind, type, expected) => {
    expect(isAllowedContentType(kind, type)).toBe(expected);
  });
  it("normalise les paramètres et la casse", () => {
    expect(normalizeContentType("Audio/WebM; codecs=opus")).toBe("audio/webm");
    expect(normalizeContentType("audio/webm;codecs=opus")).toBe("audio/webm");
    expect(isAllowedContentType("voix", "audio/webm;codecs=opus")).toBe(true);
  });
  it("refuse les noms hérités de Object (constructor, __proto__)", () => {
    expect(isAllowedContentType("systeme", "constructor")).toBe(false);
    expect(isAllowedContentType("systeme", "__proto__")).toBe(false);
  });
});

describe("tailles", () => {
  it("plafonds : systeme 10 Mo, voix 2 Mo, video 500 Mo", () => {
    expect(maxBytes("systeme")).toBe(10 * MB);
    expect(maxBytes("voix")).toBe(2 * MB);
    expect(maxBytes("video")).toBe(500 * MB);
  });
  it.each([
    [10 * MB, true],
    [10 * MB + 1, false],
    [1, true],
    [0, false],
    [-1, false],
    [1.5, false],
    [NaN, false],
    [Infinity, false],
  ])("systeme, %s octets : %s", (size, expected) => {
    expect(isAllowedSize("systeme", size)).toBe(expected);
  });
});

describe("extensionFor", () => {
  it("donne l'extension du type, null sinon", () => {
    expect(extensionFor("systeme", "image/jpeg")).toBe("jpg");
    expect(extensionFor("voix", "audio/mp4")).toBe("m4a");
    expect(extensionFor("systeme", "video/mp4")).toBeNull();
  });
});

describe("keyBelongsTo", () => {
  it("accepte la clé de l'équipe, du bon genre, d'une extension autorisée", () => {
    expect(keyBelongsTo("systeme", "t1", `systeme/t1/${UUID}.png`)).toBe(true);
  });
  it.each([
    ["autre équipe", "systeme", "t2", `systeme/t1/${UUID}.png`],
    ["traversée", "systeme", "t1", `systeme/t1/../t2/${UUID}.png`],
    ["autre genre", "systeme", "t1", `video/t1/${UUID}.mp4`],
    ["extension .exe", "systeme", "t1", `systeme/t1/${UUID}.exe`],
    ["extension d'un autre genre", "systeme", "t1", `systeme/t1/${UUID}.mp4`],
    ["clé vide", "systeme", "t1", ""],
    ["clé de démo", "systeme", "t1", "demo/systeme-1.png"],
    ["pas un uuid", "systeme", "t1", "systeme/t1/abc.png"],
    ["équipe vide", "systeme", "", `systeme//${UUID}.png`],
  ])("refuse : %s", (_label, kind, team, key) => {
    expect(keyBelongsTo(kind as "systeme", team, key)).toBe(false);
  });
  it("le teamId n'est pas interprété comme une expression régulière", () => {
    expect(keyBelongsTo("systeme", ".*", `systeme/t1/${UUID}.png`)).toBe(false);
  });
});

describe("kindOfKey", () => {
  it("reconnaît les trois genres", () => {
    expect(kindOfKey(`systeme/t1/${UUID}.png`)).toBe("systeme");
    expect(kindOfKey(`voix/t1/${UUID}.m4a`)).toBe("voix");
    expect(kindOfKey(`video/t1/${UUID}.mp4`)).toBe("video");
  });
  it("null hors des trois genres ou mal formée", () => {
    expect(kindOfKey(`autre/t1/${UUID}.png`)).toBeNull();
    expect(kindOfKey("demo/systeme-1.png")).toBeNull();
    expect(kindOfKey("")).toBeNull();
    expect(kindOfKey("systeme/t1")).toBeNull();
  });
});

describe("contentTypeForKey", () => {
  it("d'après l'extension", () => {
    expect(contentTypeForKey(`voix/t1/${UUID}.m4a`)).toBe("audio/mp4");
    expect(contentTypeForKey("demo/systeme-1.png")).toBe("image/png");
    expect(contentTypeForKey("x/y.exe")).toBeNull();
  });
});

describe("isDemoKey", () => {
  it("clés demo/ à plat seulement", () => {
    expect(isDemoKey("demo/systeme-1.png")).toBe(true);
    expect(isDemoKey("demo/../.env")).toBe(false);
    expect(isDemoKey("demo/a/b.png")).toBe(false);
    expect(isDemoKey("systeme/t1/x.png")).toBe(false);
  });
});
