"use client";

import { Mic, Square, Trash2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { VOICE_MAX_SECONDS, voiceDuration } from "@/lib/voice";

export type VoiceDraft = { blob: Blob; seconds: number };

type Props = {
  saved: { id: string; seconds: number } | null; // note déjà enregistrée en base
  removed: boolean;
  draft: VoiceDraft | null;
  onDraft: (draft: VoiceDraft | null) => void;
  onRemove: () => void;
  onRecording: (recording: boolean) => void;
};

// EF-53 : enregistre une note d'une minute au plus. Le son reste sur le téléphone jusqu'à « Valider ».
export function VoiceRecorder({ saved, removed, draft, onDraft, onRemove, onRecording }: Props) {
  const [seconds, setSeconds] = useState<number | null>(null); // null : on n'enregistre pas
  const [error, setError] = useState("");
  const recorder = useRef<MediaRecorder | null>(null);
  const timer = useRef<ReturnType<typeof setInterval>>(undefined);

  const draftUrl = useMemo(() => (draft ? URL.createObjectURL(draft.blob) : ""), [draft]);
  useEffect(() => () => URL.revokeObjectURL(draftUrl), [draftUrl]);

  // En quittant l'écran, on coupe le micro et on jette l'enregistrement en cours.
  useEffect(
    () => () => {
      clearInterval(timer.current);
      const current = recorder.current;
      if (!current) return;
      current.onstop = null;
      current.stream.getTracks().forEach((track) => track.stop());
    },
    [],
  );

  async function start() {
    setError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported("audio/webm") ? "audio/webm" : "audio/mp4";
      const media = new MediaRecorder(stream, { mimeType, audioBitsPerSecond: 32_000 });
      const chunks: Blob[] = [];
      const startedAt = Date.now();
      media.ondataavailable = (event) => chunks.push(event.data);
      media.onstop = () => {
        clearInterval(timer.current);
        stream.getTracks().forEach((track) => track.stop());
        recorder.current = null;
        setSeconds(null);
        onRecording(false);
        const length = Math.min(VOICE_MAX_SECONDS, Math.max(1, Math.round((Date.now() - startedAt) / 1000)));
        onDraft({ blob: new Blob(chunks, { type: mimeType }), seconds: length });
      };
      recorder.current = media;
      media.start();
      setSeconds(0);
      onRecording(true);
      timer.current = setInterval(() => {
        const elapsed = Math.floor((Date.now() - startedAt) / 1000);
        setSeconds(Math.min(elapsed, VOICE_MAX_SECONDS));
        if (elapsed >= VOICE_MAX_SECONDS && media.state === "recording") media.stop();
      }, 250);
    } catch {
      setError("Autorise le micro pour enregistrer une note.");
    }
  }

  const kept = saved && !removed ? saved : null;
  const src = draft ? draftUrl : kept ? `/ressenti/vocal/${kept.id}` : "";

  return (
    <div className="flex flex-col gap-2 rounded-2xl bg-card p-3">
      {seconds !== null ? (
        <Button type="button" size="lg" variant="destructive" onClick={() => recorder.current?.stop()}>
          <Square aria-hidden />
          Arrêter · {voiceDuration(seconds)}
        </Button>
      ) : src ? (
        <div className="flex items-center gap-2">
          <audio controls preload="metadata" src={src} aria-label="Ta note vocale" className="h-11 min-w-0 grow" />
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="size-11 shrink-0"
            aria-label="Supprimer la note vocale"
            onClick={() => (draft ? onDraft(null) : onRemove())}
          >
            <Trash2 aria-hidden />
          </Button>
        </div>
      ) : (
        <Button type="button" size="lg" variant="outline" onClick={start}>
          <Mic aria-hidden />
          Enregistrer · 1 min max
        </Button>
      )}
      {removed && !draft && saved && <p className="text-[13px] text-muted-foreground">La note sera supprimée quand tu valides.</p>}
      {error && (
        <p role="alert" className="text-[13px] text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
