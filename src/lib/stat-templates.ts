// Modèles de types de stats par sport (RG-11). Copiés dans l'équipe à sa création.
// Fichier pur : importable côté client. Ajouter un sport = ajouter un modèle ici.
// EF-24 : uniquement des actions de jeu, jamais un état mental ou de santé.

export type StatTemplateType = { name: string; code: string };
export type SportTemplate = { id: string; label: string; types: StatTemplateType[] };

export const OTHER_SPORT_ID = "autre";

export const SPORT_TEMPLATES: SportTemplate[] = [
  {
    id: "volley",
    label: "Volley",
    types: [
      { name: "Attaque", code: "ATT" },
      { name: "Réception", code: "REC" },
      { name: "Service", code: "SRV" },
      { name: "Bloc", code: "BLO" },
      { name: "Faute", code: "FAU" },
    ],
  },
  {
    id: "football",
    label: "Football",
    types: [
      { name: "Tir cadré", code: "TIR" },
      { name: "Passe", code: "PAS" },
      { name: "Duel", code: "DUE" },
      { name: "But", code: "BUT" },
      { name: "Passe décisive", code: "PDE" },
      { name: "Récupération", code: "REC" },
    ],
  },
  {
    id: "basket",
    label: "Basket",
    types: [
      { name: "Tir à 2 pts", code: "TR2" },
      { name: "Tir à 3 pts", code: "TR3" },
      { name: "Lancer franc", code: "LF" },
      { name: "Rebond", code: "REB" },
      { name: "Passe décisive", code: "PDE" },
      { name: "Balle perdue", code: "BAL" },
    ],
  },
  {
    id: "handball",
    label: "Handball",
    types: [
      { name: "Tir", code: "TIR" },
      { name: "Passe décisive", code: "PDE" },
      { name: "Arrêt", code: "ARR" },
      { name: "Perte de balle", code: "PDB" },
      { name: "Exclusion 2 min", code: "EXC" },
    ],
  },
  {
    id: "rugby",
    label: "Rugby",
    types: [
      { name: "Plaquage", code: "PLA" },
      { name: "Touche", code: "TOU" },
      { name: "Essai", code: "ESS" },
      { name: "Franchissement", code: "FRA" },
      { name: "Pénalité concédée", code: "PEN" },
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

// EF-24 : rappel affiché à la création d'un type et d'une équipe.
export const STAT_TYPE_REMINDER = "Un type de stat décrit une action de jeu. Jamais un état mental ou de santé.";
