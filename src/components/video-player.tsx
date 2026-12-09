"use client";

import { Pause, Play, RotateCcw } from "lucide-react";
import { useRef, useState } from "react";

import { Button } from "@/components/ui/button";

// EF-42 : lecture, pause, retour de 5 s.
export function VideoPlayer({ src }: { src: string }) {
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const retried = useRef(false);
  const resumeAt = useRef(0);

  return (
    <div className="flex flex-col gap-3">
      <video
        ref={video}
        src={src}
        controls
        playsInline
        preload="metadata"
        className="aspect-video w-full rounded-[20px] bg-black"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        // L'adresse signée dure 5 minutes : si elle a expiré, on en redemande une et on reprend au même endroit.
        onError={() => {
          const element = video.current;
          if (!element || retried.current) return;
          retried.current = true;
          resumeAt.current = element.currentTime;
          element.load();
        }}
        onLoadedMetadata={() => {
          retried.current = false;
          if (video.current && resumeAt.current > 0) video.current.currentTime = resumeAt.current;
          resumeAt.current = 0;
        }}
      />
      <div className="grid grid-cols-2 gap-2.5">
        <Button
          type="button"
          size="lg"
          variant="outline"
          onClick={() => {
            if (video.current) video.current.currentTime = Math.max(0, video.current.currentTime - 5);
          }}
        >
          <RotateCcw aria-hidden />
          5 s
        </Button>
        <Button type="button" size="lg" onClick={() => (playing ? video.current?.pause() : void video.current?.play())}>
          {playing ? <Pause aria-hidden /> : <Play aria-hidden />}
          {playing ? "Pause" : "Lecture"}
        </Button>
      </div>
    </div>
  );
}
