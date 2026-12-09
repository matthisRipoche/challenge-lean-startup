import "server-only";

import { randomUUID } from "node:crypto";

import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

import { deleteLocalFile, signLocalUrl } from "@/lib/storage-local";
import {
  extensionFor,
  isAllowedContentType,
  isAllowedSize,
  isDemoKey,
  kindOfKey,
  normalizeContentType,
  type FileKind,
  type UploadTarget,
} from "@/lib/storage-rules";

// Stockage de fichiers : pilote S3 (OVHcloud Object Storage) ou pilote local (repli).
// Aucune clé, aucune URL signée ni aucun corps de requête n'est journalisé.
export const SIGNED_URL_TTL_SECONDS = 300;

type Env = Record<string, string | undefined>;
const S3_VARS = ["S3_ENDPOINT", "S3_REGION", "S3_BUCKET", "S3_ACCESS_KEY", "S3_SECRET_KEY"] as const;

export function getStorageDriver(env: Env = process.env): "s3" | "local" {
  const forced = env.STORAGE_DRIVER;
  if (forced) {
    if (forced !== "s3" && forced !== "local") throw new Error("STORAGE_DRIVER doit valoir s3 ou local.");
    return forced;
  }
  return S3_VARS.every((name) => !!env[name]) ? "s3" : "local";
}

let s3Client: S3Client | undefined;
function s3(): { client: S3Client; bucket: string } {
  const { S3_ENDPOINT, S3_REGION, S3_BUCKET, S3_ACCESS_KEY, S3_SECRET_KEY } = process.env;
  if (!S3_ENDPOINT || !S3_REGION || !S3_BUCKET || !S3_ACCESS_KEY || !S3_SECRET_KEY) throw new Error("Configuration S3 incomplète.");
  s3Client ??= new S3Client({
    endpoint: S3_ENDPOINT,
    region: S3_REGION,
    credentials: { accessKeyId: S3_ACCESS_KEY, secretAccessKey: S3_SECRET_KEY },
    forcePathStyle: true,
    // Sans cela, le SDK glisse des x-amz-checksum-* dans l'URL signée, que le navigateur ne sait pas envoyer.
    requestChecksumCalculation: "WHEN_REQUIRED",
    responseChecksumValidation: "WHEN_REQUIRED",
  });
  return { client: s3Client, bucket: S3_BUCKET };
}

export async function createUploadUrl(opts: { kind: FileKind; teamId: string; contentType: string; size: number }): Promise<UploadTarget> {
  const { kind, teamId, contentType, size } = opts;
  if (!isAllowedContentType(kind, contentType)) throw new Error("Type de fichier refusé.");
  if (!isAllowedSize(kind, size)) throw new Error("Taille de fichier refusée.");
  const type = normalizeContentType(contentType);
  const key = `${kind}/${teamId}/${randomUUID()}.${extensionFor(kind, type)}`;
  const headers = { "Content-Type": type };

  if (getStorageDriver() === "local") return { key, url: signLocalUrl("PUT", key), method: "PUT", headers };

  const { client, bucket } = s3();
  const url = await getSignedUrl(client, new PutObjectCommand({ Bucket: bucket, Key: key, ContentType: type, ContentLength: size }), {
    expiresIn: SIGNED_URL_TTL_SECONDS,
  });
  return { key, url, method: "PUT", headers };
}

export async function getDownloadUrl(key: string): Promise<string> {
  if (isDemoKey(key)) return `/${key}`;
  if (!kindOfKey(key) || key.includes("..")) throw new Error("Clé de fichier inconnue.");
  if (getStorageDriver() === "local") return signLocalUrl("GET", key);
  const { client, bucket } = s3();
  return getSignedUrl(client, new GetObjectCommand({ Bucket: bucket, Key: key }), { expiresIn: SIGNED_URL_TTL_SECONDS });
}

export async function deleteFile(key: string): Promise<void> {
  if (isDemoKey(key)) return;
  if (getStorageDriver() === "local") return deleteLocalFile(key);
  const { client, bucket } = s3();
  await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
}
