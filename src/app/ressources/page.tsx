import Link from "next/link";
import { ChevronRight, Lightbulb } from "lucide-react";

import { AppShell } from "@/components/app-shell";
import { CardSection } from "@/components/ui/card-section";

// Page d'aide, statique et ouverte à tous. Ton coach n'est jamais prévenu (EF-81).
export default function RessourcesPage() {
  return (
    <AppShell back={{ href: "/accueil", label: "Accueil" }}>
      <div className="flex flex-col gap-1.5">
        <h1>Si ça ne va pas</h1>
        <p className="text-sm leading-[21px] text-muted-foreground">
          Parler aide. Ces personnes sont là pour t&apos;écouter. Ton coach n&apos;est jamais prévenu.
        </p>
      </div>
      <CardSection>
        <h2 className="text-base font-semibold">3114</h2>
        <p className="text-sm leading-[21px]">Le numéro national de prévention du suicide. Gratuit, joignable 24 h sur 24 et 7 jours sur 7.</p>
        <a href="tel:3114" className="flex min-h-11 items-center justify-center rounded-[14px] bg-primary px-4 font-semibold text-primary-foreground">
          Appeler le 3114
        </a>
      </CardSection>
      <CardSection>
        <h2 className="text-base font-semibold">Ton médecin traitant</h2>
        <p className="text-sm leading-[21px]">Prends rendez-vous, même pour en parler simplement. Il peut t&apos;orienter.</p>
      </CardSection>
      <CardSection>
        <h2 className="text-base font-semibold">Mon soutien psy</h2>
        <p className="text-sm leading-[21px]">Un dispositif de l&apos;État pour consulter un psychologue.</p>
        <a
          href="https://monsoutienpsy.ameli.fr"
          target="_blank"
          rel="noopener noreferrer"
          className="flex min-h-11 items-center justify-center rounded-[14px] border-[1.5px] border-border bg-background px-4 font-semibold"
        >
          Voir le site
        </a>
      </CardSection>
      <CardSection>
        <Link href="/conseils" className="flex min-h-11 items-center gap-3 font-semibold">
          <Lightbulb aria-hidden className="size-5 text-primary" />
          Fiches conseils
          <ChevronRight aria-hidden className="ml-auto size-5 text-muted-foreground" />
        </Link>
      </CardSection>
    </AppShell>
  );
}
