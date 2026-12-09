# Équipes dans la navigation : plan d'implémentation

**Branche** : `feat/equipes-dans-la-navigation` (déjà créée). Pas de commit pendant l'implémentation.

**Objectif** : avec plusieurs équipes, chaque écran lié à une équipe dit laquelle et permet d'en changer en 1 tap ; le calendrier montre les séances de toutes les équipes, avec un filtre.

**Architecture** : un composant serveur `TeamSwitcher` (invisible avec moins de 2 équipes) écrit le cookie `lucidd-equipe` par une Server Action, sans redirection. Le calendrier et les écrans d'une séance ne dépendent plus de l'équipe courante : l'équipe se déduit de la séance, après contrôle d'appartenance côté serveur.

**Tech** : Next.js 16 (App Router, Cache Components), Prisma 7, Vitest. Aucun changement de schéma, aucune dépendance.

**Spec** : `docs/cahier-des-charges-fonctionnel.md` (EF-05, EF-06, EF-10 à EF-12, EF-20 à EF-22, EF-30, EF-31, EF-34, EF-40 à EF-42, EF-55, EF-57, EF-60, EF-61, EF-63 à EF-65, RG-11, RG-12, RG-21 à RG-23).

## Questions à valider

Le dev avance avec les réponses par défaut.

1. **Accueil : toutes les équipes ou l'équipe courante ?** La demande ne parle que du calendrier. Défaut : équipe courante, avec le sélecteur en haut. Conséquence : la prochaine séance et les cartes de ressenti d'une autre équipe n'y apparaissent pas.
2. **Ressenti d'une séance d'une autre équipe.** Défaut : le ressenti reste lié à l'équipe courante (le rappel « Ton coach voit : … » dépend de l'équipe). Le joueur change d'équipe avec le sélecteur de `/ressenti`. Aucun lien de ressenti depuis le calendrier.
3. **Le filtre du calendrier change-t-il l'équipe courante ?** Défaut : non. Il vit dans l'URL (`?equipe=`), « Toutes » à chaque arrivée par la barre du bas.
4. **Ouvrir une séance d'une autre équipe change-t-il l'équipe courante ?** Défaut : non. La fiche affiche le nom de son équipe.
5. **Retour depuis une séance** : défaut, retour à `/calendrier` sans filtre ni semaine (comme aujourd'hui pour la semaine).
6. **Création de séances par le coach** : elle n'existe pas, hors périmètre. Sans le seed (démo en ligne), le calendrier reste vide : le filtre ne se teste qu'en local. À noter : le seed ne crée qu'une équipe, la recette à deux équipes demande d'ajouter à la main (Prisma Studio) une 2e équipe, deux `TeamMember` et une séance.

## Contraintes globales

- Avec 0 ou 1 équipe, aucun écran ne change.
- Jamais une séance, un nom d'équipe ou une réponse d'une équipe dont on n'est pas membre (filtrage serveur).
- Partage par équipe inchangé (RG-11) : le coach ne voit que les ressentis des séances de son équipe. `team-health.ts` et `voice-data.ts` ne sont pas modifiés.
- Français, tutoiement, phrases courtes. Cibles tactiles de 44 px au moins. Jetons de couleur existants.

## Lectures Next.js

- `node_modules/next/dist/docs/app/getting-started/mutating-data.md`, section « Cookies » : un cookie écrit dans une Server Action fait re-rendre la page courante ; l'état client est conservé (d'où le `key` sur `MessageForm`).
- `node_modules/next/dist/docs/app/api-reference/functions/cookies.md` : `.set` seulement dans une Server Function ou un Route Handler.
- `node_modules/next/dist/docs/app/api-reference/functions/revalidatePath.md` : `revalidatePath("/", "layout")`.
- `node_modules/next/dist/docs/app/api-reference/file-conventions/page.md` : `searchParams` est une promesse, à lire sous `<Suspense>` (motif déjà en place dans `calendrier/page.tsx`).

## Contrôles RGPD et règles produit

- `?equipe=<id>` : identifiant technique d'équipe, ni nom ni donnée de ressenti. Justification de l'URL : marche sans JavaScript, bouton retour, n'écrit rien. La valeur est croisée avec `listMyTeams` avant toute requête ; inconnue ou étrangère, elle vaut « Toutes ».
- Séance d'une équipe dont on n'est pas membre : 404 (jamais 403), aucune écriture.
- RG-23 : le joueur ne lit que sa convocation, quelle que soit l'équipe.
- Les présences sont une donnée d'équipe : visibles des seuls membres de l'équipe de la séance, sans lien avec le ressenti.
- RG-11 : un interrupteur de partage affiché pour une équipe ne doit jamais s'appliquer à une autre (tâche 2).
- ENF-05 : l'URL signée de la vidéo reste générée après le contrôle (coach + membre de l'équipe du match).
- Rien de nouveau dans les logs.

