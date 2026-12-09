import { randomInt } from "node:crypto";

// Sans 0 O 1 I L : pas d'ambiguïté à la lecture ou à la dictée.
export const INVITATION_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
export const INVITATION_CODE_LENGTH = 6;

export function generateInvitationCode(): string {
  let code = "";
  for (let i = 0; i < INVITATION_CODE_LENGTH; i++) {
    code += INVITATION_ALPHABET[randomInt(INVITATION_ALPHABET.length)];
  }
  return code;
}

// Insensible à la casse, aux espaces et aux tirets.
export function normalizeInvitationCode(raw: string): string {
  return raw.replace(/[\s-]+/g, "").toUpperCase();
}
