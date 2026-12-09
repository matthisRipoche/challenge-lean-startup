"use client";

import { Camera, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";

import { FormAlert } from "@/components/form-alert";
import { uploadFile } from "@/lib/upload-client";

import { removePhotoAction, requestPhotoUploadAction, savePhotoAction } from "./photo-actions";

const SIDE = 320;
const buttonClass =
  "flex min-h-11 cursor-pointer items-center gap-2 rounded-full border-[1.5px] border-input bg-card px-4 text-sm font-semibold has-focus-visible:ring-3 has-focus-visible:ring-ring has-disabled:opacity-50";

// Carré de 320 px centré, en JPEG. Redessiner l'image retire aussi ses données cachées (lieu, appareil).
async function squareJpeg(file: File): Promise<Blob> {
  const image = await createImageBitmap(file);
  const side = Math.min(image.width, image.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIDE;
  canvas.getContext("2d")!.drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, SIDE, SIDE);
  image.close();
  return new Promise((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("image"))), "image/jpeg", 0.85));
}

export function PhotoForm({ hasPhoto }: { hasPhoto: boolean }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function send(file: File) {
    startTransition(async () => {
      setError(null);
      try {
        const blob = await squareJpeg(file);
        const upload = await requestPhotoUploadAction(blob.size);
        if (!upload.ok) return setError(upload.error);
        await uploadFile(upload.target, blob);
        if (!(await savePhotoAction(upload.target.key)).ok) setError("La photo n'a pas été enregistrée. Réessaie.");
      } catch {
        setError("Cette photo ne passe pas. Essaie avec une autre image.");
      }
    });
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        <label className={buttonClass}>
          <Camera aria-hidden className="size-4" />
          {pending ? "Envoi…" : hasPhoto ? "Changer de photo" : "Ajouter une photo"}
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            disabled={pending}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) send(file);
              e.target.value = "";
            }}
          />
        </label>
        {hasPhoto && (
          <button type="button" disabled={pending} onClick={() => startTransition(removePhotoAction)} className={buttonClass}>
            <Trash2 aria-hidden className="size-4" />
            Retirer
          </button>
        )}
      </div>
      <p className="text-xs text-muted-foreground">Facultative. Visible par toi et par ton équipe.</p>
      {error && <FormAlert>{error}</FormAlert>}
    </div>
  );
}
