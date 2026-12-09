"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { saveAttendance } from "@/lib/attendance-data";
import { requireRole } from "@/lib/session";

const inputSchema = z.object({
  sessionId: z.string().min(1).max(64),
  status: z.enum(["PRESENT", "ABSENT"]),
});

// EF-11 : le joueur répond pour lui-même. Son id vient de la session du profil, jamais du formulaire.
// Après le début de la séance (RG-21), rien n'est écrit : l'écran se rafraîchit et le choix disparaît.
export async function answerAttendanceAction(formData: FormData): Promise<void> {
  const user = await requireRole("PLAYER");
  const parsed = inputSchema.safeParse({ sessionId: formData.get("sessionId"), status: formData.get("status") });
  if (!parsed.success) return;
  await saveAttendance(user.id, parsed.data.sessionId, parsed.data.status, new Date());
  revalidatePath("/calendrier", "layout");
  revalidatePath("/accueil");
}
