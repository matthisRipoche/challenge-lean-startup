// Modèles de types de stats par sport (RG-11). Copiés dans l'équipe à sa création.
// Fichier pur : importable côté client. Ajouter un sport = ajouter un modèle ici.
// EF-24 : uniquement des actions de jeu, jamais un état mental ou de santé.

export type StatMode = "COUNTER" | "SUCCESS"; // mêmes valeurs que l'enum Prisma
export type StatTemplateType = { name: string; code: string; mode: StatMode };
export type SportTemplate = { id: string; label: string; types: StatTemplateType[] };

export const OTHER_SPORT_ID = "autre";

export const SPORT_TEMPLATES: SportTemplate[] = [
  {
    id: "volley",
    label: "Volley",
    types: [
      { name: "Attaque", code: "ATT", mode: "SUCCESS" },
      { name: "Réception", code: "REC", mode: "SUCCESS" },
      { name: "Service", code: "SRV", mode: "SUCCESS" },
      { name: "Bloc", code: "BLO", mode: "COUNTER" },
      { name: "Faute", code: "FAU", mode: "COUNTER" },
    ],
  },
  {
    id: "football",
    label: "Football",
    types: [
      { name: "Tir cadré", code: "TIR", mode: "SUCCESS" },
      { name: "Passe", code: "PAS", mode: "SUCCESS" },
      { name: "Duel", code: "DUE", mode: "SUCCESS" },
      { name: "But", code: "BUT", mode: "COUNTER" },
      { name: "Passe décisive", code: "PDE", mode: "COUNTER" },
      { name: "Récupération", code: "REC", mode: "COUNTER" },
    ],
  },
  {
    id: "basket",
    label: "Basket",
    types: [
      { name: "Tir à 2 pts", code: "TR2", mode: "SUCCESS" },
      { name: "Tir à 3 pts", code: "TR3", mode: "SUCCESS" },
      { name: "Lancer franc", code: "LF", mode: "SUCCESS" },
      { name: "Rebond", code: "REB", mode: "COUNTER" },
      { name: "Passe décisive", code: "PDE", mode: "COUNTER" },
      { name: "Balle perdue", code: "BAL", mode: "COUNTER" },
    ],
  },
  {
    id: "handball",
    label: "Handball",
    types: [
      { name: "Tir", code: "TIR", mode: "SUCCESS" },
      { name: "Passe décisive", code: "PDE", mode: "COUNTER" },
      { name: "Arrêt", code: "ARR", mode: "COUNTER" },
      { name: "Perte de balle", code: "PDB", mode: "COUNTER" },
      { name: "Exclusion 2 min", code: "EXC", mode: "COUNTER" },
    ],
  },
  {
    id: "rugby",
    label: "Rugby",
    types: [
      { name: "Plaquage", code: "PLA", mode: "SUCCESS" },
      { name: "Touche", code: "TOU", mode: "SUCCESS" },
      { name: "Essai", code: "ESS", mode: "COUNTER" },
      { name: "Franchissement", code: "FRA", mode: "COUNTER" },
      { name: "Pénalité concédée", code: "PEN", mode: "COUNTER" },
    ],
  },
];

export function getSportTemplate(id: string): SportTemplate | undefined {
  return SPORT_TEMPLATES.find((sport) => sport.id === id);
}

export function sportLabel(id: string): string {
  if (id === OTHER_SPORT_ID) return "Autre sport";
  return getSportTemplate(id)?.label ?? id;
}

export function modeLabel(mode: StatMode): string {
  return mode === "SUCCESS" ? "réussite" : "compteur";
}

// EF-24 : rappel affiché à la création d'un type et d'une équipe.
export const STAT_TYPE_REMINDER = "Un type de stat décrit une action de jeu. Jamais un état mental ou de santé.";
