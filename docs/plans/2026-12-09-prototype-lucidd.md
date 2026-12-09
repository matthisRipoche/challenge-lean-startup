# Prototype Lucidd : plan d'implémentation

**Objectif** : un prototype cliquable sur une équipe fictive (1 coach, 12 joueurs, volley), prêt **jeudi 10/12 à midi** pour 5 testeurs (3 joueurs, 2 coachs) l'après-midi. Il couvre la liste « À faire absolument » de [AGENTS.md](../../AGENTS.md) et les EF-xx P1 du [cahier des charges](../cahier-des-charges-fonctionnel.md) (v0.3). Sources : [roadmap](../roadmap.md), AGENTS.md (lue telle quelle sur le disque, avec ses modifications non commitées), cahier des charges.

**Architecture** : on garde Next.js 16 / Prisma 7 / les composants existants. Un **seed** remplit la base, un **sélecteur de profil** remplace la connexion. Toutes les règles de partage sont des **fonctions pures** (testables) appelées par la couche données côté serveur. Une seule migration de schéma, en tranche 1, pour que le seed remplisse tout dès le début.

**Stack** : Next.js 16.5 (`cacheComponents: true`), Prisma 7 (adapter pg), Zod, Vitest, Tailwind (design LUCIDD : `src/app/globals.css`, `src/components/app-shell.tsx`, `src/components/ui/*`).

**Maquette** : la maquette Lucidd est dans l'artifact « Lucidd – maquette du prototype » (Figma non lu par le planner). Le dev la lit avant chaque tranche d'écrans : en cas d'écart avec ce plan sur un écran ou un pictogramme, la maquette l'emporte ; sur une règle de partage ou de données, ce plan et AGENTS.md l'emportent.

## Questions à valider (réponse par défaut appliquée tant que rien n'est dit)

