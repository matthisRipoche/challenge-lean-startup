// Règles du stockage de fichiers : pures, sans accès réseau ni disque. Importées par le serveur et par le client.

export type FileKind = "systeme" | "voix" | "video" | "photo";
export type UploadTarget = { key: string; url: string; method: "PUT"; headers: Record<string, string> };

const MB = 1024 * 1024;

// Type MIME vers extension. Tout le reste en découle.
const FILE_RULES: Record<FileKind, { types: Record<string, string>; maxBytes: number }> = {
  systeme: { types: { "image/png": "png", "image/jpeg": "jpg", "application/pdf": "pdf" }, maxBytes: 10 * MB },
  voix: { types: { "audio/webm": "webm", "audio/mp4": "m4a", "audio/mpeg": "mp3" }, maxBytes: 2 * MB },
  // Photo de profil : recadrée et réduite par le navigateur avant l'envoi. Rangée sous l'id du compte, pas d'une équipe.
  photo: { types: { "image/jpeg": "jpg" }, maxBytes: 1 * MB },
  video: { types: { "video/mp4": "mp4", "video/quicktime": "mov" }, maxBytes: 500 * MB },
};

const KINDS = Object.keys(FILE_RULES) as FileKind[];
const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}";

// "Audio/WebM; codecs=opus" -> "audio/webm"
export function normalizeContentType(contentType: string): string {
  return contentType.split(";")[0].trim().toLowerCase();
}

export function isAllowedContentType(kind: FileKind, contentType: string): boolean {
  return Object.hasOwn(FILE_RULES[kind].types, normalizeContentType(contentType));
}

export function maxBytes(kind: FileKind): number {
  return FILE_RULES[kind].maxBytes;
}

export function isAllowedSize(kind: FileKind, size: number): boolean {
  return Number.isInteger(size) && size > 0 && size <= maxBytes(kind);
}

export function extensionFor(kind: FileKind, contentType: string): string | null {
  const type = normalizeContentType(contentType);
  return Object.hasOwn(FILE_RULES[kind].types, type) ? FILE_RULES[kind].types[type] : null;
}

function typeForExtension(kind: FileKind, ext: string): string | null {
  const entry = Object.entries(FILE_RULES[kind].types).find(([, e]) => e === ext);
  return entry ? entry[0] : null;
}

export function isDemoKey(key: string): boolean {
  return /^demo\/[A-Za-z0-9._-]+$/.test(key) && !key.includes("..");
}

// Genre de fichier d'une clé générée par le serveur (<genre>/<équipe>/<uuid>.<ext>), sinon null.
export function kindOfKey(key: string): FileKind | null {
  const match = /^([a-z]+)\/[^/]+\/[^/]+$/.exec(key);
  const kind = match ? (match[1] as FileKind) : null;
  return kind && KINDS.includes(kind) ? kind : null;
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function keyBelongsTo(kind: FileKind, teamId: string, key: string): boolean {
  if (!teamId || !key) return false;
  const match = new RegExp(`^${kind}/${escapeRegExp(teamId)}/${UUID}\\.([a-z0-9]+)$`).exec(key);
  return !!match && typeForExtension(kind, match[1]) !== null;
}

export function contentTypeForKey(key: string): string | null {
  const match = /^([a-z]+)\/.*\.([a-z0-9]+)$/.exec(key);
  if (!match) return null;
  const [, folder, ext] = match;
  if (folder === "demo") return isDemoKey(key) ? findAnyType(ext) : null;
  if (!KINDS.includes(folder as FileKind)) return null;
  return typeForExtension(folder as FileKind, ext);
}

function findAnyType(ext: string): string | null {
  for (const kind of KINDS) {
    const type = typeForExtension(kind, ext);
    if (type) return type;
  }
  return null;
}
