// Mesure d'audience (Umami Cloud) : ce qui sort de l'appli est nettoyé ici.
// Aucun identifiant, aucun paramètre d'URL, aucun nom de fiche, rien sur le filet de sécurité.

// Liste fermée : tout segment d'URL absent d'ici est un identifiant ou un nom de fiche, donc masqué.
// À compléter quand on ajoute une page (le test analytics.test.ts le rappelle).
const KNOWN_SEGMENTS = new Set(
  (
    "accord-parental accueil ajouter avis calendrier choisir-equipe compte conseils connexion consentement-ressenti " +
    "convocations equipe export fichier gestion groupe historique inscription match merci nouveau profil reglages " +
    "ressenti saisie sante stats supprimer systemes types video"
  ).split(" "),
);

// Pages jamais mesurées : consulter les ressources d'aide ne regarde personne.
const UNTRACKED = new Set(["ressources"]);

// Chemin à envoyer, ou null si la page ne doit pas être mesurée.
export function cleanPath(url: string): string | null {
  const segments = new URL(url, "http://local").pathname.split("/").filter(Boolean);
  if (segments.some((segment) => UNTRACKED.has(segment))) return null;
  return `/${segments.map((segment) => (KNOWN_SEGMENTS.has(segment) ? segment : "[id]")).join("/")}`;
}

export type Payload = { url?: string; referrer?: string; hostname?: string } & Record<string, unknown>;

// Filtre appliqué à tout envoi (pages vues et événements). false = rien n'est envoyé.
export function cleanPayload(payload: Payload): Payload | false {
  const url = cleanPath(payload.url ?? "/");
  if (url === null) return false;
  return { ...payload, url, referrer: cleanReferrer(payload.referrer, payload.hostname) };
}

// Un autre site : son origine seule. Une page de l'appli : le chemin nettoyé.
function cleanReferrer(referrer: string | undefined, hostname: string | undefined): string {
  if (!referrer) return "";
  const { origin, hostname: from } = new URL(referrer, "http://local");
  if (from !== "local" && from !== hostname) return origin;
  return cleanPath(referrer) ?? "";
}

// Recharger la page n'est pas une nouvelle vue : on écarte la première (un envoi sans nom d'événement).
// Les événements et les pages ouvertes ensuite passent normalement.
export function createSendFilter(reloaded: boolean) {
  let skipView = reloaded;
  return (payload: Payload): Payload | false => {
    if (skipView && !payload.name) {
      skipView = false;
      return false;
    }
    return cleanPayload(payload);
  };
}
