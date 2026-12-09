import "server-only";

import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { createReadStream, createWriteStream } from "node:fs";
import { mkdir, rename, stat, unlink } from "node:fs/promises";
import path from "node:path";
import { Readable, Transform } from "node:stream";
import { pipeline } from "node:stream/promises";

import { keyBelongsTo, type FileKind } from "@/lib/storage-rules";

// Pilote « local » : repli de démo et de développement. Même modèle que S3 : l'URL signée est la capacité,
// valable 5 minutes. Rien n'est journalisé ici (ni clé, ni URL).
const TTL_SECONDS = 300;
const DEV_SECRET = "lucidd-dev-storage-secret-ne-pas-utiliser-en-production";
const KEY_PATTERN = /^(systeme|voix|video|photo)\/([A-Za-z0-9_-]+)\/([0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})\.([a-z0-9]+)$/;

type Method = "PUT" | "GET";

function secret(): string {
  const value = process.env.STORAGE_SIGNING_SECRET || process.env.BETTER_AUTH_SECRET;
  if (value) return value;
  if (process.env.NODE_ENV === "production") throw new Error("Secret de signature du stockage manquant.");
  return DEV_SECRET;
}

function storageDir(): string {
  return path.resolve(process.env.STORAGE_LOCAL_DIR || "./.data/fichiers");
}

function sign(method: Method, key: string, exp: string): string {
  return createHmac("sha256", secret()).update(`${method}\n${key}\n${exp}`).digest("hex");
}

export function signLocalUrl(method: Method, key: string, now: Date = new Date()): string {
  const exp = String(Math.floor(now.getTime() / 1000) + TTL_SECONDS);
  return `/api/fichiers/${key}?exp=${exp}&sig=${sign(method, key, exp)}`;
}

export function verifyLocalUrl(method: Method, key: string, exp: string | null, sig: string | null, now: Date = new Date()): boolean {
  if (!exp || !sig || !/^\d+$/.test(exp)) return false;
  if (Number(exp) < Math.floor(now.getTime() / 1000)) return false;
  const expected = Buffer.from(sign(method, key, exp), "hex");
  const given = Buffer.from(sig, "hex");
  return given.length === expected.length && timingSafeEqual(given, expected);
}

// null si la clé n'a pas la forme <genre>/<segment>/<uuid>.<ext> ou si le chemin sort du dossier.
export function resolveLocalPath(key: string): string | null {
  const match = KEY_PATTERN.exec(key);
  if (!match) return null;
  const [, kind, segment] = match;
  if (!keyBelongsTo(kind as FileKind, segment, key)) return null;
  const dir = storageDir();
  const full = path.resolve(dir, key);
  return full.startsWith(dir + path.sep) ? full : null;
}

export async function writeLocalFile(key: string, body: ReadableStream<Uint8Array>, maxBytes: number): Promise<"ok" | "trop-gros"> {
  const target = resolveLocalPath(key);
  if (!target) throw new Error("Clé invalide.");
  await mkdir(path.dirname(target), { recursive: true });
  const temp = `${target}.${randomUUID()}.tmp`;
  let total = 0;
  let tooBig = false;
  const counter = new Transform({
    transform(chunk: Buffer, _encoding, callback) {
      total += chunk.length;
      if (total > maxBytes) {
        tooBig = true;
        callback(new Error("trop-gros"));
        return;
      }
      callback(null, chunk);
    },
  });
  try {
    await pipeline(Readable.fromWeb(body as never), counter, createWriteStream(temp));
    await rename(temp, target);
    return "ok";
  } catch (error) {
    await unlink(temp).catch(() => undefined);
    if (tooBig) return "trop-gros";
    throw error;
  }
}

// Taille du fichier, null s'il est absent.
export async function localFileSize(key: string): Promise<number | null> {
  const target = resolveLocalPath(key);
  if (!target) return null;
  const info = await stat(target).catch(() => null);
  return info?.isFile() ? info.size : null;
}

export async function openLocalFile(
  key: string,
  range?: { start: number; end: number },
): Promise<{ stream: ReadableStream; size: number } | null> {
  const target = resolveLocalPath(key);
  if (!target) return null;
  const info = await stat(target).catch(() => null);
  if (!info || !info.isFile()) return null;
  const stream = createReadStream(target, range ? { start: range.start, end: range.end } : undefined);
  return { stream: Readable.toWeb(stream) as ReadableStream, size: info.size };
}

// Une seule plage : "bytes=a-b", "bytes=a-" ou "bytes=-n".
export function parseRange(header: string | null, size: number): { start: number; end: number } | "invalide" | null {
  if (!header) return null;
  const match = /^bytes=(\d*)-(\d*)$/.exec(header.trim());
  if (!match || (match[1] === "" && match[2] === "")) return "invalide";
  let start: number;
  let end: number;
  if (match[1] === "") {
    const suffix = Number(match[2]);
    if (suffix === 0) return "invalide";
    start = Math.max(size - suffix, 0);
    end = size - 1;
  } else {
    start = Number(match[1]);
    end = match[2] === "" ? size - 1 : Math.min(Number(match[2]), size - 1);
  }
  if (start >= size || start > end) return "invalide";
  return { start, end };
}

export async function deleteLocalFile(key: string): Promise<void> {
  const target = resolveLocalPath(key);
  if (!target) return;
  await unlink(target).catch(() => undefined);
}
