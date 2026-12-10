"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Picto, type PictoName } from "@/components/picto";

export type NavItem = { href: string; label: string; icon: PictoName };

// Barre flottante et sombre : icônes seules, l'onglet actif dans un rond vert.
export function BottomNavLinks({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Navigation principale" className="pointer-events-none fixed inset-x-0 bottom-0 px-3.5 pb-[calc(12px+env(safe-area-inset-bottom))]">
      <ul className="pointer-events-auto mx-auto flex h-[66px] max-w-[420px] items-center justify-between rounded-full bg-linear-160 from-[#2a2638] to-[#1c1726] p-2 shadow-[0_16px_30px_rgba(23,23,23,.28)]">
        {items.map(({ href, label, icon }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-label={label}
                data-track={`menu-${icon}`}
                aria-current={active ? "page" : undefined}
                className={`flex size-[50px] items-center justify-center rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring ${
                  active ? "bg-secondary text-secondary-foreground" : "text-[#b9b6c4]"
                }`}
              >
                <Picto name={icon} className="size-6" />
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
