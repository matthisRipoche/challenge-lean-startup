"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { getPseudonymId } from "@/lib/feeling-data";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/session";
import { SHARING_CATEGORIES } from "@/lib/sharing";

const inputSchema = z.object({
  category: z.enum(SHARING_CATEGORIES),
  value: z.enum(["true", "false"]).transform((v) => v === "true"),
});

// EF-54 / EF-55 : un interrupteur à la fois. Effet immédiat côté coach (RG-11).
export async function setSharingAction(formData: FormData): Promise<void> {
  const user = await requireRole("PLAYER");
  const parsed = inputSchema.safeParse({ category: formData.get("category"), value: formData.get("value") });
  if (!parsed.success) return;
  const { category, value } = parsed.data;

  // Le cycle ne se partage que si le joueur le suit.
  if (category === "cycle" && value) {
    const pseudonymId = await getPseudonymId(user.id);
    const settings = pseudonymId ? await db.feelingSettings.findUnique({ where: { pseudonymId }, select: { cycleEnabled: true } }) : null;
    if (!settings?.cycleEnabled) return;
  }

  await db.sharingChoice.upsert({
    where: { userId: user.id },
    create: { userId: user.id, [category]: value },
    update: { [category]: value },
  });
  revalidatePath("/reglages");
  revalidatePath("/sante");
}

// Active ou coupe le suivi du cycle. Le couper remet aussi le partage du cycle à false.
export async function setCycleEnabledAction(formData: FormData): Promise<void> {
  const user = await requireRole("PLAYER");
  const parsed = z.enum(["true", "false"]).safeParse(formData.get("value"));
  if (!parsed.success) return;
  const enabled = parsed.data === "true";

  const pseudonymId = await getPseudonymId(user.id);
  if (!pseudonymId) return;
  await db.feelingSettings.upsert({
    where: { pseudonymId },
    create: { pseudonymId, cycleEnabled: enabled },
    update: { cycleEnabled: enabled },
  });
  if (!enabled) {
    await db.sharingChoice.upsert({
      where: { userId: user.id },
      create: { userId: user.id, cycle: false },
      update: { cycle: false },
    });
  }
  revalidatePath("/reglages");
  revalidatePath("/sante");
}
