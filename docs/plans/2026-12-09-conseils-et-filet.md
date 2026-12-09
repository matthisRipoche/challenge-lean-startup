# Conseils et filet de sécurité : plan d'implémentation (tranche 9)

**Objectif** : un joueur qui note un ressenti bas se voit proposer 1 à 3 fiches conseils ; trois ressentis bas de suite (ou « Ça ne va pas ») affichent un message bienveillant et les ressources ; la page Ressources est atteignable depuis la barre du bas, pour tous les profils.

**Exigences** : EF-70, EF-71, EF-72, EF-80, EF-81, EF-82, RG-16, RG-17. Tranche 9 de [prototype-lucidd](2026-12-09-prototype-lucidd.md). **Branche** : `feat/conseils-et-filet`. Tranches 1 à 8 sur `main`.

**Architecture** : les fiches et leur règle de choix sont du code (`src/lib/knowledge-cards.ts`), comme les modèles de stats. Le filet est une fonction pure (`src/lib/safety-net.ts`) appelée **uniquement** depuis les pages joueur, sur les ressentis que `getMyFeelings` renvoie déjà (profil de la session, pas de requête de plus). Aucun changement de schéma Prisma, aucune migration.

**Stack** : Next.js 16 (`cacheComponents`), Zod non utilisé ici, Vitest, Tailwind, lucide-react.

## État du code (relevé avant d'écrire)