## Review Focus

- `?equipe=` forgé, répété (`?equipe=a&equipe=b`) ou d'une équipe quittée : « Toutes » ou première valeur, jamais une autre équipe (tâche 3).
- Deux onglets, équipe changée dans l'un, interrupteur de partage tapé dans l'autre : rien n'est écrit (tâche 2).
- Plusieurs équipes sans cookie : `/calendrier`, la fiche séance et les écrans coach d'une séance s'ouvrent sans passer par `/choisir-equipe` (tâches 3 et 4).
- Coach : `playerId` ou `statTypeId` de l'équipe B sur un match de l'équipe A : refusé (tâche 4).
- Retour sur l'écran après changement d'équipe : un texte tapé pour le groupe A ne part pas au groupe B (tâche 1).

## Note sur les tests existants

Les tâches 3 et 4 changent des dépendances simulées. Le dev adapte **seulement les mocks**, sans nouveau cas de test, pour que la suite reste verte :
- `src/lib/attendance.test.ts` : `teamSession.findFirst` doit accepter `teamId: { in: [...] }` ;
- `src/lib/callups-actions.test.ts` : ajouter `findMySession` et `getCoachSessionTeam` au mock de `@/lib/team` ;
- `src/lib/video.test.ts`, `src/lib/stat-entry-actions.test.ts` : ajouter `getCoachSessionTeam` (et `findMySession` pour la route vidéo) ; `deleteStatActionAction` prend `(sessionId, actionId)`.

---

## Tâche 1 : sélecteur d'équipe sur les écrans liés à une équipe (EF-05, EF-06)

**Fichiers**
- Créer : `src/components/team-switcher.tsx`
- Modifier : `src/app/choisir-equipe/actions.ts` ; pages `accueil`, `sante`, `stats`, `stats/equipe`, `systemes`, `reglages`, `ressenti`, `ressenti/historique`, `groupe` ; `src/app/systemes/nouveau/page.tsx` ; `docs/cahier-des-charges-fonctionnel.md` (EF-06)

**Interfaces produites**
- `switchTeamAction(formData: FormData): Promise<void>` : champ `teamId`. Même contrôle que `chooseTeamAction` (équipe parmi les miennes, sinon rien), puis `setCurrentTeam` et `revalidatePath("/", "layout")`. **Pas de `redirect`** : on reste sur l'écran, et aucune URL de retour à valider. `chooseTeamAction` ne change pas.
- `TeamSwitcher({ userId, fallback }: { userId: string; fallback?: React.ReactNode })` : composant serveur asynchrone (`listMyTeams`, `getChosenTeam`). Moins de 2 équipes : rend `fallback ?? null`.

