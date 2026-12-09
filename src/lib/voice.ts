// Règles de la note vocale (EF-53), pures : importées par le serveur et par le client.
export const VOICE_MAX_SECONDS = 60;

export function isValidVoiceSeconds(seconds: number): boolean {
  return Number.isInteger(seconds) && seconds >= 1 && seconds <= VOICE_MAX_SECONDS;
}

// « 0:07 », « 1:00 ».
export function voiceDuration(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}
