"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, ChartNoAxesColumn, HeartPulse, House, LifeBuoy, Presentation, Settings, Smile } from "lucide-react";

const ICONS = { home: House, feeling: Smile, calendar: CalendarDays, settings: Settings, health: HeartPulse, stats: ChartNoAxesColumn, help: LifeBuoy, systems: Presentation };

export type NavItem = { href: string; label: string; icon: keyof typeof ICONS };

export function BottomNavLinks({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Navigation principale" className="fixed inset-x-0 bottom-0 border-t border-border bg-card pb-[env(safe-area-inset-bottom)]">
      <ul className="mx-auto flex h-[72px] max-w-md px-2 pb-2">
        {items.map(({ href, label, icon }) => {
          const Icon = ICONS[icon];
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <li key={href} className="flex-1">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex h-full min-h-11 flex-col items-center justify-center gap-0.5 text-[11px] leading-[14px] ${
                  active ? "font-semibold text-primary" : "font-medium text-muted-foreground"
                }`}
              >
                <Icon aria-hidden className="size-6" />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