**Rendu (2 équipes ou plus)** : un `<form action={switchTeamAction} aria-label="Équipe affichée">`, `flex flex-wrap gap-2`, une pastille par équipe (`<button type="submit" name="teamId" value={team.id}>`, `min-h-11`, nom de l'équipe). Équipe courante : `aria-pressed="true"`, fond `bg-primary text-primary-foreground` ; les autres : `aria-pressed="false"`, `bg-card border border-border`. Marche sans JavaScript.

- [ ] Ajouter `switchTeamAction` et `TeamSwitcher`.
- [ ] Poser `<TeamSwitcher userId={user.id} />` juste sous le titre (`h1` et son sous-titre) de : accueil, santé (liste seulement, pas la fiche joueur), mes stats, stats de l'équipe, systèmes (liste seulement), ressenti, historique, groupe (au-dessus du formulaire). Sur la santé, `user` vient de `requireCoachTeam()`.
- [ ] Réglages : `<TeamSwitcher userId={user.id} fallback={<p>…nom de l'équipe ou « Rejoins une équipe… » actuel</p>} />`, à la place du `<p>` actuel.
- [ ] Groupe : `<MessageForm key={team.id} />`.
- [ ] `/systemes/nouveau` (pas de sélecteur, l'action utilise l'équipe courante) : si le coach a plusieurs équipes, afficher sous le titre « Pour {team.name} ».
- [ ] EF-06 du cahier : ajouter « Les écrans liés à une équipe affichent l'équipe et permettent d'en changer sur place ».

**Points de test**
- `switchTeamAction` : équipe à moi, cookie `lucidd-equipe` écrit, aucune redirection ; équipe `t9`, cookie non écrit.
- `TeamSwitcher` : 0 équipe, `null` ; 1 équipe, `fallback` ou `null` ; 2 équipes, un bouton par équipe, `aria-pressed` vrai sur la courante seulement.

## Tâche 2 : un interrupteur de partage ne vise que l'équipe affichée (EF-55, RG-11)

**Fichiers** : modifier `src/app/reglages/page.tsx`, `src/app/reglages/actions.ts`.

**Interface** : `setSharingAction` lit un champ facultatif `teamId`. S'il est présent et différent de l'équipe courante : aucune écriture, `revalidatePath("/reglages")`, retour. S'il est absent : comportement actuel.

- [ ] Page : `fields={{ category, ...(team && { teamId: team.id }) }}` sur chaque `SwitchForm` de partage.
- [ ] Action : ajouter la garde après `getMyTeam`.

**Points de test** : équipe courante `t1`, `teamId=t1` écrit pour `t1` ; `teamId=t2` n'écrit rien ; sans `teamId`, écrit pour `t1`.

## Tâche 3 : calendrier de toutes mes équipes, avec filtre (EF-10, EF-12)

**Fichiers**
- Modifier : `src/lib/attendance.ts`, `src/lib/attendance-data.ts`, `src/app/calendrier/page.tsx`, `src/lib/team.ts`, `docs/cahier-des-charges-fonctionnel.md` (EF-10)
- Modifier : `src/app/calendrier/[sessionId]/page.tsx`, `src/lib/callups-data.ts`

**Interfaces produites**
- `attendance.ts` (pur) :
  - `parseTeamFilter(value: string | string[] | undefined, teamIds: readonly string[]): string | null` : première valeur ; `null` (« Toutes ») si absente ou hors de `teamIds`.
  - `calendarHref(offset: number, teamId: string | null): string` : `"/calendrier"`, `?semaine=1`, `?equipe=t2`, `?semaine=1&equipe=t2` (ordre : semaine puis equipe, `URLSearchParams`).
- `attendance-data.ts` :
  - `type CalendarSession = PlayerSession & { teamName: string; summary: AttendanceSummary }`
  - `getCalendarSessions(teams: readonly { id: string; name: string }[], now: Date, weekOffset?: number): Promise<CalendarSession[]>` : pour chaque équipe, `getWeekSessions` puis `getAttendanceSummaries` (signatures inchangées) ; fusion triée par date croissante.
- `team.ts` :
  - `findMySession(userId: string, sessionId: string): Promise<{ session: PlayerSession; team: Team } | null>` : `teamSession.findFirst` avec `id` et `teamId: { in: <ids de listMyTeams> }`. Ne lit pas le cookie, ne redirige jamais. `session` sans `teamId`. Import de `PlayerSession` en `import type`.

**Page `/calendrier`**
- N'appelle plus `getMyTeam` : `listMyTeams(user.id)`, `parseTeamFilter`, puis `getCalendarSessions(équipes filtrées ou toutes)`.
- 2 équipes ou plus : sous la barre des semaines, `<nav aria-label="Filtrer par équipe">` avec des liens « Toutes » puis un par équipe, même style que les pastilles de la tâche 1, `aria-current="true"` sur l'actif, `href={calendarHref(offset, id)}`.
- Les flèches de semaine utilisent `calendarHref(cible, filtre)`.
- 2 équipes ou plus : nom de l'équipe sur chaque séance, une ligne sous le titre dans la carte (`text-xs font-semibold`), même quand le filtre est actif.
- « Pas encore d'équipe » quand `teams.length === 0`.

**Fiche `/calendrier/[sessionId]`**
- `findMySession` remplace `getMySession` et `getMyTeam` ; `null` : `notFound()`. Les présences viennent de `getAttendanceSummaries(team.id, …)` de l'équipe de la séance.
- 2 équipes ou plus : nom de l'équipe au-dessus du `h1`.

**Réponse et convocation**
- `saveAttendance` (EF-11, RG-21) : `findMySession` remplace `getMySession`. Sans cela, les boutons Présent/Absent d'une autre équipe ne font rien.
- `getMyCallup` (EF-22, RG-23) : même signature ; l'équipe vient de `findMySession`. Le reste du `where` ne change pas (`playerId: userId`, convocations publiées).
- `getMySession` et le ressenti ne changent pas (question 2).

- [ ] Fonctions pures, `findMySession`, `getCalendarSessions`.
- [ ] Les deux pages, `saveAttendance`, `getMyCallup`, mocks existants.
- [ ] EF-10 du cahier : « Les séances de toutes mes équipes, avec un filtre par équipe (« Toutes » par défaut) ».

**Points de test**
- `parseTeamFilter` : `undefined`, `"t9"`, `""` donnent `null` ; `"t2"` et `["t2","t9"]` donnent `"t2"` avec `teamIds = ["t1","t2"]`.
- `calendarHref` : les 4 formes ci-dessus, et `(-1, null)` donne `/calendrier?semaine=-1`.
- `getCalendarSessions` : séances de `t1` et `t2` triées par date avec le bon `teamName` et le décompte de leur propre effectif ; aucune séance de `t3`.
- `answerAttendanceAction` : joueur de `t1` et `t2`, cookie `t1`, séance future de `t2`, écrite ; séance de `t3`, rien.
- `getMyCallup` : match de `t2` avec cookie `t1`, sa ligne seulement ; match de `t3` ou non publié, `null`.
- `findMySession` : plusieurs équipes sans cookie, aucune redirection.

## Tâche 4 : écrans coach d'un match, quelle que soit l'équipe courante (EF-20 à EF-22, EF-30, EF-31, EF-40 à EF-42, EF-57)

**Fichiers**
- Modifier : `src/lib/team.ts`
- Modifier : `src/app/convocations/[sessionId]/page.tsx`, `src/app/convocations/actions.ts`
- Modifier : `src/app/saisie/[sessionId]/page.tsx`, `src/app/saisie/[sessionId]/avis/page.tsx`, `src/app/saisie/actions.ts`, `src/app/saisie/[sessionId]/entry-client.tsx`
- Modifier : `src/app/video/[sessionId]/page.tsx`, `src/app/video/actions.ts`, `src/app/video/[sessionId]/fichier/route.ts`

**Interface**
- Consomme `findMySession` (tâche 3).
- Produit `getCoachSessionTeam(sessionId: string): Promise<{ user: SessionUser; team: Team | null }>` : `requireRole("COACH")` d'abord, puis `findMySession(user.id, sessionId)?.team ?? null`. L'équipe vient de la séance, jamais d'un champ « équipe » du client.

**Règle** : `requireCoachTeam()` est remplacé par `getCoachSessionTeam(sessionId)` partout où une séance est visée ; ensuite on passe `team.id` aux fonctions de données existantes (signatures inchangées, elles revérifient que le match est de cette équipe).

- [ ] Pages convocations, saisie, avis, vidéo : `team` nul, `notFound()`.
- [ ] Actions `publishCallupsAction`, `addStatActionAction`, `undoLastStatActionAction`, `markEntryDoneAction`, `saveCoachReviewAction`, actions vidéo (`refusal`) : valider l'entrée, puis `getCoachSessionTeam` ; `team` nul, retourner le message actuel « Ce match n'existe pas. » (ou « Demande invalide. » si l'entrée ne passe pas le schéma). Un joueur reste redirigé avant toute lecture ou écriture : appeler `requireRole("COACH")` avant de renvoyer une erreur de validation.
- [ ] `deleteStatActionAction(sessionId: unknown, actionId: unknown)` ; `entry-client.tsx` passe `sessionId`. `deleteStatAction(team.id, actionId)` inchangé.
- [ ] Route vidéo : `user.role === "COACH" ? (await findMySession(user.id, sessionId))?.team : null` ; sinon 404, comme aujourd'hui.
- [ ] Ne pas toucher aux écrans sans séance dans l'URL (santé, gestion, systèmes, groupe) : ils gardent `requireCoachTeam`.

**Points de test**
- `getCoachSessionTeam` : joueur, redirection `/accueil` ; coach de `t1` et `t2` (cookie `t1`), séance de `t2`, équipe `t2` ; séance de `t3`, `null` ; sans cookie, pas de redirection vers `/choisir-equipe`.
- `publishCallupsAction`, `addStatActionAction`, `markEntryDoneAction`, `saveCoachReviewAction` : match de `t2` avec cookie `t1`, réussite ; match de `t3`, erreur et aucune écriture.
- `addStatActionAction` : match de `t2` avec un joueur ou un `statTypeId` de `t1`, refus.
- Envoi vidéo : la clé d'envoi est créée avec le `teamId` du match.
- `GET /video/[sessionId]/fichier` : coach membre, 307 ; coach non membre ou joueur, 404 et `getDownloadUrl` non appelée.

## Vérification finale

- [ ] `npm run lint`, `npm run typecheck`, `npx vitest run`, `npm run build` : tout passe.
- [ ] À la main, en local, avec une équipe : écrans identiques à avant. Avec deux équipes (question 6) : sélecteur sur chaque écran, filtre du calendrier, réponse de présence et saisie sur un match de l'équipe non courante.

Hors périmètre : création de séances par le coach, accueil multi-équipes, ressenti multi-équipes, `/stats/match/[sessionId]` (lié seulement depuis les stats de l'équipe courante), `/equipe` et `/equipe/gestion` (leur titre dit déjà l'équipe).
