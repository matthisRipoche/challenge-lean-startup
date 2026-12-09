import Image from "next/image";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { Suspense } from "react";

import { BottomNav } from "@/components/bottom-nav";
import { ProfileBadge } from "@/components/profile-badge";
import { TeamName } from "@/components/team-name";

// Cadre des écrans connectés : fond clair, logo, largeur mobile, barre de navigation du bas selon le rôle.
// `back` ajoute un lien de retour.
export function AppShell({ back, children }: { back?: { href: string; label: string }; children: React.ReactNode }) {
  return (
    <main className="flex flex-1 flex-col bg-background text-foreground">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col gap-5 px-4 pt-5 pb-28">
        <header className="flex h-11 items-center justify-between gap-3">
          {back ? (
            <Link href={back.href} className="flex min-h-11 shrink-0 items-center gap-2.5 rounded-full text-[15px] font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring">
              <span aria-hidden className="flex size-10 items-center justify-center rounded-full bg-card shadow-[0_6px_16px_rgba(90,31,209,.08)]">
                <ChevronLeft className="size-5" />
              </span>
              {back.label}
            </Link>
          ) : (
            <Image src="/brand/logo-couleur.svg" alt="LUCIDD" width={96} height={21} unoptimized className="h-auto w-24" />
          )}
          <div className="flex min-w-0 items-center gap-2">
            <Suspense>
              <TeamName />
            </Suspense>
            {!back && (
              <Suspense fallback={<span className="size-11" />}>
                <ProfileBadge />
              </Suspense>
            )}
          </div>
        </header>
        {children}
      </div>
      <Suspense>
        <BottomNav />
      </Suspense>
    </main>
  );
}