1. **Où stocker fichiers, notes vocales, vidéos cette semaine ?** Défaut : **OVH Object Storage (S3)** pour les trois, via un seul module `src/lib/storage.ts` (URL signées de courte durée, envoi direct du navigateur, conforme à AGENTS.md et ENF-05). Condition : bucket, clés d'accès et CORS prêts mercredi soir. **Repli si le bucket n'est pas prêt mercredi 20 h** : même interface, mais fichiers sur un volume Docker de l'appli, envoyés et lus par deux Route Handlers (`/api/fichiers/...`), avec contrôle des droits. Les fichiers de démo (systèmes de jeu, notes vocales du seed, clip vidéo de 1 Mo maximum) sont des fichiers statiques dans `public/demo/`, référencés par une clé `demo/...` (voir tranche 10).
2. **Quels 5 émojis, quels libellés ?** Défaut : une échelle de 5 visages identique pour les 5 critères (très bas à très bien, 5 = « ça va bien », RG-10), avec un pictogramme de critère (icône Lucide) au-dessus. Les 5 visages : 😣 😕 😐 🙂 😄. Libellés lecteur d'écran par critère et par valeur (ex. fatigue 1 « épuisé », 3 « un peu fatigué », 5 « en forme »). Le dev suit la maquette si elle diffère.
3. **Cookie du profil : signé ou non ?** Défaut : **non signé**, la valeur est l'id du `User`. Voir tranche 1 (un cookie signé n'apporterait rien : n'importe quel visiteur peut de toute façon choisir n'importe quel profil).
4. **Consentement au ressenti** : pas d'écran de consentement cette semaine (AGENTS.md : pour le pilote). Défaut : le seed crée un `MentalConsent` par joueur, uniquement pour fournir le `pseudonymId` qui lie le schéma `mental`. Aucun écran, aucun retrait. À signaler aux testeurs : données fictives.
5. **« Ressenti d'après-match du coach » (EF-57)** : défaut = le coach note le **match** sur 5 émojis + commentaire facultatif, visible de lui seul, stocké dans `public` (c'est un avis sur le match, pas une donnée de santé du coach). À confirmer si l'équipe voulait dire autre chose.
6. **Cycle menstruel** : défaut = le réglage « Suivre mon cycle » est visible de **tous les joueurs** (le prototype ne suppose rien sur le sexe : `User.sex` n'est pas utilisé). Le seed l'active pour 3 joueuses. Phases proposées : « règles », « après les règles », « ovulation », « avant les règles » (libellés à faire valider par la spécialiste du sport féminin avant le pilote).
7. **Tendance anonyme de l'équipe (EF-62, marquée P2 dans le cahier)** : AGENTS.md la liste dans les règles produit. Défaut : incluse comme dernière tâche de la tranche 3, **à couper en premier** si le temps manque.
8. **Seuil « ressenti bas » (RG-13)** : défaut = humeur globale **arrondie** ≤ 2 sur le dernier ressenti (cohérent avec l'émoji que le coach voit). Seuils à faire valider par un psychologue du sport avant le pilote.
9. **Seed rejoué à chaque déploiement** : défaut oui (la démo est une fixture, `main` déploie à chaque push). Règle d'équipe : **plus aucun push sur `main` après jeudi 12 h**, sinon les saisies des testeurs sont écrasées. Prévoir un joker `SEED_ON_DEPLOY=0` ? Défaut : non, la règle suffit.
10. **Vidéo supprimée après analyse** (AGENTS.md ancien comportement) : hors prototype. La vidéo reste jointe au match, durée de conservation à fixer pour le pilote.

## Contrôles RGPD et règles produit (valables pour toutes les tranches)

- **Données fictives uniquement** : tous les comptes du prototype ont un e-mail `...@demo.lucidd.test`. Le sélecteur refuse tout autre compte (ENF-07).
- **Rien n'est partagé par défaut** (RG-11). Pas de ligne `SharingChoice` ou lignes à `false` = rien. Le filtrage est fait **côté serveur** dans `src/lib/feeling-sharing.ts`, jamais dans un composant. Un composant client ne reçoit jamais une valeur non partagée.
- **« non partagé » ≠ 0** (RG-12) : le type de retour du filtre est une union (`{ state: "non-partage" }` ou valeurs), jamais un nombre par défaut. « Pas de réponse » si partagé mais jamais saisi.
- **Schéma `mental`** pour tout le ressenti, lié par `pseudonymId`, sans FK vers `public`. Jamais de ressenti, de note vocale ni de pseudonyme dans les logs ni les URL (ENF-06) : les ids dans les URL sont ceux des séances et des joueurs (`User.id`), jamais une valeur de ressenti. Aucun `console.log` des corps de formulaire.
- **Le coach n'est jamais prévenu** d'un ressenti bas ou du filet de sécurité (EF-81). Le filet s'affiche uniquement au joueur.
- **Moyenne d'équipe anonyme** : à partir de 5 joueurs ayant répondu (RG-15), jamais de liste de contributeurs.
- **Confidentialité des convocations** (RG-23) : la justification n'est lue que par le joueur concerné et le coach, filtrée dans la requête (`where playerId = moi`).
- **Les types de stats décrivent des actions de jeu**, jamais un état mental ou de santé (EF-24, existant).
- **Aucun mot médical**, tutoiement, ton de l'entraînement, phrases courtes. Fiche douleur : « si elle dure, parles-en à ton médecin ou à un kiné ». Test automatique de la liste de mots interdits sur les textes statiques (fiches, libellés).
- **Next.js** : toute page qui lit le cookie du profil est dans `<Suspense>` (motif existant), sinon elle bloque le rendu avec `cacheComponents`. Pas de `use cache` sur une donnée propre à un joueur. Mutations = Server Actions qui relisent le profil côté serveur (jamais d'id joueur pris du client sans contrôle) puis `revalidatePath`.

## Lectures Next.js obligatoires (dans `node_modules/next/dist/docs/app/`)

- Cookies et profil : `api-reference/functions/cookies.md` (lecture dans un composant, **écriture seulement dans une Server Action ou un Route Handler**, jamais pendant le rendu ; `cookies()` est asynchrone ; dans `<Suspense>` avec Cache Components), `guides/authentication-with-cache-components.md` (lecture de la session derrière `<Suspense>`).
- Proxy : `getting-started/proxy.md` (le proxy ne fait qu'un contrôle optimiste, pas d'autorisation ; ajouter les routes au `matcher`), `guides/authentication.md` (section « Optimistic checks with Proxy »).
- Server Actions et formulaires : `getting-started/mutating-data.md`, `guides/forms.md`, `api-reference/config/next-config-js/serverActions.md` (limite de corps 1 Mo par défaut : raison de plus pour envoyer les fichiers par URL signée), `api-reference/functions/revalidatePath.md`.
- Données : `guides/data-security.md` (autorisation dans la couche données, ne passer aux composants client que le strict nécessaire).
- Pages dynamiques `[id]` : `getting-started/layouts-and-pages.md` (`params` asynchrone).
- Tranche 10 (repli stockage) : `getting-started/route-handlers.md`.

## Ce qui du code existant est réutilisé, mis de côté, modifié

| Élément | Décision |
|---|---|
| **Better Auth** (`src/lib/auth.ts`, `src/app/api/auth`, `(auth)/connexion`, `(auth)/inscription`, `accord-parental`, tables `Session`/`Account`/`Verification`, `ParentalConsent`) | **Gardé, non supprimé, non utilisé** par le prototype. Réactivable avec `AUTH_MODE=better-auth` (tranche 1). Les pages restent accessibles mais plus liées. |
| `src/lib/session.ts` | Modifié : branche « profil » par défaut, branche Better Auth conservée. Signatures `requireAccess` / `requireRole` / `getSessionUser` **inchangées** (les tests existants les mockent). |
| `src/proxy.ts` | Modifié : contrôle du cookie du profil en mode profil, du cookie Better Auth sinon. |
| **Équipe** : `Team`, `TeamMember`, `getMyTeam`, `getRoster`, codes d'invitation, `/equipe`, `/equipe/gestion`, rejoindre/créer | `Team`, `TeamMember`, `getMyTeam`, `getRoster` **réutilisés** (l'équipe fictive est une équipe ordinaire). Création d'équipe, code d'invitation, rejoindre, gestion : **mis de côté** (code gardé, pages non liées depuis le prototype, `requireCoachTeam` gardé car il passe par `requireRole`). |
| **Types de stats** : `StatType`, `stat-templates.ts` (modèle volley), `stat-types.ts` | `StatType` et le modèle volley **réutilisés** (le seed copie le modèle volley comme le fait `createTeamWithTypes`). Écrans de personnalisation (`/equipe/gestion/types/...`) **mis de côté** : « personnalisation » = pilote. Les types archivés sont ignorés par la saisie et les stats. |
| `StatAction`, `TeamSession`, `Video` | Réutilisés. `Video` reçoit `fileKey`. `TeamSession.entryDoneAt` sert de « saisie terminée ». |
| `MentalConsent` | Réutilisé **uniquement** pour fournir `pseudonymId` (question 4). |
| `SharingChoice` | **Modifié** : colonnes `feelings`, `reviews`, `comments` remplacées par `globalMood`, `detail`, `comments`, `cycle`. |
| `CheckIn`, `MatchReview` (schéma `mental`) | **Supprimés** (ne correspondent plus : ressenti avant/après, 5 critères). Remplacés par `Feeling` et `FeelingSettings`. Aucun code ne les utilise. |
| Design LUCIDD, `AppShell`, `ui/*`, PWA, `/api/health` | Réutilisés. `AppShell` gagne la pastille « Changer de profil ». |
| `docs/uml/classes.md` et `classes.puml` | Mis à jour en tranche 1 (nouveaux modèles). |

## Fichiers de départ (carte)

- `prisma/schema.prisma` + une migration `prisma/migrations/<date>_prototype_lucidd/`
- `prisma/seed.ts` : exécuteur (client Prisma + adapter pg, écrit les lignes). `src/lib/demo-data.ts` : fonction pure qui construit les données (testable).
- `src/lib/profile.ts` (cookie, utilisateur du profil), `src/lib/session.ts`, `src/proxy.ts`, `src/app/profil/*`
- Règles pures, une par fichier, dans `src/lib/` : `feeling.ts`, `feeling-sharing.ts`, `team-mood.ts`, `attendance.ts`, `callups.ts`, `stats-compute.ts`, `knowledge-cards.ts`, `safety-net.ts`, `storage.ts`
- Écrans sous `src/app/` : `profil`, `accueil`, `ressenti`, `reglages`, `sante`, `calendrier`, `convocations`, `stats`, `saisie`, `equipe-groupe` (message), `ressources`, `conseils`, `systemes`, `video`

Navigation : une barre en bas (joueur : Accueil, Ressenti, Stats, Calendrier, Conseils ; coach : Accueil, Santé, Calendrier, Stats, Systèmes), ajoutée dans la tranche 4 ; avant, les liens passent par l'accueil.

---

# Tranches (dans l'ordre, chacune mergeable sur `main`)

Règles communes : une branche par tranche depuis `main` à jour, `type : description (EF-xx)`, rebase puis `--ff-only`. Chaque merge doit passer lint, types, tests et build (le push sur `main` déploie sur le VPS). Chaque tranche **met à jour le seed** pour ses propres écrans quand elle ajoute des données.

## Tranche 1 : schéma, seed et sélecteur de profil

**Branche : `feat/seed-et-profil`** (depuis `main`). Exigences : EF-01, EF-02, EF-03 (base), RG-20, RG-11.

**Livrable testable seul** : `npm run db:migrate && npm run db:seed`, puis `/profil` liste le coach et les 12 joueurs ; en choisir un ouvre `/accueil` « Salut <prénom> » ; la pastille « Changer de profil » ramène au sélecteur ; le tout sans Better Auth.

### Tâche 1.1 : migration du schéma (tous les modèles du prototype)

**Fichiers** : modifier `prisma/schema.prisma`, créer la migration (`npx prisma migrate dev --name prototype_lucidd`), mettre à jour `docs/uml/classes.md` et `classes.puml`.

Changements (tout ce qui suit est décidé ici ; les tranches suivantes ne touchent plus au schéma sauf indication) :

- `SharingChoice` : retirer `feelings`, `reviews` ; ajouter `globalMood Boolean @default(false)`, `detail Boolean @default(false)`, `cycle Boolean @default(false)` ; garder `comments`, `modifiedAt`.
- `TeamSession` : ajouter `callupsPublishedAt DateTime?`, relations `attendances Attendance[]`, `callups Callup[]`, `coachReview CoachMatchReview?`. `date` contient la date **et l'heure**.
- Nouveaux enums (`public`) : `AttendanceStatus { PRESENT ABSENT }`.
- `Attendance { id, sessionId, playerId, status AttendanceStatus, answeredAt DateTime @default(now()) }`, `@@unique([sessionId, playerId])`. Pas de ligne = pas de réponse (RG-21).
- `Callup { id, sessionId, playerId, selected Boolean, justification String? }`, `@@unique([sessionId, playerId])`. RG-22 : non retenu ⇒ justification non vide (règle dans le code, pas dans le schéma).
- `TeamMessage { id, teamId, authorId, body String, createdAt }` (EF-63).
- `PlaySystem { id, teamId, title, fileKey, contentType, createdAt }` (EF-64).
- `CoachMatchReview { id, sessionId @unique, rating Int, comment String?, createdAt }` (EF-57).
- `StatAction` : ajouter `createdAt DateTime @default(now())` (sert à « annuler le dernier tap », tranche 7).
- `Video` : ajouter `fileKey String` (la clé dans le stockage).
- Schéma `mental` : **supprimer** `CheckIn` et `MatchReview`. Ajouter `enum CyclePhase { MENSTRUATION AFTER_MENSTRUATION OVULATION BEFORE_MENSTRUATION }`, `enum FeelingMoment { BEFORE AFTER }`, `Feeling { id, pseudonymId, sessionId (sans FK), moment FeelingMoment, fatigue Int, pain Int, stress Int, motivation Int, sleep Int, comment String? (280 max, validé par Zod), voiceKey String?, voiceSeconds Int?, cyclePhase CyclePhase?, createdAt DateTime @default(now()) }`, `@@unique([pseudonymId, sessionId, moment])`, `@@index([pseudonymId, createdAt])`. Toutes les valeurs 1 à 5, **5 = ça va bien** (RG-10, pour fatigue, douleur, stress aussi). `FeelingSettings { pseudonymId @id, cycleEnabled Boolean @default(false) }`.
- Toutes les entités du schéma `mental` ont `@@schema("mental")`, les autres `@@schema("public")`.

**Points de test** : aucun test unitaire. Vérification : `npx prisma migrate dev` sur base vide réussit, `npx prisma validate` OK, la CI (migrations + build) passe.

### Tâche 1.2 : données fictives pures

**Fichiers** : créer `src/lib/demo-data.ts`, `src/lib/demo-data.test.ts` (écrit par le testeur).

**Interfaces** :
- `buildDemoData(now: Date): DemoData` : fonction **pure et déterministe** (PRNG à graine fixe, par exemple mulberry32 ; pas de `Math.random`, pas de `new Date()` dedans). `DemoData` = listes prêtes à insérer : `users`, `team`, `sessions`, `attendances`, `callups`, `feelings`, `sharing`, `feelingSettings`, `statActions`, `message`, `coachReviews`. Les ids sont des chaînes stables (`demo-user-emma`, `demo-session-2026-w1-match`) pour que les relations se résolvent sans base.
- `DEMO_EMAIL_DOMAIN = "demo.lucidd.test"` et `isDemoEmail(email: string): boolean`, exportés aussi pour `profile.ts`.

**Contenu imposé** (RG-20, AGENTS.md) :
- Coach : Marc. Joueurs, 6 joueuses puis 6 joueurs : Emma, Léa, Camille, Inès, Sarah, Chloé, Lucas, Hugo, Nathan, Théo, Maxime, Yanis. Tous majeurs (`birthDate` fixe), `cguAcceptedAt`/`cguVersion` renseignés, e-mail `prenom@demo.lucidd.test`, **aucun `Account`** (pas de mot de passe).
- Équipe « Volley Club Démo », sport `volley`, les 5 types copiés de `getSportTemplate("volley")`.
- **Séances** : 4 semaines passées complètes (3 séances chacune : 2 entraînements, 1 match avec adversaire et domicile/extérieur), plus la **semaine à venir** (2 entraînements et 1 match, après `now`). Heures réalistes (entraînements 19 h, match samedi 15 h, Europe/Paris). Matchs passés : `entryDoneAt` renseigné.
- **Stats** : seulement sur les 4 matchs passés, seulement pour les joueurs convoqués (selected), actions `StatAction` avec `result` pour SUCCESS, rien pour COUNTER sauf l'occurrence, `videoTime` null. Pourcentages de réussite qui progressent un peu d'une semaine à l'autre (pour EF-33).
- **Présences** : séances passées : 1 à 2 absents par séance, quelques sans-réponse ; semaine à venir : environ 7 présents, 2 absents, 3 sans réponse.
- **Convocations** : les 4 matchs passés **publiés** (10 retenus, 2 non retenus avec justification courte) ; match à venir **non publié**.
- **Ressentis** (`Feeling`, `pseudonymId` = `demo-pseudo-<prénom>`) : avant et après pour chaque séance passée, avec quelques trous. **Exceptions** : personne n'a de ressenti « avant » pour la prochaine séance ; Lucas et Léa n'ont pas de « après » pour la dernière séance passée (pour tester le parcours « après »). Valeurs plausibles 2 à 5 ; commentaires courts sur ~20 % ; pas de notes vocales (tranche 11).
- **Partage** (`SharingChoice`), pour que « nommer le joueur en difficulté » ait un sens :
  - Emma : les 4 catégories, cycle activé ; Lucas : humeur globale + détail + commentaires ; Hugo : détail seul ; Léa, Théo, Chloé : humeur globale seule ; Sarah : commentaires seuls ;
  - Camille, Nathan, Maxime, Yanis : ligne à `false` partout ; **Inès : pas de ligne** (équivalent à « rien »).
  - **Ressenti bas partagé** : Théo (dernier ressenti : humeur globale 2, partagée) et Lucas (sommeil 1, stress 1, détail partagé, humeur globale 2). **Ressenti bas non partagé** : Inès (3 derniers ressentis avec une humeur globale ≤ 2, déclenche le filet de sécurité de son côté ; le coach ne peut pas la nommer depuis l'appli). Au moins 5 joueurs ont un ressenti dans les 7 derniers jours (pour RG-15).
  - Cycle activé (`FeelingSettings`) pour Emma, Camille, Sarah ; `cyclePhase` renseignée sur leurs ressentis ; seule Emma le partage.
- Un message du coach au groupe (EF-63), 1 à 2 phrases, daté de la veille de `now`.
- Un `CoachMatchReview` pour le dernier match passé (EF-57).
- Un `MentalConsent` par joueur (`pseudonymId` ci-dessus, `textVersion: "prototype"`, `grantedAt: now`).

**Points de test** (`src/lib/demo-data.test.ts`) :
- `buildDemoData(now)` : 1 coach, 12 joueurs, 1 équipe, 12 séances passées et 3 à venir ; chaque semaine passée = 2 `TRAINING` + 1 `MATCH`.
- Déterminisme : deux appels avec le même `now` donnent le même résultat (`toEqual`).
- Aucune action de stat sur un joueur non retenu ; aucune action sur un entraînement.
- Tout joueur non retenu a une justification non vide (RG-22) ; le match à venir n'est pas publié.
- Partage : exactement les valeurs ci-dessus (Inès sans ligne ; au moins un joueur « tout à false » ; au moins un joueur avec ressenti bas partagé, au moins un avec ressenti bas non partagé).
- Au moins 5 joueurs avec un ressenti sur les 7 derniers jours avant `now`.
- Toutes les valeurs de ressenti entre 1 et 5 ; aucun ressenti « avant » pour une séance à venir.
- Tous les e-mails passent `isDemoEmail` ; aucun mot de la liste « stress, confiance, humeur, blessure, douleur » dans les noms ou codes de types de stats (RG-03).

### Tâche 1.3 : exécuteur du seed

**Fichiers** : créer `prisma/seed.ts` ; modifier `prisma.config.ts` (`migrations: { seed: "tsx prisma/seed.ts" }`), `package.json` (devDependency `tsx`, script `"db:seed": "prisma db seed"`), `deploy/Dockerfile`, `deploy/README.md`, `.github/workflows/ci.yml`.

**Interfaces** :
- `prisma/seed.ts` : crée son propre `PrismaClient` avec l'adapter `PrismaPg` (pas d'import de `@/lib/db`, qui est `server-only`), appelle `buildDemoData(new Date())`.
- **Remise à zéro** (EF-02 « relançable ») : dans une transaction, supprimer les lignes de l'équipe démo et des `User` dont l'e-mail finit par `@demo.lucidd.test` (cascade), puis supprimer dans `mental` les `Feeling` et `FeelingSettings` des `pseudonymId` démo (pas de FK : suppression explicite), puis réinsérer. Ne touche jamais aux autres comptes.
- Image `migrate` : la commande devient `prisma migrate deploy && tsx prisma/seed.ts` (le stage `deps` a déjà les devDependencies). Le seed est donc rejoué à chaque déploiement (question 9).
- CI : après l'étape de migrations, lancer `npx prisma db seed` pour détecter un seed cassé.
- Ne **pas** se connecter au VPS : le déploiement se charge de tout.

**Points de test** : le seed est vérifié par la CI et en local. Vérification manuelle : lancer `db:seed` deux fois de suite → mêmes comptes (12 joueurs + 1 coach), aucun doublon, `count(Feeling)` identique. Un compte non démo créé avant (`insert` manuel) survit au second passage.

### Tâche 1.4 : profil choisi, mémorisation, cohabitation avec `requireAccess` et `requireRole`

**Fichiers** : créer `src/lib/profile.ts`, `src/lib/profile.test.ts` ; modifier `src/lib/session.ts`, `src/proxy.ts`, `.env.example`, `src/app/page.tsx` (`AuthLinks`).

**Mémorisation** : un cookie `lucidd-profil` dont la valeur est l'**id du `User`** (pas de signature : question 3). Options : `httpOnly: true`, `sameSite: "lax"`, `path: "/"`, `secure` en production, `maxAge` 1 an (EF-01 : « gardé jusqu'au changement »). **Il ne contient ni ressenti ni pseudonyme.** Écrit uniquement dans une Server Action (`cookies().set`), lu dans `getSessionUser()`.

**Interfaces** (`src/lib/profile.ts`, `server-only` sauf la fonction pure) :
- `PROFILE_COOKIE = "lucidd-profil"`
- `getAuthMode(): "profil" | "better-auth"` : lit `process.env.AUTH_MODE`, **défaut `"profil"`** ; toute autre valeur que `"better-auth"` donne `"profil"`.
- `isDemoEmail(email: string): boolean` (réexport de `demo-data.ts`).
- `async getProfileUser(): Promise<SessionUser | null>` : lit le cookie, charge le `User` par id, renvoie `null` si l'id est inconnu **ou si l'e-mail n'est pas un e-mail démo** (un compte réel ne peut jamais être pris par ce cookie). Renvoie `{ id, name: firstName, email, role, birthDate }`.
- `async listProfiles(): Promise<{ id: string; firstName: string; role: Role }[]>` : les `User` démo, coach d'abord, puis joueurs par ordre du seed.

**Cohabitation avec `src/lib/session.ts`** :
- `getSessionUser()` (toujours enveloppée dans `cache`) : `getAuthMode() === "profil" ? getProfileUser() : <code Better Auth actuel>`.
- `requireAccess()` : sans utilisateur, redirige vers `"/profil"` en mode profil, `"/connexion"` sinon. Le contrôle d'accord parental est conservé tel quel (les profils démo sont majeurs, donc il ne change rien).
- `requireRole(role)` : **inchangé** (il passe par `requireAccess`). Un joueur qui ouvre une page coach est redirigé vers `/accueil` (déjà le cas).
- `src/proxy.ts` : en mode profil, le contrôle optimiste est la **présence** du cookie `lucidd-profil` (redirection `/profil` sinon) ; en mode Better Auth, le code actuel. Étendre le `matcher` aux routes ajoutées par les tranches (le dev l'étend à chaque tranche). **Le proxy ne vaut pas autorisation** : la vérification réelle reste dans `requireAccess` / `requireRole` / la couche données.
- Les routes `/connexion`, `/inscription`, `/accord-parental` restent en place mais ne sont plus liées ; `/` propose « Choisir mon profil » en mode profil.
- `.env.example` : `AUTH_MODE="profil"` commenté (« `better-auth` pour les vrais comptes, pilote »).

**Points de test** (`src/lib/profile.test.ts`, session mockée comme dans `team-actions.test.ts`) :
- `getAuthMode()` : `undefined` → `"profil"`, `"profil"` → `"profil"`, `"better-auth"` → `"better-auth"`, `"n'importe quoi"` → `"profil"`.
- `getProfileUser()` : cookie absent → `null` ; id inconnu → `null` ; id d'un compte dont l'e-mail n'est pas `@demo.lucidd.test` → `null` ; id d'un joueur démo → `SessionUser` avec `role: "PLAYER"`.
- `requireAccess()` en mode profil sans cookie → redirection `/profil` ; avec cookie joueur → renvoie l'utilisateur.
- `requireRole("COACH")` avec un profil joueur → redirection `/accueil` ; avec le coach → OK.
- `isDemoEmail("emma@demo.lucidd.test")` vrai ; `"x@gmail.com"` faux ; `"demo.lucidd.test@gmail.com"` faux.

### Tâche 1.5 : écran `/profil` et pastille « Changer de profil »

**Fichiers** : créer `src/app/profil/page.tsx`, `src/app/profil/actions.ts`, `src/app/profil/layout.tsx` si le thème barre d'état diffère ; modifier `src/components/app-shell.tsx` (pastille dans le `header`, lien vers `/profil`, cible 44 px), `src/app/accueil/page.tsx` (retirer le bouton « Me déconnecter » en mode profil).

**Interfaces** :
- `chooseProfileAction(formData: FormData): Promise<void>` (Server Action) : valide l'id avec Zod, vérifie qu'il est dans `listProfiles()`, écrit le cookie, `redirect("/accueil")`. Id inconnu : ne fait rien et reste sur `/profil`.
- Page : une carte par profil (coach en premier avec la mention « Coach », puis les 12 joueurs), chaque carte est un bouton de formulaire ; `<Suspense>` autour de la lecture en base.
- Changer de profil = pastille (tap 1) puis profil (tap 2) : EF-01.
- `/accueil` : « Salut <prénom> », rôle, et les cartes des tranches suivantes (EF-03). Pour cette tranche, une seule carte « Mon équipe » avec le nom de l'équipe démo et l'effectif en prénoms (`getRoster`, aucune donnée de ressenti).

**Points de test** : `chooseProfileAction` avec un id démo → `cookies().set` appelé avec `lucidd-profil`, `httpOnly`, puis redirection `/accueil` ; avec un id inconnu ou non démo → aucun cookie écrit. Parcours manuel : 2 taps maximum pour passer du coach à un joueur.

---

## Tranche 2 : ressenti avant et après, réglages de partage

**Branche : `feat/ressenti`**. Exigences : EF-50, EF-51, EF-52, EF-54, EF-55, EF-56, RG-10, RG-11, RG-14, ENF-02, ENF-03, ENF-04. **Sans note vocale** (tranche 11). Dépend de la tranche 1.

**Livrable testable seul** : un joueur ouvre `/ressenti`, donne un ressenti avant ou après en moins de 30 s, le retrouve dans son historique, règle ce qu'il partage dans `/reglages`.

### Tâche 2.1 : règles pures du ressenti

**Fichiers** : créer `src/lib/feeling.ts`, `src/lib/feeling.test.ts`.

**Interfaces** :
- `CRITERIA = ["fatigue", "pain", "stress", "motivation", "sleep"] as const`, `type Criterion`, `type FeelingValues = Record<Criterion, 1|2|3|4|5>`.
- `CRITERION_LABELS: Record<Criterion, string>` (« Fatigue », « Douleur », « Stress », « Motivation », « Sommeil ») et `faceLabel(criterion, value): string` (libellé lecteur d'écran, ENF-04).
- `globalMood(values: FeelingValues): 1|2|3|4|5` : moyenne des 5 critères arrondie (RG-14).
- `feelingSchema` (Zod) : 5 entiers 1..5 obligatoires, `comment` optionnel max 280 caractères (EF-52), `cyclePhase` optionnel.
- `pickSessionForFeeling(sessions, feelings, now, moment): sessionId | null` : « avant » = prochaine séance sans ressenti « avant » ; « après » = dernière séance passée sans ressenti « après » (cf. EF-50, EF-51).

**Points de test** : `globalMood({4,4,4,4,4}) = 4` ; `{1,1,1,1,1} = 1` ; `{2,2,3,3,3}` (moyenne 2,6) → 3 ; `{1,2,2,2,2}` (1,8) → 2 ; `feelingSchema` refuse 0, 6, 3,5, une valeur manquante, un commentaire de 281 caractères, accepte 280. `pickSessionForFeeling` : plusieurs séances à venir → la plus proche ; déjà un « avant » → la suivante ou `null` ; « après » → la plus récente passée, `null` si déjà faite.

### Tâche 2.2 : saisie et historique du ressenti (joueur)

**Fichiers** : créer `src/lib/feeling-data.ts` (couche données : toutes les requêtes sur le schéma `mental`, résout `pseudonymId` depuis `MentalConsent` du joueur du profil), `src/app/ressenti/page.tsx`, `src/app/ressenti/[sessionId]/[moment]/page.tsx` + formulaire client, `src/app/ressenti/actions.ts`, `src/app/ressenti/historique/page.tsx`.

**Interfaces** :
- `saveFeelingAction(prevState, formData)` (Server Action, `useActionState`) : `requireRole("PLAYER")`, valide (`feelingSchema`), vérifie que la séance appartient à l'équipe du joueur, `upsert` sur `(pseudonymId, sessionId, moment)`, `revalidatePath`, redirige vers l'écran de fin.
- `getMyFeelings(userId): Promise<MyFeeling[]>` : uniquement les lignes du `pseudonymId` du joueur.
- Écran : 5 lignes (pictogramme du critère + 5 visages, boutons de 44 px minimum, libellé accessible), un seul bouton « Valider » ; le commentaire et la phase du cycle sont repliés (cycle visible seulement si `FeelingSettings.cycleEnabled`) ; un lien « Ça ne va pas » vers `/ressources` (tranche 9 crée la page ; en attendant : page `/ressources` statique minimale créée ici avec 3114, médecin traitant, Mon soutien psy, voir tranche 9).
- Écran de fin : un message d'encouragement court et le retour à l'accueil (les fiches conseils s'ajoutent en tranche 9).
- Historique (EF-56) : liste par séance, avant et après côte à côte, sur 4 semaines, en émojis.
- `/ressenti` : propose « Avant la séance » et « Après la séance » selon `pickSessionForFeeling` ; l'accueil (EF-03) affiche la carte « Ton ressenti d'avant la prochaine séance » ou « d'après la dernière ».

**Points de test** : `saveFeelingAction` (modèle `team-actions.test.ts`) : joueur valide → un `Feeling` créé avec le bon `pseudonymId` ; second envoi même séance et même moment → mise à jour, pas de doublon ; séance d'une autre équipe → refus ; profil coach → redirection `/accueil` ; valeur 7 → erreur de formulaire. `getMyFeelings` ne renvoie jamais la ligne d'un autre joueur.

### Tâche 2.3 : réglages de partage et du cycle

**Fichiers** : créer `src/app/reglages/page.tsx`, `src/app/reglages/actions.ts`, `src/lib/sharing.ts`, `src/lib/sharing.test.ts`.

**Interfaces** :
- `SHARING_CATEGORIES = ["globalMood", "detail", "comments", "cycle"] as const`, `type SharingState = Record<(typeof SHARING_CATEGORIES)[number], boolean>`.
- `getSharing(userId): Promise<SharingState>` : sans ligne, tout à `false`.
- `setSharingAction(formData)` : un interrupteur par envoi (`category`, `value`), `requireRole("PLAYER")`, valide la catégorie dans la liste, `upsert`, `revalidatePath("/reglages")` et `revalidatePath("/sante")` : effet immédiat côté coach (EF-55).
- `setCycleEnabledAction(formData)` : active ou désactive `FeelingSettings.cycleEnabled`. **Désactiver remet aussi `cycle` à `false`** dans le partage.
- Écran : 4 interrupteurs avec une phrase claire par catégorie (« Le coach voit ton humeur du jour, sans détail »), tout éteint au départ ; l'interrupteur « Cycle » n'est actif que si le suivi du cycle est activé ; lien vers `/ressources`.

**Points de test** : `getSharing` sans ligne → quatre `false` ; `setSharingAction("detail", true)` ne change que `detail` ; catégorie inconnue → refus ; un coach ne peut pas appeler l'action ; désactiver le suivi du cycle force `cycle` à `false`.

---

## Tranche 3 : santé de l'équipe (coach), fiche joueur, tendance anonyme

**Branche : `feat/sante-equipe`**. Exigences : EF-60, EF-61, EF-62 (coupable), RG-11 à RG-15. Dépend de la tranche 2. C'est la tranche de la mesure « nommer le joueur en difficulté en moins de 5 s ».

**Livrable testable seul** : le coach ouvre `/sante` : 12 lignes, les ressentis bas partagés en haut, « non partagé » ailleurs ; ouvre la fiche d'un joueur ; un joueur qui active ou coupe un interrupteur dans `/reglages` change immédiatement la vue.

### Tâche 3.1 : filtre de partage côté serveur (cœur des règles RGPD)

**Fichiers** : créer `src/lib/feeling-sharing.ts`, `src/lib/feeling-sharing.test.ts`.

**Interfaces** :
```ts
type CoachFeelingView =
  | { state: "non-partage" }                       // rien de partagé : jamais de 0
  | { state: "pas-de-reponse" }                    // catégorie partagée mais aucun ressenti
  | { state: "partage"; globalMood?: 1|2|3|4|5; detail?: FeelingValues; comment?: string; voiceKey?: string; cyclePhase?: CyclePhase };
function coachViewOfFeeling(feeling: Feeling | null, sharing: SharingState): CoachFeelingView
function isLowForCoach(view: CoachFeelingView): boolean   // RG-13 : humeur globale arrondie ≤ 2, seulement si partagée
function sortForCoach(rows: { playerId: string; view: CoachFeelingView }[]): typeof rows  // bas partagés d'abord, puis partagés, puis non partagés
```
- `globalMood` présent si `sharing.globalMood || sharing.detail` ; `detail` si `sharing.detail` ; `comment` et `voiceKey` si `sharing.comments` ; `cyclePhase` si `sharing.cycle`.
- Si aucune catégorie n'est partagée → `non-partage`. Si au moins une l'est et `feeling` est `null` → `pas-de-reponse`.
- La couche données `src/lib/team-health.ts` (`getTeamHealth(teamId)`, `getPlayerSheet(teamId, playerId)`, réservée au coach de l'équipe via `requireCoachTeam`) charge les ressentis, applique `coachViewOfFeeling` **avant** de renvoyer quoi que ce soit : les composants ne voient jamais une valeur filtrée.

**Points de test** (`feeling-sharing.test.ts`, table de cas) :
- partage `{tout false}` + ressenti 2/2/2/2/2 → `{ state: "non-partage" }` (jamais un nombre).
- `{globalMood: true}` seul + ressenti → `globalMood` seulement, `detail` **absent** (`not.toHaveProperty("detail")`).
- `{detail: true}` seul → `detail` et `globalMood` présents, pas de `comment`.
- `{comments: true}` seul → `comment` seul (et `voiceKey` si présent), pas de `globalMood`.
- `{cycle: true}` sans ressenti de cycle → pas de `cyclePhase`, pas d'erreur.
- partagé mais `feeling = null` → `pas-de-reponse`.
- `isLowForCoach` : humeur globale 2 partagée → vrai ; humeur 2 **non partagée** → faux ; humeur 3 → faux.
- `sortForCoach` : le bas partagé passe en premier, les `non-partage` en dernier ; ordre stable pour le reste.
- Test d'aucune fuite : aucun objet renvoyé ne contient les valeurs d'un joueur dont le partage est tout à `false` (`JSON.stringify(view)` ne contient pas `"fatigue"`).

### Tâche 3.2 : écran santé de l'équipe et fiche joueur

**Fichiers** : créer `src/app/sante/page.tsx`, `src/app/sante/[playerId]/page.tsx`, `src/lib/team-health.ts`.

- `/sante` : une ligne par joueur : prénom, humeur globale en un émoji (ou « Non partagé », ou « Pas de réponse »), pastille « bas » mise en avant ; **aucune** valeur par défaut à 0. Lisible en moins de 5 s sur mobile : lignes hautes, bas partagés en tête, rien d'autre.
- `/sante/[playerId]` (EF-61) : stats du joueur (tranche 6), présences (tranche 4), ressenti selon les catégories partagées, « Non partagé » sinon. `params` asynchrone ; refus (`notFound`) si le joueur n'est pas de l'équipe du coach.
- Le coach ne voit rien du filet de sécurité.

**Points de test** : `getTeamHealth` appelé avec le coach de l'équipe démo : Théo et Lucas en tête avec « bas », Inès « Non partagé » (alors que son ressenti réel est bas), Camille « Non partagé », Emma avec cycle. Appelé par un profil joueur → redirection. `getPlayerSheet` pour un joueur d'une autre équipe → `null`. Après `setSharingAction("globalMood", true)` d'Inès (ressenti bas) → Inès apparaît en haut.

### Tâche 3.3 : tendance anonyme de l'équipe (coupable en premier)

**Fichiers** : créer `src/lib/team-mood.ts`, `src/lib/team-mood.test.ts` ; ajouter un bandeau sur `/sante`.

**Interface** : `teamMood(feelings: { playerId: string; createdAt: Date; mood: number }[], now: Date): { average: number; players: number } | null`. RG-15 : ressentis des 7 derniers jours, partagés ou non, **un point par joueur** (son dernier ressenti), `null` si moins de 5 joueurs. Le retour ne contient aucun id de joueur ; la couche données lit les ressentis sans passer par `coachViewOfFeeling` mais ne renvoie que `average` et `players`.

**Points de test** : 4 joueurs → `null` ; 5 joueurs → moyenne correcte arrondie à 1 décimale ; deux ressentis du même joueur comptent une seule fois ; un ressenti vieux de 8 jours est ignoré ; le résultat ne contient pas de `playerId`.

---

## Tranche 4 : calendrier, présences, accueil

**Branche : `feat/calendrier-presences`**. Exigences : EF-03, EF-10, EF-11, EF-12, RG-21. Dépend de la tranche 1.

**Livrable testable seul** : `/calendrier` liste les séances de la semaine ; le joueur répond présent ou absent en 1 tap ; tous voient les réponses ; l'accueil est adapté au profil ; barre de navigation en bas.

### Tâche 4.1 : règles de présence

**Fichiers** : créer `src/lib/attendance.ts`, `src/lib/attendance.test.ts`.

**Interfaces** : `canAnswerAttendance(sessionDate: Date, now: Date): boolean` (vrai tant que la séance n'a pas commencé, RG-21) ; `summarizeAttendance(players: {id}[], answers: {playerId, status}[]): { present: number; absent: number; noAnswer: number; rows: {playerId; status: "PRESENT"|"ABSENT"|"NO_ANSWER"}[] }` ; `getWeekSessions(teamId, now)` côté données (séances du lundi au dimanche de `now`).

**Points de test** : `canAnswerAttendance` : 1 min avant → vrai, pile à l'heure → faux, passé → faux. `summarizeAttendance` : 12 joueurs, 7 présents, 2 absents → `noAnswer = 3` ; un joueur sans ligne = `NO_ANSWER` (jamais « absent »).

### Tâche 4.2 : écrans calendrier, réponse, accueil, navigation

**Fichiers** : créer `src/app/calendrier/page.tsx`, `src/app/calendrier/[sessionId]/page.tsx`, `src/app/calendrier/actions.ts`, `src/components/bottom-nav.tsx` ; modifier `src/app/accueil/page.tsx`, `src/components/app-shell.tsx` (navigation du bas selon le rôle).

- `answerAttendanceAction(formData)` : `requireRole("PLAYER")`, séance de son équipe, `canAnswerAttendance`, `upsert` sur `(sessionId, playerId)`, `revalidatePath`. Pas de pictogramme sans libellé (✓ « Présent », ✕ « Absent »).
- Liste : date, heure, type (icône match ou entraînement), adversaire et domicile/extérieur pour un match, la réponse du joueur, le décompte pour tous (EF-12).
- Détail d'une séance : décompte et liste des joueurs avec leur réponse (tous les profils).
- Accueil (EF-03) : joueur : prochaine séance + réponse, ressenti à donner, convocation (tranche 5) ; coach : prochaine séance, présences en chiffres, lien santé de l'équipe. Les cartes des tranches suivantes s'ajoutent à cet écran.

**Points de test** : `answerAttendanceAction` : avant le début → ligne créée ; second appel → mise à jour ; après le début → refus et aucune écriture ; profil coach → refus ; séance d'une autre équipe → refus. `getWeekSessions` : renvoie les 3 séances de la semaine à venir pour un `now` de jeudi.

---

## Tranche 5 : convocations

**Branche : `feat/convocations`**. Exigences : EF-20, EF-21, EF-22, RG-22, RG-23. Dépend de la tranche 4 (réponses de présence).

**Livrable testable seul** : le coach convoque pour le match à venir (cases à cocher, justifications, publication) ; le joueur voit « Convoqué » ou « Non retenu » + la justification.

### Tâche 5.1 : règles de convocation

**Fichiers** : créer `src/lib/callups.ts`, `src/lib/callups.test.ts`.

**Interface** : `validateCallups(entries: { playerId: string; selected: boolean; justification?: string }[], rosterIds: string[]): { ok: true } | { ok: false; error: string; playerIds: string[] }` : tout joueur de l'effectif présent exactement une fois ; tout non retenu a une justification non vide après `trim` (EF-21), max 200 caractères. Au moins un joueur retenu.

**Points de test** : tous retenus → ok ; non retenu sans justification → erreur avec son id ; justification d'espaces seuls → erreur ; joueur absent de la liste → erreur ; joueur inconnu de l'effectif → erreur ; aucun retenu → erreur.

### Tâche 5.2 : écrans coach et joueur

**Fichiers** : créer `src/app/convocations/[sessionId]/page.tsx` + formulaire client, `src/app/convocations/actions.ts`, `src/lib/callups-data.ts` ; modifier `src/app/calendrier/[sessionId]/page.tsx` et l'accueil.

- Coach : liste de l'effectif, case à cocher, réponse de présence à côté du nom (EF-20), champ « Pourquoi pas retenu ? » apparaissant pour les non cochés, bouton « Publier ». `publishCallupsAction` : `requireCoachTeam`, `validateCallups`, écriture de toutes les lignes et de `callupsPublishedAt` dans une transaction. Modifiable après publication (nouvelle publication écrase).
- Joueur : `getMyCallup(userId, sessionId)` ne lit que `where playerId = moi` ; avant publication « Pas encore de convocation ». **Un joueur ne voit jamais les justifications des autres** (RG-23).
- Un match sans publication n'affiche rien côté joueur.

**Points de test** : `publishCallupsAction` : cas valide → lignes + date de publication ; justification manquante → aucune écriture (rollback) ; coach d'une autre équipe → refus ; profil joueur → refus. `getMyCallup` : match passé publié → Léa voit sa propre justification ; l'appel ne renvoie jamais la ligne d'un autre joueur ; match à venir non publié → `null`.

---

## Tranche 6 : mes stats et stats collectives

**Branche : `feat/stats`**. Exigences : EF-32, EF-33, EF-34, RG-01, RG-02. Dépend de la tranche 1 (données seed). Lecture seule.

**Livrable testable seul** : le joueur voit ses stats par match et son évolution sur 4 semaines ; tous voient les stats de l'équipe.

### Tâche 6.1 : calcul des stats

**Fichiers** : créer `src/lib/stats-compute.ts`, `src/lib/stats-compute.test.ts`.

**Interfaces** : `computeStat(mode: "COUNTER" | "SUCCESS", actions: { result: "SUCCESS"|"FAILURE"|null }[]): { total: number } | { rate: number | null; attempts: number; successes: number }` ; `rankPlayers(rows: { playerId; value }[]): …` (classement par type, EF-34).
- Compteur = nombre d'actions (RG-01). Réussite = réussies ÷ (réussies + ratées), **`rate: null` si 0 tentative**, toujours accompagnée de `attempts` (RG-02). Jamais 0 % quand il n'y a pas de tentative.
- Une action sur un type archivé est ignorée dans l'affichage par défaut.

**Points de test** : 7 réussies sur 10 → `rate 0.7, attempts 10` ; 0 action → `rate: null` ; 3 compteurs → `total 3` ; les actions `result: null` ne comptent pas dans un taux ; classement avec égalité (ordre stable, ex æquo).

### Tâche 6.2 : écrans

**Fichiers** : créer `src/app/stats/page.tsx` (joueur : mes stats par match + évolution ; coach : stats équipe), `src/app/stats/equipe/page.tsx`, `src/app/stats/match/[sessionId]/page.tsx`, `src/lib/stats-data.ts`.

- Seuls les matchs avec `entryDoneAt` sont visibles du joueur (règle AGENTS.md). Le coach voit tout.
- Tableau par type : total ou % avec nombre de tentatives ; évolution : tableau simple (une ligne par match, 4 matchs) ou petite courbe ; classement des joueurs par type dans « Équipe ».
- Le détail d'un match affiche la vidéo (lien) seulement pour le coach (tranche 12).
- Un joueur non convoqué sur un match : « Pas de stats sur ce match » (pas 0).

**Points de test** : `stats-data` : le joueur A ne reçoit jamais les actions du joueur B dans « mes stats » ; un match sans `entryDoneAt` n'apparaît pas côté joueur et apparaît côté coach ; joueur non convoqué → aucun résultat, pas de zéro.

---

## Tranche 7 : saisie rapide des stats par le coach et ressenti d'après-match du coach

**Branche : `feat/saisie-stats`**. Exigences : EF-30, EF-31, EF-57, RG-01, RG-02. Dépend de la tranche 6 (réutilise le calcul).

**Livrable testable seul** : le coach ouvre un match, choisit un joueur, saisit par boutons, annule le dernier tap, corrige, marque la saisie terminée, donne son ressenti d'après-match.

### Tâche 7.1 : saisie par boutons

**Fichiers** : créer `src/app/saisie/[sessionId]/page.tsx` + client de saisie, `src/app/saisie/actions.ts`, `src/lib/stat-entry.ts`, `src/lib/stat-entry.test.ts`.

**Interfaces** :
- `validateStatTap(type: { mode; archived }, result: "SUCCESS"|"FAILURE"|null): { ok: true } | { ok: false; error: string }` : compteur → `result` doit être `null` ; réussite → `result` obligatoire ; type archivé → refus.
- `addStatActionAction(input)` : `requireCoachTeam`, séance de l'équipe, **joueur de l'équipe et retenu pour ce match**, type actif de l'équipe, `validateStatTap`, crée `StatAction` (`videoTime` null), renvoie l'id. `undoLastStatActionAction(sessionId)` : supprime la dernière action de la séance **créée par ce coach** (ordre par `createdAt`, champ ajouté en tâche 1.1) ; `deleteStatActionAction(id)` pour la correction (EF-31). `markEntryDoneAction(sessionId)` : renseigne `entryDoneAt`.
- Écran mobile, gros boutons (≥ 44 px), un joueur sélectionné en haut, par type « + » (compteur) ou « ✓ réussi » / « ✕ raté » (réussite), compteur du joueur affiché en direct, bouton « Annuler le dernier tap ».
- Les totaux se recalculent via `computeStat` (tranche 6).

**Points de test** : `validateStatTap` : compteur avec `SUCCESS` → refus ; réussite avec `null` → refus ; type archivé → refus. `addStatActionAction` : joueur non convoqué → refus ; type d'une autre équipe → refus ; profil joueur → refus. `undoLast…` supprime bien la dernière et laisse les autres ; après 3 taps réussis + 1 raté, le taux est 75 %, après annulation du raté 100 %. `markEntryDone` rend le match visible au joueur (tranche 6).

### Tâche 7.2 : ressenti d'après-match du coach (EF-57)

**Fichiers** : créer `src/app/saisie/[sessionId]/avis/page.tsx` + action `saveCoachReviewAction`.
- Note sur 5 émojis (mêmes visages que le ressenti) et commentaire facultatif (280 max), un seul par match (`upsert` sur `sessionId`). **Jamais visible d'un joueur** : aucune page joueur ne lit `CoachMatchReview`.

**Points de test** : `saveCoachReviewAction` : un coach → crée ou met à jour ; deuxième appel → même ligne ; note 0 ou 6 → refus ; profil joueur → refus.

---

## Tranche 8 : message du coach au groupe

**Branche : `feat/message-groupe`**. Exigences : EF-63. Dépend de la tranche 1.

**Livrable testable seul** : le coach écrit un message court ; tous les joueurs le voient en haut de leur accueil avec sa date.

**Fichiers** : créer `src/app/groupe/page.tsx` (coach : formulaire ; tous : liste), `src/app/groupe/actions.ts`, `src/lib/team-message.ts`, `src/lib/team-message.test.ts` ; modifier l'accueil.

**Interfaces** : `postMessageAction(formData)` : `requireCoachTeam`, Zod : `body` non vide après `trim`, max 280 ; `getLatestMessage(teamId)`. Le dernier message est en haut de l'accueil joueur avec « posté le … » (format `src/lib/format.ts`).

**Points de test** : message vide ou d'espaces → refus ; 281 caractères → refus ; 280 → ok ; un profil joueur ne peut pas poster ; `getLatestMessage` renvoie le plus récent ; message d'une autre équipe jamais renvoyé.

---

## Tranche 9 : conseils (base de connaissances) et filet de sécurité

**Branche : `feat/conseils-et-filet`**. Exigences : EF-70, EF-71, EF-72, EF-80, EF-81, EF-82, RG-16, RG-17. Dépend de la tranche 2.

**Livrable testable seul** : `/conseils` liste 10 à 15 fiches ; un ressenti bas fait proposer 1 à 3 fiches ; 3 ressentis bas de suite ou « Ça ne va pas » affichent le message et les ressources ; `/ressources` est accessible à tous depuis le menu.

### Tâche 9.1 : fiches et règle de choix

**Fichiers** : créer `src/lib/knowledge-cards.ts` (fiches **dans le code**, comme les modèles de stats : titre, thème, critères liés, corps court en markdown simple ou paragraphes), `src/lib/knowledge-cards.test.ts`, `src/app/conseils/page.tsx`, `src/app/conseils/[slug]/page.tsx`.

**Interfaces** : `KNOWLEDGE_CARDS: Card[]` (12 fiches : sommeil, stress, motivation, fatigue/récupération, douleur, nutrition avant le match, nutrition après le match, hydratation, échauffement mental, respiration avant d'entrer en jeu, cycle menstruel et énergie, cycle menstruel et récupération) ; `suggestCards(values: FeelingValues): Card[]` (RG-16) : fiches liées aux critères notés 1 ou 2, **au plus 3**, les critères les plus bas d'abord ; aucune si aucun critère bas. Les contenus sont des textes provisoires écrits par l'équipe, signalés comme à relire.
- Le ressenti de fin d'écran (tranche 2) affiche les suggestions ; la fiche « douleur » conseille un médecin ou un kiné si elle dure (EF-72).

**Points de test** : entre 10 et 15 fiches ; slugs uniques ; `suggestCards` : sommeil 1 + stress 2 + douleur 1 + fatigue 2 → 3 fiches maximum ; aucun critère ≤ 2 → `[]` ; un seul critère bas → ses fiches seulement. Liste de mots interdits (« dépression », « trouble », « anxiété », « diagnostic », « blessure grave », « pathologie », « traitement ») absente de toutes les fiches et de tous les libellés (test sur les textes).

### Tâche 9.2 : filet de sécurité et ressources

**Fichiers** : créer `src/lib/safety-net.ts`, `src/lib/safety-net.test.ts`, `src/app/ressources/page.tsx` (finalise celle de la tranche 2), composant `SafetyNetCard` ; modifier l'accueil joueur et l'écran de fin du ressenti ; ajouter le lien « Ressources » au menu de tous les profils.

**Interface** : `needsSafetyNet(lastMoods: number[]): boolean` : vrai si les **3 dernières** humeurs globales (de la plus récente à la plus ancienne) sont toutes ≤ 2 (RG-17). Le déclencheur « le joueur l'indique » est le bouton « Ça ne va pas » de l'écran de ressenti : il mène à `/ressources` sans rien enregistrer.
- Contenu : message bienveillant court, tutoiement, ton de l'entraînement ; 3114 (appel), médecin traitant, Mon soutien psy ; aucun mot médical.
- Le filet n'est lu et affiché **que dans la session du joueur concerné**. Aucun appel du côté coach n'y touche (pas de champ, pas de table, pas d'écran).

**Points de test** : `needsSafetyNet([2,2,1])` vrai ; `[2,2,3]` faux ; `[2,2]` faux (moins de 3) ; `[]` faux ; `[3,2,2]` faux. Inès (seed) → message affiché sur son accueil ; le même ressenti vu depuis `/sante` (coach) → « Non partagé » et aucune mention du filet. `/ressources` accessible avec le profil joueur et le profil coach.

---

## Tranche 10 : stockage de fichiers et systèmes de jeu

**Branche : `feat/systemes-de-jeu`**. Exigences : EF-64, EF-65, ENF-05. Dépend de la tranche 1 et de la question 1.

Détail : [stockage et systèmes](2026-12-09-stockage-et-systemes.md), branche `feat/stockage-systemes`.

**Livrable testable seul** : le coach ajoute un schéma (PNG, JPG ou PDF) avec un titre ; tous les joueurs le voient et l'ouvrent en plein écran ; les systèmes de démo du seed sont affichés.

### Tâche 10.1 : module de stockage

**Fichiers** : créer `src/lib/storage.ts`, `src/lib/storage.test.ts` ; ajouter `@aws-sdk/client-s3` et `@aws-sdk/s3-request-presigner` ; variables `S3_ENDPOINT`, `S3_REGION`, `S3_BUCKET`, `S3_ACCESS_KEY`, `S3_SECRET_KEY` dans `.env.example`, `deploy/docker-compose.prod.yml` et le workflow de déploiement (secrets GitHub, voir `deploy/README.md`).

**Interfaces** (`server-only`) :
- `createUploadUrl(opts: { kind: "systeme" | "voix" | "video"; teamId: string; contentType: string }): Promise<{ key: string; url: string }>` : URL signée PUT de 5 minutes ; la clé est générée côté serveur (`<kind>/<teamId>/<uuid>.<ext>`), jamais fournie par le client.
- `getDownloadUrl(key: string): Promise<string>` : clé commençant par `demo/` → `/demo/<reste>` (fichier statique de `public/demo/`) ; sinon URL signée GET de 5 minutes.
- `isAllowedContentType(kind, contentType): boolean` : `systeme` → `image/png`, `image/jpeg`, `application/pdf` ; `voix` → `audio/webm`, `audio/mp4`, `audio/mpeg` ; `video` → `video/mp4`, `video/quicktime`. Taille max annoncée et vérifiée : 10 Mo (systèmes), 2 Mo (voix), 500 Mo (vidéo).
- Repli (question 1) : mêmes fonctions, `createUploadUrl` renvoie une URL `/api/fichiers/<key>` et un Route Handler écrit sur le volume ; lecture par second Route Handler avec contrôle de droits. À ne faire que si le bucket n'est pas prêt.

**Points de test** : `isAllowedContentType` : `systeme` + `application/pdf` vrai, `systeme` + `video/mp4` faux, `voix` + `audio/webm` vrai ; `getDownloadUrl("demo/systeme-1.png")` → `"/demo/systeme-1.png"` sans appel réseau ; la clé générée par `createUploadUrl` ne contient pas de segment fourni par l'appelant (`..`, nom de fichier) ; le nom de bucket ne fuit pas dans la clé.

### Tâche 10.2 : systèmes de jeu (coach et équipe)

**Fichiers** : créer `src/app/systemes/page.tsx`, `src/app/systemes/nouveau/page.tsx` + formulaire client, `src/app/systemes/actions.ts`, `public/demo/systeme-*.png` (2 ou 3 schémas fictifs, 200 Ko maximum) ; modifier `src/lib/demo-data.ts` (`PlaySystem` du seed avec `fileKey: "demo/systeme-1.png"`, etc.).

- Envoi : le client appelle `requestUploadAction({ contentType, size })` (coach), envoie le fichier en PUT sur l'URL signée, puis `createPlaySystemAction({ title, key, contentType })` qui **vérifie que la clé commence par `systeme/<teamId>/`** (la clé ne peut pas désigner le fichier d'une autre équipe) et enregistre.
- Joueurs et coach : liste (titre, aperçu pour les images, icône PDF), ouverture plein écran par URL signée courte durée.
- Titre : Zod, 1 à 80 caractères.

**Points de test** : `createPlaySystemAction` : clé d'une autre équipe → refus ; type MIME interdit → refus ; titre vide → refus ; profil joueur → refus ; coach de l'équipe → ligne créée. Un joueur voit les systèmes de son équipe uniquement.

---

## Tranche 11 : notes vocales

**Branche : `feat/notes-vocales`**. Exigences : EF-53, RG-11 (catégorie « Commentaires »). Dépend des tranches 2 et 10.

**Fait, avec un écart** : la note reste sur le téléphone jusqu'à « Valider », puis `saveFeelingAction` l'enregistre avec le ressenti (pas d'`attachVoiceNoteAction` ni de `deleteVoiceNoteAction`). Lecture par `/ressenti/vocal/[feelingId]`. Les deux notes de démo sont un son neutre (`public/demo/voix-1.mp3` et `voix-2.mp3`).

**Livrable testable seul** : le joueur enregistre une note vocale de 1 minute maximum dans son ressenti, la réécoute, la supprime ; le coach ne l'entend que si « Commentaires » est partagé.

**Fichiers** : créer `src/components/voice-recorder.tsx` (client : `MediaRecorder`, chrono, arrêt automatique à 60 s, réécoute, suppression), `src/app/ressenti/vocal/actions.ts` ; modifier le formulaire de ressenti, la fiche joueur du coach (tranche 3), `src/lib/demo-data.ts` (2 notes vocales de démo `demo/voix-1.webm` dans `public/demo/`, 20 Ko, sur des joueurs qui partagent les commentaires).

**Interfaces** : `requestVoiceUploadAction(): Promise<{ key; url }>` (joueur, 2 Mo maximum, `audio/webm` ou `audio/mp4` : iOS donne du mp4) ; `attachVoiceNoteAction({ sessionId, moment, key, seconds })` : vérifie la clé `voix/<teamId>/...`, `seconds` entre 1 et 60, met à jour le `Feeling` du joueur ; `deleteVoiceNoteAction({ sessionId, moment })` : met `voiceKey` à `null` et supprime l'objet. Sans transcription.
- **Lecture** : joueur → sa propre note par URL signée de courte durée ; coach → seulement si `coachViewOfFeeling` renvoie `voiceKey` (catégorie `comments` partagée). Pas de route publique, pas de clé dans l'URL de la page.

**Points de test** : `attachVoiceNoteAction` : 61 s → refus, 0 s → refus, clé d'une autre équipe → refus, `Feeling` d'un autre joueur → refus ; `deleteVoiceNoteAction` remet `voiceKey` à `null`. Le coach d'un joueur qui ne partage pas les commentaires n'obtient jamais d'URL de lecture (test de la couche données, pas du composant).

---

## Tranche 12 : vidéo du match

**Branche : `feat/video-match`**. Exigences : EF-40, EF-41, EF-42, droit à l'image. Dépend des tranches 7 et 10.

**Livrable testable seul** : le coach confirme le droit à l'image, importe une vidéo de match avec une barre de progression, la regarde (lecture, pause, retour de 5 s) ; aucun joueur n'y a accès.

**Fichiers** : créer `src/app/video/[sessionId]/page.tsx` (écran droit à l'image, puis import, puis lecteur), `src/app/video/actions.ts`, `src/components/video-uploader.tsx` ; modifier `src/lib/demo-data.ts` (`Video` de démo du dernier match, clé `demo/match-demo.mp4`, 1 Mo maximum) et `src/app/saisie/[sessionId]/page.tsx` (lien « Vidéo du match »).

- `requestVideoUploadAction({ sessionId, contentType, size })` : coach du match, `isAllowedContentType("video", …)`, `size ≤ 500 Mo` ; envoi PUT direct du navigateur avec `XMLHttpRequest` pour la progression (jamais via le serveur Next, AGENTS.md).
- `attachVideoAction({ sessionId, key, imageRightConfirmed: true })` : refuse si le droit à l'image n'est pas confirmé (EF-40, enregistre `imageRightConfirmedAt`) ; une vidéo par match ; clé `video/<teamId>/...`.
- Lecture : URL signée de courte durée, générée seulement pour le coach de l'équipe. Aucune analyse automatique. Les joueurs ne voient ni lien ni lecteur : **jamais** de `fileKey` dans une réponse destinée à un joueur.

**Points de test** : `attachVideoAction` : sans confirmation du droit à l'image → refus, aucune écriture ; type `video/x-msvideo` → refus ; deuxième vidéo sur le même match → refus ; profil joueur → refus. `getVideoUrl` : profil joueur → refus ; coach d'une autre équipe → refus ; coach de l'équipe → URL.

---

## Tranche 13 : recette de jeudi matin

**Branche : `chore/recette-prototype`**. Dépend de toutes les autres.

**Fichiers** : modifier `docs/` (checklist de recette, ajout dans `deploy/README.md` : « plus de push sur `main` après jeudi 12 h »), éventuellement `src/app/page.tsx`.

- Parcours à rejouer sur le VPS de démo avec un téléphone, un par indicateur : (1) ressenti avant puis après en moins de 30 s chacun ; (2) un joueur lit les pictogrammes sans texte ; (3) coach : « Santé de l'équipe » → nomme le joueur en difficulté en moins de 5 s (Théo ou Lucas, **pas Inès**) ; (4) joueur : présence, convocation, stats, systèmes de jeu, conseils ; (5) coach : saisie par boutons, convocation, message, vidéo.
- Vérifier : PWA installable avec le sélecteur de profil, `AUTH_MODE` non défini en production (= mode profil), aucun ressenti dans les logs du conteneur (`docker compose logs app`, lecture seule, à la demande de l'équipe), seed rejoué (EF-02).
- Aucune nouvelle fonctionnalité.

**Points de test** : suite complète `npm run lint && npm run typecheck && npm test && npm run build`.

---

## Revue : cas limites que les tâches ne couvrent pas toutes (testés dans la tranche indiquée)

1. **Joueur sans aucun ressenti, ou sans ligne de partage** : le coach voit « non partagé » ou « pas de réponse », jamais 0 ni rien de vide ni un crash (tranche 3, `coachViewOfFeeling(null, …)`).
2. **Réponse de présence après le début de la séance** (ou à l'heure pile) : refusée côté serveur, même si le bouton est encore affiché sur un écran resté ouvert (tranche 4).
3. **Cookie `lucidd-profil` d'un compte non démo, supprimé ou obsolète** (après un reseed les ids démo sont stables, mais un id inexistant ou périmé) : retour au sélecteur, jamais une erreur 500 ni l'accès à un vrai compte (tranche 1).
4. **Un joueur ouvre l'URL d'un écran coach ou d'un `sessionId`/`playerId` d'une autre équipe ou d'un autre joueur** : redirection ou `notFound`, jamais les données (toutes les tranches ; test dans chaque couche données).
5. **Double tap ou rechargement** sur « Valider » (ressenti), « présent » ou « + » (saisie) : pas de doublon ni d'erreur (upsert sur clé unique ; pour la saisie, un tap = une action, l'annulation retire la dernière).

## Couverture du « À faire absolument »

Mes stats (tranche 6) ; ressenti avant/après, réglages (2) + vocal (11) ; stats et retour collectifs (6 et 8) ; présences (4) ; convocation joueur (5) ; saisie rapide, vidéo, ressenti du coach (7, 12) ; convocations coach (5) ; systèmes de jeu (10) ; santé de l'équipe (3) ; calendrier (4) ; base de connaissances (9) ; sélecteur de profil et seed (1). Exclus : graphique ressenti/stats (EF-58), transcription vocale (EF-59), rappels (EF-90), landing (EF-91), vrais comptes, notifications, vue club, interface parent, analyse vidéo.

## Hors périmètre signalé

- `docs/cahier-des-charges-fonctionnel.md` (v0.3) mentionne l'humeur « globale » partagée dans le document d'équipe : la décision du 09/12 « rien par défaut » est appliquée (RG-11) ; l'écart est déjà noté dans AGENTS.md.
