import { Activity, BatteryMedium, Flame, Moon, Zap, type LucideIcon } from "lucide-react";

import type { Criterion } from "@/lib/feeling";

export const CRITERION_ICONS: Record<Criterion, LucideIcon> = {
  fatigue: BatteryMedium,
  pain: Zap,
  stress: Activity,
  motivation: Flame,
  sleep: Moon,
};
