import { connection } from "next/server";

import { getStorageDriver } from "@/lib/storage";
import { localFileSize, openLocalFile, parseRange, resolveLocalPath, verifyLocalUrl, writeLocalFile } from "@/lib/storage-local";
import { contentTypeForKey, kindOfKey, maxBytes, normalizeContentType } from "@/lib/storage-rules";

// Pilote « local » seulement : envoi et lecture par URL signée (la signature fait foi, pas le cookie).
type Ctx = { params: Promise<{ key: string[] }> };

async function check(request: Request, ctx: Ctx, method: "PUT" | "GET"): Promise<{ key: string } | Response> {
  await connection();
  const { key: parts } = await ctx.params;
  const key = parts.join("/");
  if (getStorageDriver() !== "local" || !resolveLocalPath(key)) return new Response(null, { status: 404 });
  const { searchParams } = new URL(request.url);
  if (!verifyLocalUrl(method, key, searchParams.get("exp"), searchParams.get("sig"))) return new Response(null, { status: 403 });
  return { key };
}

export async function PUT(request: Request, ctx: Ctx) {
  const checked = await check(request, ctx, "PUT");
  if (checked instanceof Response) return checked;
  const { key } = checked;
  const kind = kindOfKey(key)!;
  const sent = normalizeContentType(request.headers.get("content-type") ?? "");
  if (sent !== contentTypeForKey(key)) return new Response(null, { status: 400 });
  const length = Number(request.headers.get("content-length"));
  if (Number.isFinite(length) && length > maxBytes(kind)) return new Response(null, { status: 413 });
  if (!request.body) return new Response(null, { status: 400 });
  const result = await writeLocalFile(key, request.body, maxBytes(kind));
  return new Response(null, { status: result === "ok" ? 200 : 413 });
}

export async function GET(request: Request, ctx: Ctx) {
  const checked = await check(request, ctx, "GET");
  if (checked instanceof Response) return checked;
  const { key } = checked;
  const size = await localFileSize(key);
  if (size === null) return new Response(null, { status: 404 });
  const range = parseRange(request.headers.get("range"), size);
  const headers: Record<string, string> = {
    "Content-Type": contentTypeForKey(key) ?? "application/octet-stream",
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "private, no-store",
    "Content-Disposition": "inline",
    "Accept-Ranges": "bytes",
  };
  if (range === "invalide") return new Response(null, { status: 416, headers: { ...headers, "Content-Range": `bytes */${size}` } });
  const file = await openLocalFile(key, range ?? undefined);
  if (!file) return new Response(null, { status: 404 });
  if (!range) return new Response(file.stream, { status: 200, headers: { ...headers, "Content-Length": String(size) } });
  return new Response(file.stream, {
    status: 206,
    headers: { ...headers, "Content-Length": String(range.end - range.start + 1), "Content-Range": `bytes ${range.start}-${range.end}/${size}` },
  });
}
