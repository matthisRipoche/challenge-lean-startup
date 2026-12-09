import "server-only";

import { db } from "@/lib/db";
import { getPseudonymId } from "@/lib/feeling-data";
import { CONSENTEMENT_RESSENTI_VERSION } from "@/lib/legal";
import { deleteFile } from "@/lib/storage";

// Consentement au suivi du ressenti : donné par une action sur un écran dédié, avec sa preuve (date, version).

export async function grantMentalConsent(userId: string): Promise<void> {
  const proof = { grantedAt: new Date(), textVersion: CONSENTEMENT_RESSENTI_VERSION };
  await db.mentalConsent.upsert({
    where: { userId },
    create: { userId, ...proof },
    update: { ...proof, withdrawnAt: null },
  });
}

// Retrait : les ressentis, les notes vocales et le suivi du cycle sont effacés, plus rien n'est partagé.
export async function withdrawMentalConsent(userId: string): Promise<void> {
  const pseudonymId = await getPseudonymId(userId);
  if (!pseudonymId) return;
  const voices = await db.feeling.findMany({ where: { pseudonymId, voiceKey: { not: null } }, select: { voiceKey: true } });
  await db.$transaction([
    db.feeling.deleteMany({ where: { pseudonymId } }),
    db.feelingSettings.deleteMany({ where: { pseudonymId } }),
    db.sharingChoice.updateMany({ where: { userId }, data: { globalMood: false, detail: false, comments: false, cycle: false } }),
    db.mentalConsent.update({ where: { userId }, data: { withdrawnAt: new Date() } }),
  ]);
  for (const { voiceKey } of voices) if (voiceKey) await deleteFile(voiceKey);
}
