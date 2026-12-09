// Fiches conseils (EF-70 à EF-72) et règle de choix (RG-16). Pures : aucun accès base.
// Textes provisoires, à relire par les spécialistes avant le pilote. Des conseils d'entraînement, jamais un avis médical.
import { CRITERIA, type Criterion, type FeelingValues } from "@/lib/feeling";

export type CardTheme = "sommeil" | "stress" | "motivation" | "recuperation" | "nutrition" | "mental" | "cycle";

export type Card = {
  slug: string;
  title: string;
  theme: CardTheme;
  summary: string;
  body: string[];
  criteria: Criterion[];
  requiresCycle?: true;
  reviewer: "psychologue du sport" | "nutritionniste" | "spécialiste du sport féminin";
  reviewed: boolean;
};

export const THEME_LABELS: Record<CardTheme, string> = {
  sommeil: "Sommeil",
  stress: "Stress",
  motivation: "Motivation",
  recuperation: "Récupération",
  nutrition: "Nutrition",
  mental: "Mental",
  cycle: "Cycle",
};

export const KNOWLEDGE_CARDS: Card[] = [
  {
    slug: "sommeil",
    title: "Mieux dormir avant une séance",
    theme: "sommeil",
    summary: "Quelques repères simples pour des nuits plus reposantes.",
    body: [
      "Le sommeil fait partie de l'entraînement. C'est là que le corps récupère.",
      "Couche-toi à peu près à la même heure chaque soir.",
      "Éloigne ton téléphone une demi-heure avant de dormir.",
      "Garde ta chambre fraîche et sombre.",
      "Évite le café en fin d'après-midi.",
    ],
    criteria: ["sleep"],
    reviewer: "psychologue du sport",
    reviewed: false,
  },
  {
    slug: "stress",
    title: "Gérer le stress avant un match",
    theme: "stress",
    summary: "Un peu de tension, c'est normal. Voici comment la canaliser.",
    body: [
      "Avant un match, sentir de la tension est normal. Ton corps se prépare.",
      "Prépare ton sac la veille. Une chose en moins à penser.",
      "Pense à ce que tu contrôles : ton effort, ta place, tes gestes.",
      "Parle à un coéquipier. Il ressent souvent la même chose.",
      "Termine par trois grandes respirations avant le coup d'envoi.",
    ],
    criteria: ["stress"],
    reviewer: "psychologue du sport",
    reviewed: false,
  },
  {
    slug: "motivation",
    title: "Retrouver l'envie de s'entraîner",
    theme: "motivation",
    summary: "Des petits objectifs pour relancer la machine.",
    body: [
      "L'envie va et vient. Ça arrive à tout le monde, même aux meilleurs.",
      "Fixe-toi un objectif tout petit pour la prochaine séance.",
      "Note ce que tu as réussi, même un détail.",
      "Propose un exercice que tu aimes à ton coach.",
      "Viens tôt pour discuter avec l'équipe. Le groupe donne de l'énergie.",
    ],
    criteria: ["motivation"],
    reviewer: "psychologue du sport",
    reviewed: false,
  },
  {
    slug: "recuperation",
    title: "Mieux récupérer entre les séances",
    theme: "recuperation",
    summary: "Repos, sommeil et mouvements doux pour repartir en forme.",
    body: [
      "Quand tu es fatigué, ton corps te demande du repos. Écoute-le.",
      "Après la séance, marche tranquillement quelques minutes.",
      "Étire-toi doucement, sans forcer.",
      "Dors suffisamment : c'est ta meilleure récupération.",
      "Si la fatigue reste forte, parles-en à ton coach pour alléger la charge.",
    ],
    criteria: ["fatigue", "sleep"],
    reviewer: "psychologue du sport",
    reviewed: false,
  },
  {
    slug: "douleur",
    title: "Quand quelque chose te fait mal",
    theme: "recuperation",
    summary: "Écouter son corps et savoir quand demander un avis.",
    body: [
      "Une gêne ou une douleur, c'est un message de ton corps. Ne l'ignore pas.",
      "Réduis l'effort sur la zone qui gêne et laisse-la se reposer.",
      "Évite de jouer à fond tant que ça fait mal.",
      "Si elle dure, parles-en à ton médecin ou à un kiné.",
    ],
    criteria: ["pain"],
    reviewer: "psychologue du sport",
    reviewed: false,
  },
  {
    slug: "nutrition-avant-match",
    title: "Bien manger avant un match",
    theme: "nutrition",
    summary: "Ce qui donne de l'énergie sans alourdir.",
    body: [
      "Mange un vrai repas deux à trois heures avant le match.",
      "Choisis des féculents : pâtes, riz, pain, pommes de terre.",
      "Évite les plats très gras ou très épicés.",
      "Une banane ou une compote une heure avant peut aider.",
      "Teste tes habitudes à l'entraînement, jamais le jour J.",
    ],
    criteria: ["fatigue"],
    reviewer: "nutritionniste",
    reviewed: false,
  },
  {
    slug: "nutrition-apres-match",
    title: "Bien manger après un match",
    theme: "nutrition",
    summary: "Recharger le corps dans l'heure qui suit.",
    body: [
      "Après l'effort, ton corps a besoin de se recharger.",
      "Mange quelque chose dans l'heure : un fruit, un yaourt, un sandwich.",
      "Ajoute des protéines : œufs, poulet, produits laitiers, légumineuses.",
      "Au repas suivant, reprends un repas complet avec des légumes.",
    ],
    criteria: ["fatigue"],
    reviewer: "nutritionniste",
    reviewed: false,
  },
  {
    slug: "hydratation",
    title: "Penser à bien boire",
    theme: "nutrition",
    summary: "L'eau, avant, pendant et après l'effort.",
    body: [
      "Ton corps travaille mieux quand il est bien hydraté.",
      "Bois régulièrement dans la journée, pas seulement quand tu as soif.",
      "Garde une gourde avec toi aux séances.",
      "Bois par petites gorgées pendant les pauses.",
      "Après l'effort, bois à nouveau pour compenser.",
    ],
    criteria: ["fatigue"],
    reviewer: "nutritionniste",
    reviewed: false,
  },
  {
    slug: "echauffement-mental",
    title: "L'échauffement mental",
    theme: "mental",
    summary: "Un petit rituel pour entrer dans la séance.",
    body: [
      "Comme le corps, la tête s'échauffe. Deux minutes suffisent.",
      "Choisis un mot pour la séance : « calme », « agressif », « précis ».",
      "Imagine un geste réussi, du début à la fin.",
      "Garde le même rituel avant chaque match. Il te met en confiance.",
    ],
    criteria: ["stress", "motivation"],
    reviewer: "psychologue du sport",
    reviewed: false,
  },
  {
    slug: "respiration",
    title: "Respirer pour se poser",
    theme: "mental",
    summary: "Un exercice de respiration à faire n'importe où.",
    body: [
      "Respirer lentement aide à relâcher les épaules et la tête.",
      "Inspire par le nez pendant quatre secondes.",
      "Souffle doucement par la bouche pendant six secondes.",
      "Répète cinq fois, les yeux sur un point fixe.",
      "Fais-le avant un match, entre deux points ou le soir.",
    ],
    criteria: ["stress"],
    reviewer: "psychologue du sport",
    reviewed: false,
  },
  {
    slug: "cycle-energie",
    title: "Cycle et énergie",
    theme: "cycle",
    summary: "Ton énergie change au fil du mois. C'est normal.",
    body: [
      "Selon les jours du cycle, l'énergie et l'envie ne sont pas les mêmes.",
      "Note ce que tu ressens : tu verras peut-être un rythme revenir.",
      "Les jours de baisse, allège la séance plutôt que de te forcer.",
      "Les jours de grande forme, profites-en pour les efforts intenses.",
    ],
    criteria: ["fatigue", "motivation"],
    requiresCycle: true,
    reviewer: "spécialiste du sport féminin",
    reviewed: false,
  },
  {
    slug: "cycle-recuperation",
    title: "Cycle et récupération",
    theme: "cycle",
    summary: "Adapter son repos selon les jours du cycle.",
    body: [
      "Pendant les règles, la fatigue ou les crampes peuvent gêner. Chacune vit ça à sa façon.",
      "Bouger doucement aide souvent : marche, vélo tranquille, étirements.",
      "Bois, mange assez et dors suffisamment.",
      "Si la douleur dure ou t'empêche de jouer, parles-en à ton médecin ou à une sage-femme.",
    ],
    criteria: ["fatigue", "pain"],
    requiresCycle: true,
    reviewer: "spécialiste du sport féminin",
    reviewed: false,
  },
];

export function getCard(slug: string): Card | undefined {
  return KNOWLEDGE_CARDS.find((card) => card.slug === slug);
}

// RG-16 : règle visible. Critères bas (1 ou 2), du plus bas au moins bas ; une fiche principale par critère,
// puis on complète avec les autres fiches liées ; 3 fiches au maximum.
export function suggestCards(values: FeelingValues, cycleEnabled: boolean): Card[] {
  const low = CRITERIA.filter((c) => values[c] <= 2).sort((a, b) => values[a] - values[b] || CRITERIA.indexOf(a) - CRITERIA.indexOf(b));
  if (low.length === 0) return [];
  const pool = KNOWLEDGE_CARDS.filter((card) => cycleEnabled || !card.requiresCycle);
  const picked: Card[] = [];
  for (const criterion of low) {
    const main = pool.find((card) => card.criteria.includes(criterion) && !picked.includes(card));
    if (main) picked.push(main);
  }
  for (const card of pool) {
    if (picked.length >= 3) break;
    if (!picked.includes(card) && card.criteria.some((c) => low.includes(c))) picked.push(card);
  }
  return picked.slice(0, 3);
}
