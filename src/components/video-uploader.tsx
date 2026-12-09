"use client";

import { Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { attachVideoAction, requestVideoUploadAction } from "@/app/video/actions";
import { FormAlert } from "@/components/form-alert";
import { isAllowedContentType, isAllowedSize } from "@/lib/storage-rules";
import { uploadFile } from "@/lib/upload-client";

// EF-40, EF-41 : le droit à l'image d'abord, puis l'envoi direct vers le stockage avec sa progression.
export function VideoUploader({ sessionId }: { sessionId: string }) {
  const router = useRouter();
  const [confirmed, setConfirmed] = useState(false);
  const [percent, setPercent] = useState<number | null>(null); // null : pas d'envoi en cours
  const [error, setError] = useState<string | null>(null);

  async function send(file: File) {
    setError(null);
    // Contrôle de confort : le serveur revérifie avant de signer.
    if (!isAllowedContentType("video", file.type)) return setError("Choisis une vidéo MP4 ou MOV.");
    if (!isAllowedSize("video", file.size)) return setError("Cette vidéo est trop lourde : 500 Mo au maximum.");
    setPercent(0);
    try {
      const request = await requestVideoUploadAction({ sessionId, contentType: file.type, size: file.size, imageRightConfirmed: confirmed });
      if (!request.ok) return setError(request.error);
      await uploadFile(request.target, file, setPercent);
      const attached = await attachVideoAction({ sessionId, key: request.target.key, imageRightConfirmed: confirmed });
      if (!attached.ok) return setError(attached.error);
      router.refresh();
    } catch {
      setError("L'envoi n'a pas marché. Réessaie.");
    } finally {
      setPercent(null);
    }
  }

  const busy = percent !== null;

  return (
    <div className="flex flex-col gap-3">
      <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-[18px] bg-card p-4 text-[15px] leading-[21px]">
        <input type="checkbox" checked={confirmed} disabled={busy} onChange={(e) => setConfirmed(e.target.checked)} className="mt-0.5 size-5 shrink-0 accent-primary" />
        J&apos;ai informé les équipes et l&apos;arbitre que le match est filmé.
      </label>
      <label
        className={`flex min-h-12 items-center justify-center gap-2 rounded-lg text-[15px] font-semibold has-focus-visible:ring-3 has-focus-visible:ring-ring ${
          confirmed && !busy ? "cursor-pointer bg-primary text-primary-foreground" : "bg-disabled text-disabled-foreground"
        }`}
      >
        <Upload aria-hidden className="size-5" />
        {busy ? `Envoi… ${percent} %` : "Choisir la vidéo"}
        <input
          type="file"
          accept="video/mp4,video/quicktime"
          disabled={!confirmed || busy}
          className="sr-only"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) void send(file);
          }}
        />
      </label>
      {busy && (
        <div role="progressbar" aria-label="Envoi en cours" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} className="h-2 w-full overflow-hidden rounded-full bg-muted">
          <div className="h-full bg-primary transition-[width]" style={{ width: `${percent}%` }} />
        </div>
      )}
      <p className="text-center text-xs text-muted-foreground">MP4 ou MOV, 500 Mo au maximum.</p>
      {error && <FormAlert>{error}</FormAlert>}
    </div>
  );
}