- `/ressources` existe déjà (statique, 3114, médecin traitant, Mon soutien psy, « Ton coach n'est jamais prévenu »). Elle n'est **pas** dans le `matcher` du proxy : ouverte à tous.
- Les liens « Ça ne va pas » vers `/ressources` existent déjà dans `src/app/ressenti/page.tsx` et `src/app/ressenti/[sessionId]/[moment]/page.tsx`, et un lien dans `src/app/reglages/page.tsx`. Ils ne créent rien en base : **le déclencheur « le joueur l'indique » (RG-17) est donc déjà fait**, il n'y a rien à ajouter.
- `getMyFeelings(userId)` (`src/lib/feeling-data.ts`) passe par `getPseudonymId(session)` et renvoie les ressentis du plus récent au plus ancien. `globalMood(values)` (`src/lib/feeling.ts`) arrondit la moyenne (RG-14).
- `src/components/bottom-nav.tsx` : joueur 5 entrées, coach 4. Pas de lien vers `/ressources` dans la barre.
- Le seed met déjà Inès en filet (ses 4 derniers ressentis ont une humeur arrondie de 2, jamais partagée). Théo et Lucas n'ont qu'un seul ressenti bas : ils ne déclenchent pas le filet. **Pas de changement de seed.**

## Questions à valider (défaut appliqué)

1. **Lien « Ressources » dans la barre du bas** : défaut = une entrée **« Aide »** (icône `LifeBuoy`) vers `/ressources`, ajoutée pour les deux rôles. Joueur : 6 entrées (≈ 61 px chacune sur 384 px) ; coach : 5. Libellé court choisi parce que « Ressources » (10 lettres) est trop large sur un écran de 360 px. Les entrées existantes ne bougent pas. À vérifier à 360 px de large ; **repli** si ça sature : sortir « Réglages » de la barre joueur vers l'accueil (carte « Ce que voit ton coach » déjà présente).
2. **Où sont les fiches (`/conseils`)** : pas dans la barre. Accès : carte « Conseils » sur `/ressenti`, suggestions sur l'écran de fin du ressenti, et carte « Fiches conseils » sur `/ressources` (donc aussi pour le coach). EF-70 vise « tous » : le coach y accède par `/ressources`.
3. **« À relire »** : défaut = deux champs sur chaque fiche, `reviewer` (qui doit la relire, d'après AGENTS.md) et `reviewed: boolean` (toutes `false`). Une pastille « Texte provisoire, à relire » s'affiche sur la fiche tant que `reviewed` est `false`. Pas de table, pas de réglage. Passer `reviewed` à `true` suffit à la retirer.
4. **Fiches « cycle menstruel »** : visibles dans `/conseils` pour tous (le prototype ne suppose rien sur le sexe, question 6 du plan principal) mais **jamais proposées** après un ressenti si le joueur n'a pas activé « Suivre mon cycle ». Ajout par rapport au plan principal : `suggestCards(values, cycleEnabled)`.
5. **Quels ressentis comptent pour RG-17** : défaut = les 3 derniers ressentis, « avant » et « après » confondus, du plus récent au plus ancien par `createdAt`. Le filet disparaît dès que le dernier ressenti remonte au-dessus de 2.

## Lectures Next.js obligatoires (`node_modules/next/dist/docs/app/`)

- `api-reference/functions/generate-static-params.md`, section « With Cache Components » : `/conseils/[slug]` doit renvoyer **au moins un** paramètre (12 slugs ici) ; `dynamicParams` n'existe pas avec Cache Components, donc un slug inconnu passe par `notFound()` (`api-reference/functions/not-found.md`).
- `getting-started/layouts-and-pages.md` : `params` est une `Promise`.
- `getting-started/proxy.md` : ajouter `/conseils/:path*` au `matcher` (contrôle optimiste seulement). `/ressources` reste **hors** matcher.
- `guides/authentication-with-cache-components.md` : toute page qui lit le profil est derrière `<Suspense>` (motif existant : `export default` avec `<Suspense>`, puis composant async avec `await connection()`).

## Contrôles RGPD et règles produit

- **Le coach n'est jamais prévenu** (EF-81) : aucune table, aucun champ, aucune route coach pour le filet. Les modules `src/lib/team-health.ts`, `src/lib/feeling-sharing.ts` et `src/app/sante/**` n'importent ni `safety-net` ni `SafetyNetCard`. Le filet se calcule sur **les ressentis du profil connecté**, qu'ils soient partagés ou non : c'est voulu (c'est une aide au joueur, pas une donnée envoyée au coach). Vu depuis `/sante`, Inès reste « Non partagé ».
- **Ressenti = donnée de santé** : aucune valeur, aucune humeur, aucun déclencheur du filet dans une URL, un log ou un `console.*`. `/conseils/[slug]` ne contient que le slug de la fiche, jamais une valeur de ressenti. Les suggestions de l'écran de fin sont calculées côté serveur à partir de la ligne lue en base (`getMyFeelings`), pas de paramètres d'URL.
- **Pas de nouvelle donnée collectée** : rien n'est enregistré quand on tape « Ça ne va pas » ou qu'on ouvre une fiche (pas de « fiche lue », pas d'historique des suggestions).
- **Aucun avis médical, aucun mot médical** : fiches et message du filet en tutoiement, ton de l'entraînement, phrases courtes. Fiche douleur : si elle dure, parles-en à un médecin ou à un kiné (EF-72). Pas de promesse de soin.
- **Cycle** : les fiches « cycle » ne sont proposées qu'aux joueurs qui ont activé le suivi (voir question 4).
- **« non partagé » ≠ 0** : non concerné (aucun écran coach touché).
- **Filet accessible à tous** : `/ressources` ne dépend d'aucun profil ni d'aucun ressenti (EF-82).

## Review Focus

- Humeur moyenne à 2,5 : `Math.round` donne 3, donc **pas** « bas ». Test dans 9.2.
- Joueur sans ressenti, ou sans consentement (`getMyFeelings` renvoie `[]`) : ni filet ni suggestion, aucune erreur. Tests 9.2 et 9.4.
- Joueur avec 2 ressentis seulement : pas de filet. Test 9.2.
- Slug de fiche inconnu ou `../` : 404, pas de crash. Test 9.3.
- Coach ou visiteur sans profil sur `/ressources` : la page s'affiche (le profil du coach ne la bloque pas). Vérification manuelle 9.5.
- Ressenti bas **partagé ou non** : le coach ne voit rien de plus qu'avant (aucune mention du filet dans `/sante`). Test 9.2 (test d'imports).

---

## Tâche 9.1 : fiches et règle de choix (EF-70, EF-71, EF-72, RG-16)

**Fichiers** : créer `src/lib/knowledge-cards.ts` ; test : `src/lib/knowledge-cards.test.ts`.

**Interfaces** (pures, pas de `server-only`) :

```ts
export type CardTheme = "sommeil" | "stress" | "motivation" | "recuperation" | "nutrition" | "mental" | "cycle";
export type Card = {
  slug: string;              // kebab-case, sans accent, unique
  title: string;             // ≤ 60 caractères
  theme: CardTheme;
  summary: string;           // une phrase, ≤ 120 caractères (liste et suggestions)
  body: string[];            // 3 à 6 paragraphes ou conseils courts, un string chacun
  criteria: Criterion[];     // critères liés (RG-16), de `src/lib/feeling.ts`
  requiresCycle?: true;      // fiche proposée seulement si le suivi du cycle est activé
  reviewer: "psychologue du sport" | "nutritionniste" | "spécialiste du sport féminin";
  reviewed: boolean;         // false partout aujourd'hui : « à relire »
};
export const THEME_LABELS: Record<CardTheme, string>;   // « Sommeil », « Stress », « Motivation », « Récupération », « Nutrition », « Mental », « Cycle »
export const KNOWLEDGE_CARDS: Card[];                    // 12 fiches, dans cet ordre
export function getCard(slug: string): Card | undefined;
export function suggestCards(values: FeelingValues, cycleEnabled: boolean): Card[];
```

**Les 12 fiches** (ordre = ordre du tableau, utilisé par la règle de choix) :

| slug | theme | criteria | reviewer | requiresCycle |
|---|---|---|---|---|
| `sommeil` | sommeil | sleep | psychologue du sport | |
| `stress` | stress | stress | psychologue du sport | |
| `motivation` | motivation | motivation | psychologue du sport | |
| `recuperation` | recuperation | fatigue, sleep | psychologue du sport | |
| `douleur` | recuperation | pain | psychologue du sport | |
| `nutrition-avant-match` | nutrition | fatigue | nutritionniste | |
| `nutrition-apres-match` | nutrition | fatigue | nutritionniste | |
| `hydratation` | nutrition | fatigue | nutritionniste | |
| `echauffement-mental` | mental | stress, motivation | psychologue du sport | |
| `respiration` | mental | stress | psychologue du sport | |
| `cycle-energie` | cycle | fatigue, motivation | spécialiste du sport féminin | oui |
| `cycle-recuperation` | cycle | fatigue, pain | spécialiste du sport féminin | oui |

**Règle de choix `suggestCards`** (RG-16, simple et visible) :
1. Critères bas = ceux de valeur 1 ou 2, triés par valeur croissante, à égalité dans l'ordre de `CRITERIA`. Aucun critère bas : `[]`.
2. Écarter les fiches `requiresCycle` si `cycleEnabled` est faux.
3. Pour chaque critère bas dans cet ordre, prendre la **première** fiche du tableau liée à ce critère et pas déjà prise (fiche principale).
4. S'il reste de la place (moins de 3), compléter avec les autres fiches liées aux critères bas, dans l'ordre du tableau, sans doublon.
5. Couper à **3**.

**Rédaction** : le dev écrit des textes provisoires (l'équipe les remplace), 120 mots maximum par fiche, tutoiement, phrases de 20 mots maximum, ton de l'entraînement (« Travailler son mental, ce n'est pas se soigner, c'est s'entraîner »). Obligatoire : `douleur` contient « Si elle dure, parles-en à ton médecin ou à un kiné. » (EF-72) ; aucune fiche ne promet un résultat de santé. Mots à éviter, vérifiés par test : dépression, trouble, anxiété/anxieux, diagnostic, thérapie, psychiatre, pathologie, maladie, médical/médicament, burn-out, symptôme, blessure grave, traitement.

**Points de test** (`src/lib/knowledge-cards.test.ts`) :
- `KNOWLEDGE_CARDS.length` entre 10 et 15 ; slugs uniques et conformes à `/^[a-z0-9-]+$/` ; chaque fiche a au moins un critère, `body.length` entre 3 et 6, `reviewed === false`.
- `getCard("sommeil")` défini ; `getCard("../x")` et `getCard("inconnu")` → `undefined`.
- Mots interdits : `title`, `summary`, `body` de chaque fiche et `THEME_LABELS` ne matchent pas `/d[ée]pressi|trouble|anxi[ée]|anxieu|diagnostic|th[ée]rapi|psychiatr|pathologi|maladie|m[ée]dic|burn-?out|sympt[ôo]m|blessure grave|traitement/i` (« médecin » ne matche pas, « médical » et « médicament » oui) ; pas de `vous|votre|vos|veuillez`.
- La fiche `douleur` contient « médecin » et « kiné ».
- `suggestCards` (ordre des critères : fatigue, pain, stress, motivation, sleep) :
  - `{fatigue:3,pain:3,stress:3,motivation:3,sleep:3}` → `[]`.
  - `{fatigue:2,pain:1,stress:2,motivation:4,sleep:1}`, cycle faux → `["douleur","sommeil","recuperation"]` (pain et sleep à 1 d'abord, puis fatigue ; stress coupé).
  - `{fatigue:5,pain:5,stress:2,motivation:5,sleep:5}` → `["stress","echauffement-mental","respiration"]`.
  - `{fatigue:5,pain:1,stress:5,motivation:5,sleep:5}` → `["douleur"]` si cycle faux ; `["douleur","cycle-recuperation"]` si cycle vrai.
  - `{fatigue:1,...tout le reste à 5}` → `["recuperation","nutrition-avant-match","nutrition-apres-match"]`, cycle faux : aucune fiche `cycle-*`, jamais plus de 3.
  - Un seul critère à 3 ou plus n'ajoute jamais de fiche (la valeur 3 n'est pas basse).

- [ ] Écrire `knowledge-cards.ts` ; lancer `npx vitest run src/lib/knowledge-cards.test.ts`.

---

## Tâche 9.2 : règle du filet et carte du filet (EF-80, EF-81, RG-17)

**Fichiers** : créer `src/lib/safety-net.ts` (pure, pas de `server-only`, pas d'import de `db`), `src/components/safety-net-card.tsx` ; test : `src/lib/safety-net.test.ts`.

**Interfaces** :

```ts
export const SAFETY_NET_MOODS = 3;     // nombre de ressentis de suite
export const SAFETY_NET_MAX_MOOD = 2;  // humeur arrondie (RG-14) à 2 ou moins
export const SAFETY_NET_COPY: { title: string; body: string };
export function needsSafetyNet(lastMoods: number[]): boolean;
// lastMoods : humeurs du plus récent au plus ancien. Vrai si au moins 3 valeurs
// ET les 3 premières sont ≤ 2 (RG-17).
export function lastMoods(feelings: readonly (FeelingValues & { createdAt: Date })[], count?: number): number[];
// Trie par createdAt décroissant (ne dépend pas de l'ordre reçu), garde `count` (défaut 3), renvoie globalMood de chacun.
export function showSafetyNet(feelings: readonly (FeelingValues & { createdAt: Date })[]): boolean;
// = needsSafetyNet(lastMoods(feelings))
```

`SAFETY_NET_COPY` (textes proposés, tutoiement, aucun mot médical) : titre « Ces derniers jours, c'est moins facile. », corps « Parler aide. Des personnes sont là pour t'écouter, quand tu veux. Ton coach n'est pas prévenu. ».

`SafetyNetCard` (composant serveur, sans prop de valeur) : `CardSection` avec `role="note"`, `SAFETY_NET_COPY`, un lien `tel:3114` « Appeler le 3114 » et un lien « Voir les ressources » vers `/ressources`. Cibles tactiles 44 px minimum (`min-h-11`). Il ne reçoit aucune donnée : l'appelant décide de l'afficher.

**Contrainte d'isolation** : `safety-net.ts` et `safety-net-card.tsx` ne sont importés que par `src/app/accueil/page.tsx` et `src/app/ressenti/[sessionId]/[moment]/merci/page.tsx` (tâche 9.4), pages **joueur** (`requireRole("PLAYER")`).

**Points de test** (`src/lib/safety-net.test.ts`) :
- `needsSafetyNet([2,2,1])` vrai ; `[1,1,1]` vrai ; `[2,2,2,5]` vrai (seuls les 3 premiers comptent) ; `[2,2,3]` faux ; `[3,2,2]` faux (le plus récent remonte) ; `[2,2]` faux ; `[]` faux.
- `lastMoods` : 4 ressentis donnés dans le désordre → les 3 plus récents par `createdAt`, du plus récent au plus ancien. Valeurs `[2,3,2,2,2]` (moyenne 2,2) → 2 ; `[3,3,2,2,2]` (2,4) → 2 ; `[3,3,3,2,2]` (2,6) → 3 ; `[2,2,3,3,2]` (2,4 → 2) ; moyenne exactement 2,5 impossible avec 5 critères entiers, donc pas de cas limite supplémentaire.
- `showSafetyNet([])` faux ; 2 ressentis bas faux ; 3 ressentis bas vrai ; 3 bas puis un ressenti à 4 plus récent faux.
- Textes : `SAFETY_NET_COPY` ne matche pas la regex des mots interdits de 9.1 ni le vouvoiement.
- Isolation : lire en texte `src/lib/team-health.ts`, `src/lib/feeling-sharing.ts`, `src/app/sante/page.tsx`, `src/app/sante/[playerId]/page.tsx` (`fs.readFileSync`) et vérifier qu'aucun ne contient `safety-net` ni `SafetyNetCard`.
- Jeu de démo : avec `buildDemoData(new Date("2026-12-09T10:00:00.000Z"))`, convertir les ressentis d'Inès (`pseudonymId` d'Inès) → `showSafetyNet` vrai ; pour chacun des 11 autres joueurs → faux (ce test protège le scénario du jeudi : seule Inès voit le filet). Si l'un des autres tombe à vrai à cause du hasard du seed, corriger le seed, pas le test.

- [ ] Écrire `safety-net.ts` et `safety-net-card.tsx` ; lancer `npx vitest run src/lib/safety-net.test.ts`.

---

## Tâche 9.3 : pages des fiches (EF-70, EF-72)

**Fichiers** : créer `src/app/conseils/layout.tsx` (même `viewport` que `src/app/ressources/layout.tsx`), `src/app/conseils/page.tsx`, `src/app/conseils/[slug]/page.tsx`, `src/components/card-link.tsx` (ligne de fiche réutilisée par la liste, la page Ressources et les suggestions) ; modifier `src/proxy.ts` (ajouter `"/conseils/:path*"` au `matcher`) ; test : `src/proxy.test.ts`.

**Interfaces** :
- `CardLink({ card }: { card: Card })` : `Link` vers `/conseils/${card.slug}` avec titre, `summary` et pastille de thème (`THEME_LABELS`). Cible tactile ≥ 44 px.
- `/conseils` : titre « Conseils », phrase d'intro (« Des idées pour t'entraîner, pas des avis médicaux »), fiches **groupées par thème** (ordre de `THEME_LABELS`), lien retour vers `/ressenti` pour un joueur et `/ressources` sinon. Page statique, pas de lecture du profil (le retour fixe `/accueil` convient : plus simple, retour `{ href: "/accueil", label: "Accueil" }`).
- `/conseils/[slug]` : `generateStaticParams()` renvoie les 12 slugs ; `getCard(slug)` sinon `notFound()` ; affiche titre, thème, paragraphes ; si `!card.reviewed` : pastille « Texte provisoire, à relire » (`aria-label` identique) ; sous la fiche douleur, rien de plus que son texte (pas d'ajout médical). Retour vers `/conseils`.
- `params` est une `Promise` à attendre.

**Points de test** :
- `src/proxy.test.ts` : le `matcher` contient `/conseils/:path*` et ne contient **pas** `/ressources` (l'aide reste ouverte à tous) ; en mode profil sans cookie, `proxy(req("/conseils/sommeil"))` redirige vers `/profil`.
- Les pages elles-mêmes se vérifient à la main (Next 16, pas de test de rendu dans le projet) : `/conseils` liste 12 fiches ; `/conseils/sommeil` s'ouvre ; `/conseils/inconnu` et `/conseils/..%2Fx` → 404 ; build : `npm run build` ne signale pas d'erreur `generateStaticParams`.

- [ ] Écrire les pages et le composant ; `npm run lint && npm run typecheck`.

---

## Tâche 9.4 : suggestions, filet et liens dans les écrans du joueur (EF-71, EF-80, EF-81, EF-82, RG-16, RG-17)

**Fichiers** : modifier `src/app/ressenti/[sessionId]/[moment]/merci/page.tsx`, `src/app/accueil/page.tsx`, `src/app/ressenti/page.tsx`, `src/app/ressources/page.tsx`.

**Détail** :
- **Écran de fin du ressenti (`merci`)** : après `requireRole("PLAYER")`, lire `getMyFeelings(user.id)` et `getCycleEnabled(user.id)` (`src/lib/feeling-data.ts`, déjà existants). Le ressenti concerné est `feelings.find(f => f.sessionId === sessionId && f.moment === moment)`. S'il n'existe pas : pas de suggestion. Sinon `suggestCards(f, cycleEnabled)` : si non vide, section « Pour t'aider » avec `CardLink` (1 à 3). Si `showSafetyNet(feelings)` : `SafetyNetCard` **au-dessus** des suggestions. Aucune valeur dans une URL ou un attribut de la page.
- **Accueil joueur** : `feelings` est déjà lu pour le joueur ; si `!isCoach && showSafetyNet(feelings)`, afficher `SafetyNetCard` juste sous le titre « Salut », avant le message du coach. Ne jamais l'afficher au coach (la condition est `!isCoach`, et `feelings` n'est lu que dans le bloc joueur : sortir la valeur du bloc `if (!isCoach)` pour l'utiliser ensuite, par exemple `const showNet = ...` calculé dans ce bloc).
- **`/ressenti`** : dans la carte des liens, ajouter « Conseils » (icône `Lightbulb`) vers `/conseils`, entre « Mon historique » et « Ça ne va pas ». Ne pas toucher à « Ça ne va pas » (il mène à `/ressources` sans rien enregistrer).
- **`/ressources`** : ajouter, **sous** les trois cartes d'aide, une carte « Fiches conseils » vers `/conseils` (visible pour le coach aussi). Garder le texte « Ton coach n'est jamais prévenu ». Pas de lecture du profil sur cette page (elle reste statique et ouverte à tous).

**Points de test** : cette tâche est de l'assemblage de pages. Les règles sont testées en 9.1 et 9.2. À la main, profil Inès : l'accueil et l'écran de fin d'un ressenti affichent le filet ; profil Emma : pas de filet ; le même ressenti d'Inès vu par le coach dans `/sante` : « Non partagé », aucune mention du filet. Profil joueur sans ressenti pour cette séance (URL `merci` ouverte à la main) : page sans suggestion ni erreur.

- [ ] Modifier les quatre pages ; `npm run lint && npm run typecheck`.

---

## Tâche 9.5 : entrée « Aide » dans la barre du bas (EF-82)

**Fichiers** : modifier `src/components/bottom-nav.tsx` (exporter `PLAYER_ITEMS` et `COACH_ITEMS`) et `src/components/bottom-nav-links.tsx` ; test : `src/components/bottom-nav.test.ts`.

**Détail** :
- `bottom-nav-links.tsx` : ajouter `help: LifeBuoy` à `ICONS` (lucide-react).
- `bottom-nav.tsx` : ajouter en **dernière** position de `PLAYER_ITEMS` et `COACH_ITEMS` l'entrée `{ href: "/ressources", label: "Aide", icon: "help" }`. Joueur : Accueil, Ressenti, Stats, Calendrier, Réglages, Aide. Coach : Accueil, Santé, Calendrier, Stats, Aide.
- `/ressources` n'étant pas protégée par le proxy, la barre n'y apparaît que si un profil existe (comportement actuel de `BottomNav` : `null` sans profil). Aucun autre changement.

**Points de test** (`src/components/bottom-nav.test.ts`, `vi.mock("server-only", () => ({}))` et `vi.mock("@/lib/session", ...)` comme `src/lib/feeling-actions.test.ts`) :
- `PLAYER_ITEMS` et `COACH_ITEMS` contiennent `{ href: "/ressources", label: "Aide", icon: "help" }`.
- Pour chaque liste : `href` uniques, 6 entrées maximum, chaque `label` ≤ 10 caractères.
- Le coach n'a pas d'entrée `/ressenti`.
- À la main, à 360 px de large : les six libellés du joueur tiennent sans retour à la ligne et chaque cible fait au moins 44 px ; `/ressources` accessible avec le profil coach et un profil joueur.

- [ ] Modifier les deux fichiers ; `npm run lint && npm run typecheck && npm test && npm run build`.

---

## Vérification finale de la tranche

- [ ] `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` passent.
- [ ] Parcours à la main (profil Emma) : ressenti « avant » avec sommeil à 1 → écran de fin avec fiche `sommeil` ; profil Inès : filet sur l'accueil et sur l'écran de fin ; profil coach : `/ressources` via « Aide », jamais de filet ni de fiche proposée.
- [ ] Mettre à jour `docs/uml/classes.md` : **rien à faire** (aucun modèle de données ajouté).

## Couverture des exigences

| Exigence | Tâche |
|---|---|
| EF-70 fiches par thème, 10 à 15 | 9.1, 9.3 |
| EF-71, RG-16 fiches selon le ressenti | 9.1, 9.4 |
| EF-72 fiches sans avis médical, douleur renvoie vers un médecin ou un kiné | 9.1, 9.3 |
| EF-80, RG-17 filet (3 humeurs ≤ 2 ou « Ça ne va pas ») | 9.2, 9.4 (le bouton existe déjà) |
| EF-81 message, ressources, coach jamais prévenu | 9.2, 9.4 |
| EF-82 ressources accessibles depuis le menu | 9.5 |
