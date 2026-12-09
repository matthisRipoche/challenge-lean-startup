"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { FormAlert } from "@/components/form-alert";
import { Button } from "@/components/ui/button";
import { TITLE_MAX } from "@/lib/play-systems";
import { isAllowedContentType, isAllowedSize, maxBytes } from "@/lib/storage-rules";
import { uploadFile } from "@/lib/upload-client";

import { createPlaySystemAction, requestPlaySystemUploadAction } from "../actions";

const inputClass =
  "w-full rounded-lg border-[1.5px] border-input bg-card p-3 text-[15px] outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

export function PlaySystemForm({ sessionId }: { sessionId: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [percent, setPercent] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    const title = String(form.get("title") ?? "");
    const file = form.get("file");
    setError(null);
    if (!(file instanceof File) || file.size === 0) return setError("Choisis un fichier.");
    // Contrôle de confort : le serveur revérifie avant de signer.
    if (!isAllowedContentType("systeme", file.type)) return setError("Choisis une image PNG ou JPG, ou un PDF.");
    if (!isAllowedSize("systeme", file.size)) return setError(`Ce fichier est trop lourd : ${maxBytes("systeme") / (1024 * 1024)} Mo au maximum.`);

    setBusy(true);
    setPercent(0);
    try {
      const request = await requestPlaySystemUploadAction({ sessionId, contentType: file.type, size: file.size });
      if (!request.ok) return setError(request.error);
      await uploadFile(request.target, file, setPercent);
      const created = await createPlaySystemAction({ sessionId, title, key: request.target.key, contentType: file.type });
      if (!created.ok) return setError(created.error);
      router.push(`/calendrier/${sessionId}`);
    } catch {
      setError("L'envoi n'a pas marché. Réessaie.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <label htmlFor="title" className="text-[13px] text-muted-foreground">
          Titre du schéma
        </label>
        <input id="title" name="title" type="text" maxLength={TITLE_MAX} required className={inputClass} />
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor="file" className="text-[13px] text-muted-foreground">
          Image PNG ou JPG, ou PDF (10 Mo au maximum)
        </label>
        <input id="file" name="file" type="file" accept="image/png,image/jpeg,application/pdf" required className={inputClass} />
      </div>
      {error && <FormAlert>{error}</FormAlert>}
      {percent !== null && busy && (
        <div role="progressbar" aria-label="Envoi en cours" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} className="h-2 w-full overflow-hidden rounded-full bg-muted">
          <div className="h-full bg-primary transition-[width]" style={{ width: `${percent}%` }} />
        </div>
      )}
      <Button type="submit" size="lg" disabled={busy}>
        Partager avec l&apos;équipe
      </Button>
    </form>
  );
}
