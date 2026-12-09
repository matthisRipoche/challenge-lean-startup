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
        <header className="flex flex-col gap-3">
          <div className="flex h-11 items-center justify-between gap-3">
            <Image src="/brand/logo-couleur.svg" alt="LUCIDD" width={96} height={21} unoptimized className="h-auto w-24" />
            <div className="flex min-w-0 items-center gap-2">
              <Suspense>
                <TeamName />
              </Suspense>
              <Suspense fallback={<span className="size-11" />}>
                <ProfileBadge />
              </Suspense>
            </div>
          </div>
          {back && (
            <Link href={back.href} className="-ml-1 flex min-h-11 w-fit items-center gap-1 text-sm font-semibold text-link hover:text-link-hover">
              <ChevronLeft aria-hidden className="size-4" />
              {back.label}
            </Link>
          )}
        </header>
        {children}
      </div>
      <Suspense>
        <BottomNav />
      </Suspense>
    </main>
  );
}
