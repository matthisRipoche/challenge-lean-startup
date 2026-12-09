import Link from "next/link";

import { CardSection } from "@/components/ui/card-section";
import { SAFETY_NET_COPY } from "@/lib/safety-net";

// Filet de sécurité (EF-80, EF-81). Ne reçoit aucune donnée : l'appelant (page joueur) décide de l'afficher.
export function SafetyNetCard() {
  return (
    <CardSection role="note">
      <h2 className="text-base font-semibold">{SAFETY_NET_COPY.title}</h2>
      <p className="text-sm leading-[21px]">{SAFETY_NET_COPY.body}</p>
      <a href="tel:3114" className="flex min-h-11 items-center justify-center rounded-[14px] bg-primary px-4 font-semibold text-primary-foreground">
        Appeler le 3114
      </a>
      <Link href="/ressources" className="flex min-h-11 items-center justify-center rounded-[14px] border-[1.5px] border-border bg-background px-4 font-semibold">
        Voir les ressources
      </Link>
    </CardSection>
  );
}
