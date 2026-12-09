# Stockage de fichiers et systèmes de jeu : plan d'implémentation (tranche 10)

**Objectif** : un module de stockage de fichiers réutilisable (URL signées de courte durée, envoi direct du navigateur) et, par-dessus, les systèmes de jeu : le coach ajoute un schéma (PNG, JPG ou PDF) avec un titre, toute l'équipe le voit et l'ouvre en plein écran.

**Architecture** : un module `storage.ts` avec **deux pilotes derrière la même interface**. Pilote `s3` (OVHcloud Object Storage, URL signées par le SDK AWS) et pilote `local` (repli prévu par la question 1 du plan principal : fichiers sur un volume Docker, URL signées maison par HMAC, servies par un Route Handler). Le pilote est choisi par l'environnement : **sans identifiants S3, c'est `local`**, donc rien ne bloque le dev, les tests ni la démo. Les règles (types, tailles, forme des clés) sont dans un fichier pur, sans `server-only`, partagé avec le client. Le contrôle d'accès à la lecture se fait dans l'appli (Route Handler `/systemes/[id]/fichier`), qui redirige vers l'URL signée : l'URL signée n'est générée qu'après vérification de l'équipe.

**Stack** : Next.js 16.5 (`cacheComponents`), Prisma 7, Zod, Vitest, `@aws-sdk/client-s3` + `@aws-sdk/s3-request-presigner`, `node:crypto`, `node:fs`.

**Spec** : [plan principal, tranche 10](2026-12-09-prototype-lucidd.md) ; EF-64, EF-65, ENF-05 du [cahier des charges](../cahier-des-charges-fonctionnel.md) ; EF-41 et EF-53 pour ce que le module doit servir ensuite (tranches 11 et 12) ; [AGENTS.md](../../AGENTS.md) (« Vidéo et fichiers »).

**Branche** : `feat/stockage-systemes` depuis `main` à jour. Commits `type : description (EF-xx)`, rebase puis `--ff-only`. Lint, types, tests et build doivent passer (le push sur `main` déploie).

## Questions à valider (réponse par défaut appliquée tant que rien n'est dit)

1. **Bucket OVH prêt à temps ?** Défaut : le code gère les deux pilotes. Sans `S3_*` renseignés, la démo tourne en pilote `local` (volume Docker). Si le bucket, les clés et le CORS sont prêts avant mercredi 20 h, il suffit d'ajouter les 5 secrets GitHub `S3_*` : aucun changement de code. Le pilote `local` reste dans le code pour le dev et les tests.
2. **Le coach peut-il supprimer ou remplacer un système ?** Défaut : **non** cette semaine (EF-64 ne le demande pas ; le reseed remet la démo à zéro). Ajouter seulement si un testeur coach en a besoin.
3. **Entrée « Systèmes » du joueur** : défaut = **carte sur l'accueil**, pas dans la barre du bas (la barre joueur a déjà 6 entrées, le maximum fixé par `bottom-nav.test.ts`). Le coach l'a dans la barre. À confirmer avec la maquette.
4. **Écart relevé, hors tranche** : `deploy/docker-compose.prod.yml` fixe encore `AUTH_MODE: better-auth`, alors que la tranche 13 attend « `AUTH_MODE` non défini en production » (mode profil). Tant que ce n'est pas corrigé, la démo demande une connexion. Ce plan n'y touche pas ; à traiter en tranche 13 (ou avant le merge ici, c'est une ligne).

## Décisions tranchées dans ce plan

| Sujet | Décision |
|---|---|
| **Test et exécution sans identifiants OVH** | Pilote `local` par défaut dès que les 5 variables `S3_*` ne sont pas toutes renseignées. Fichiers dans `STORAGE_LOCAL_DIR` (défaut `./.data/fichiers`, ignoré par git et par Docker ; en production `/data/fichiers`, volume nommé). URLs `/api/fichiers/<clé>?exp=…&sig=…` (HMAC-SHA256 de `méthode`, clé, `exp`), même durée de vie (5 min) que les URL S3. Les tests unitaires ne touchent jamais le réseau : la signature S3 est locale (calcul hors ligne), le pilote `local` écrit dans un dossier temporaire. Un essai réel contre le bucket est **manuel** (checklist de la tâche 10.3), pas en CI. |
| **Variables d'environnement** | `S3_ENDPOINT`, `S3_REGION`, `S3_BUCKET`, `S3_ACCESS_KEY`, `S3_SECRET_KEY` (toutes vides = pilote `local`) ; `STORAGE_DRIVER` (optionnelle, `s3` ou `local`, force le choix) ; `STORAGE_LOCAL_DIR` (optionnelle) ; `STORAGE_SIGNING_SECRET` (optionnelle, pilote `local` : à défaut `BETTER_AUTH_SECRET`, déjà présent en production ; hors production sans aucun des deux, une valeur de développement fixe ; en production sans secret, erreur au premier usage). |
| **Types et taille (systèmes)** | `image/png`, `image/jpeg`, `application/pdf`. **10 Mo maximum.** Pas de SVG (script embarqué), pas de WebP ni de HEIC (EF-64 dit PNG, JPG, PDF). Le champ de fichier porte `accept="image/png,image/jpeg,application/pdf"` : sur iPhone, Safari convertit alors la photo HEIC en JPEG. Taille vérifiée côté client (confort), côté serveur avant de signer, et **imposée par la signature** (S3 : `Content-Length` signé ; local : flux coupé au-delà du maximum). |
| **Accès à l'URL signée** | Envoi : coach de l'équipe seulement, l'équipe vient du profil côté serveur, jamais du client ; la clé est générée par le serveur. Lecture : jamais d'URL signée dans une page ou une liste ; `<img>` et liens pointent vers `/systemes/[id]/fichier`, un Route Handler qui contrôle la session et l'équipe (404 sinon), puis redirige (307, `Cache-Control: private, no-store`) vers l'URL signée de 5 minutes. Aucune `fileKey` envoyée à un composant. Le pilote `local` vérifie la signature et l'expiration, pas la session : même modèle que S3 (l'URL est la capacité, valable 5 minutes). |
| **Navigation** | Coach : entrée « Systèmes » (`/systemes`) ajoutée à la barre du bas, ce qui fait 6 entrées (le maximum du test). Joueur : carte « Systèmes de jeu » sur l'accueil, avec `/systemes` accessible aussi à lui en lecture. |
| **Ce que le module expose aux tranches 11 et 12** | Voir « Interfaces du module » ci-dessous. Les tranches 11 (voix) et 12 (vidéo) **n'ajoutent aucun code de stockage** : elles appellent `createUploadUrl`, `getDownloadUrl`, `deleteFile`, `keyBelongsTo`, et le client `uploadFile`. |

## Lectures Next.js obligatoires (dans `node_modules/next/dist/docs/app/`)

- `getting-started/route-handlers.md` : les `GET` s'exécutent à la requête avec `cacheComponents` mais peuvent être prérendus s'ils n'accèdent à rien d'incertain ; **appeler `await connection()`** (comme `src/app/api/health/route.ts`) dans les handlers qui lisent session ou disque. `params` est asynchrone : `const { key } = await ctx.params`.
- `api-reference/file-conventions/route.md` : signature des handlers, segment `[...key]`.
- `api-reference/functions/redirect.md` et `NextResponse.redirect` : redirection depuis un Route Handler.
- `getting-started/mutating-data.md`, `api-reference/config/next-config-js/serverActions.md` : les Server Actions sont limitées à 1 Mo de corps, raison pour laquelle le fichier ne passe jamais par elles (elles ne reçoivent que le type et la taille).
- `getting-started/proxy.md` : ajouter `/systemes/:path*` au `matcher` ; `/api/fichiers/*` n'y est pas (la signature fait foi, pas le cookie).
- `guides/data-security.md` : autorisation dans la couche données.

## Cartographie des fichiers

| Fichier | Rôle |
|---|---|
| Créer `src/lib/storage-rules.ts` | Règles pures, **sans `server-only`** : genres de fichier, types, tailles, forme des clés. Importé par le serveur et par le client. |
| Créer `src/lib/storage-rules.test.ts` | Tests des règles. |
| Créer `src/lib/storage.ts` | `server-only`. Choix du pilote, URL d'envoi et de lecture, suppression. Pilote S3 inclus. |
| Créer `src/lib/storage.test.ts` | Tests du choix du pilote, des URL S3 (hors ligne) et des URL locales. |
| Créer `src/lib/storage-local.ts` | `server-only`. Signature HMAC, écriture en flux plafonné, lecture avec `Range`, suppression sur disque. |
| Créer `src/lib/storage-local.test.ts` | Tests dans un dossier temporaire. |
| Créer `src/app/api/fichiers/[...key]/route.ts` | `PUT` et `GET` du pilote `local`. 404 si le pilote n'est pas `local`. |
| Créer `src/lib/upload-client.ts` | Client (sans `server-only`) : `uploadFile` par `XMLHttpRequest`, avec progression. |
| Créer `src/lib/play-systems.ts` | Pur : validation du titre, messages d'erreur. |
| Créer `src/lib/play-systems-data.ts` | `server-only` : lecture et création, toujours filtrées par équipe. |
| Créer `src/app/systemes/actions.ts` | `requestPlaySystemUploadAction`, `createPlaySystemAction` (coach). |
| Créer `src/app/systemes/layout.tsx` | Même `viewport` que `src/app/groupe/layout.tsx`. |
| Créer `src/app/systemes/page.tsx` | Liste (coach et joueur). |
| Créer `src/app/systemes/nouveau/page.tsx` et `play-system-form.tsx` | Formulaire d'ajout (coach), client. |
| Créer `src/app/systemes/[id]/page.tsx` | Plein écran. |
| Créer `src/app/systemes/[id]/fichier/route.ts` | Contrôle d'accès puis redirection vers l'URL signée. |
| Créer `public/demo/systeme-1.png`, `systeme-2.png`, `systeme-3.pdf` | Schémas fictifs, 200 Ko maximum chacun. |
| Modifier `src/lib/demo-data.ts`, `prisma/seed.ts` | `PlaySystem` du seed. |
| Modifier `src/components/bottom-nav.tsx`, `bottom-nav-links.tsx`, `bottom-nav.test.ts` | Entrée coach « Systèmes ». |
| Modifier `src/app/accueil/page.tsx` | Carte « Systèmes de jeu » (joueur ; le coach l'a dans la barre). |
| Modifier `src/proxy.ts` | `matcher` : ajouter `/systemes/:path*`. |
| Modifier `package.json` | Dépendances `@aws-sdk/client-s3`, `@aws-sdk/s3-request-presigner`. |
| Modifier `.env.example`, `.gitignore`, `deploy/Dockerfile.dockerignore`, `deploy/Dockerfile`, `deploy/docker-compose.prod.yml`, `deploy/env.prod.example`, `.github/workflows/deploy.yml`, `deploy/README.md` | Variables, volume, droits, CORS. |
| Modifier `docs/plans/2026-12-09-prototype-lucidd.md` (tranche 10) | Renvoyer vers ce plan, signaler le nom de branche `feat/stockage-systemes`. |

## Interfaces du module (ce que les tranches 11 et 12 réutilisent)

`src/lib/storage-rules.ts` (client et serveur) :

```ts
export type FileKind = "systeme" | "voix" | "video";
export type UploadTarget = { key: string; url: string; method: "PUT"; headers: Record<string, string> };
export function normalizeContentType(contentType: string): string;          // "audio/webm;codecs=opus" -> "audio/webm", minuscules
export function isAllowedContentType(kind: FileKind, contentType: string): boolean;
export function maxBytes(kind: FileKind): number;                            // systeme 10 Mo, voix 2 Mo, video 500 Mo (1 Mo = 1024*1024)
export function isAllowedSize(kind: FileKind, size: number): boolean;        // entier, > 0, <= maxBytes
export function extensionFor(kind: FileKind, contentType: string): string | null;
export function contentTypeForKey(key: string): string | null;              // d'après l'extension de la clé
export function keyBelongsTo(kind: FileKind, teamId: string, key: string): boolean; // ^<kind>/<teamId>/<uuid>.<ext autorisée>$
export function isDemoKey(key: string): boolean;                             // ^demo/[A-Za-z0-9._-]+$ sans ".."
```

Types par genre (sert aux tranches 11 et 12) : `systeme` : png, jpeg, pdf ; `voix` : `audio/webm`, `audio/mp4`, `audio/mpeg` ; `video` : `video/mp4`, `video/quicktime`. Extensions : `png`, `jpg`, `pdf`, `webm`, `m4a` (pour `audio/mp4`), `mp3`, `mp4`, `mov`.

`src/lib/storage.ts` (`server-only`) :

```ts
export const SIGNED_URL_TTL_SECONDS = 300;
export function getStorageDriver(env?: Record<string, string | undefined>): "s3" | "local";
export async function createUploadUrl(opts: { kind: FileKind; teamId: string; contentType: string; size: number }): Promise<UploadTarget>;
export async function getDownloadUrl(key: string): Promise<string>;
export async function deleteFile(key: string): Promise<void>;                // sans effet pour une clé demo/
```

`createUploadUrl` lève une erreur si le type ou la taille sont refusés (les actions vérifient avant et renvoient un message propre). Elle **ajoute `size`** à la signature du plan principal : c'est ce qui permet de signer la longueur. Le client doit envoyer exactement `target.headers` (le `Content-Type` normalisé en fait partie).

`src/lib/upload-client.ts` (client) : `uploadFile(target: UploadTarget, file: Blob, onProgress?: (percent: number) => void): Promise<void>`, rejette si le statut n'est pas 2xx.

Motif d'usage des tranches 11 et 12 : une action serveur contrôle les droits et appelle `createUploadUrl` ; le client appelle `uploadFile` ; une seconde action vérifie `keyBelongsTo(kind, team.id, key)` et enregistre la clé ; la lecture passe par un Route Handler qui contrôle les droits puis redirige vers `getDownloadUrl(key)`, comme `/systemes/[id]/fichier`.

## Contrôles RGPD et règles produit

- **Pas de donnée de santé ici.** Les systèmes de jeu sont du volet « Équipe » (donnée personnelle, visible dans l'équipe). Aucun lien avec le schéma `mental`. Les noms de fichiers d'origine ne sont **pas conservés** : la clé est `systeme/<teamId>/<uuid>.<ext>` (pas de nom de personne dans le stockage).
- **Rien dans les logs ni les URL** : aucune clé, aucune URL signée, aucun corps de requête n'est journalisé. Pas de `console.log` dans le module ni les handlers. Messages d'erreur génériques.
- **Filtrage côté serveur (ENF-05)** : l'équipe du coach vient de `requireCoachTeam()`, jamais du formulaire ; la clé vient du serveur et est revérifiée à l'enregistrement ; la lecture est limitée aux membres de l'équipe propriétaire ; autre équipe = 404.
- **URL signées courtes (ENF-05)** : 300 secondes en lecture comme en envoi. Bucket privé (aucun ACL public), CORS limité à l'origine de l'appli.
- **Envoi direct, jamais à travers une Server Action** : seuls le type et la taille passent par le serveur Next. Le pilote `local` reçoit le flux dans un Route Handler : c'est un repli de démo et de développement, pas l'architecture cible.
- **Vidéos et notes vocales (tranches 11 et 12)** : le module ne choisit pas qui lit. Chaque tranche écrit son propre contrôle (coach seul pour la vidéo ; joueur, et coach seulement si « Commentaires » est partagé, pour la voix) avant d'appeler `getDownloadUrl`. Un joueur ne reçoit jamais de `fileKey` d'une vidéo.
- **Données fictives uniquement** (ENF-07) : le VPS de démo n'est pas HDS. Les fichiers de démo sont des schémas inventés.
- **Textes** : tutoiement, ton de l'entraînement, aucun mot médical, phrases courtes. Aucun texte n'évoque un état mental ou de santé (un système de jeu est un schéma tactique).

## Review Focus

1. **Un joueur appelle directement `createPlaySystemAction` ou `requestPlaySystemUploadAction`**, ou ouvre `/systemes/nouveau` : refus (redirection ou erreur), rien n'est écrit, aucune URL signée n'est émise. Test en 10.4.
2. **Un joueur ou un coach d'une autre équipe demande `/systemes/<id>/fichier` d'un système qui existe ailleurs** : 404, pas 403 (on ne confirme pas l'existence), aucune URL. Test en 10.4 (couche données) et 10.5 (route).
3. **Pilote `local` : URL modifiée, expirée, mauvaise méthode, clé avec `..` ou hors des trois dossiers** : 403 ou 404, rien n'est lu ni écrit hors du dossier de stockage. Test en 10.3.
4. **Fichier vide, trop lourd (10 Mo + 1 octet), type inconnu (`image/svg+xml`, `text/html`)**, type avec paramètre (`audio/webm;codecs=opus` pour la tranche 11) : refus avec un message clair en français, ou accepté une fois normalisé. Test en 10.1, 10.2, 10.3, 10.4.
5. **Le SDK S3 recent ajoute des sommes de contrôle (`x-amz-checksum-*`) aux URL signées**, ce que le navigateur ne sait pas envoyer et qu'OVH peut refuser : l'URL signée ne doit pas en contenir. Test en 10.2.
6. **Équipe sans aucun système** : état vide « Pas encore de système de jeu. » (et pour le coach, le bouton d'ajout). Utilisateur sans équipe : pas de crash. Test en 10.5.

---

## Tâche 10.1 : règles du stockage (pures)

**Exigences** : EF-64 (types), EF-41 et EF-53 (types vidéo et voix pour plus tard), ENF-05.

**Fichiers** : créer `src/lib/storage-rules.ts`, `src/lib/storage-rules.test.ts`.

**Interfaces** : produit tout le bloc `storage-rules.ts` de la section « Interfaces du module ». Ne consomme rien.

- [ ] **Étape 1 : écrire les tests** dans `src/lib/storage-rules.test.ts` (voir points de test).
- [ ] **Étape 2 : lancer** `npx vitest run src/lib/storage-rules.test.ts`, vérifier l'échec (module absent).
- [ ] **Étape 3 : implémenter** `storage-rules.ts` : une table `FILE_RULES: Record<FileKind, { types: Record<string, string>; maxBytes: number }>` (type MIME vers extension) dont tout le reste découle. `keyBelongsTo` utilise une expression régulière construite avec le `teamId` échappé et l'UUID v4 en minuscules. `contentTypeForKey` renvoie `null` pour une extension inconnue ou une clé qui ne commence pas par un genre connu.
- [ ] **Étape 4 : relancer**, tout passe.

**Points de test** (`storage-rules.test.ts`) :
- `isAllowedContentType("systeme", "application/pdf")` vrai ; `("systeme", "image/png")` vrai ; `("systeme", "image/jpeg")` vrai ; `("systeme", "image/svg+xml")` faux ; `("systeme", "video/mp4")` faux ; `("voix", "audio/webm")` vrai ; `("video", "video/quicktime")` vrai ; `("video", "video/x-msvideo")` faux.
- `normalizeContentType("Audio/WebM; codecs=opus")` = `"audio/webm"` ; `isAllowedContentType("voix", "audio/webm;codecs=opus")` vrai.
- `maxBytes("systeme")` = `10 * 1024 * 1024` ; `isAllowedSize("systeme", 10 * 1024 * 1024)` vrai ; `10 * 1024 * 1024 + 1` faux ; `0` faux ; `-1` faux ; `1.5` faux ; `NaN` faux. `maxBytes("voix")` = 2 Mo ; `maxBytes("video")` = 500 Mo.
- `extensionFor("systeme", "image/jpeg")` = `"jpg"` ; `extensionFor("voix", "audio/mp4")` = `"m4a"` ; `extensionFor("systeme", "video/mp4")` = `null`.
- `keyBelongsTo("systeme", "t1", "systeme/t1/<uuid>.png")` vrai ; avec `t2` faux ; `"systeme/t1/../t2/<uuid>.png"` faux ; `"video/t1/<uuid>.mp4"` pour le genre `systeme` faux ; extension `.exe` faux ; `"systeme/t1/<uuid>.mp4"` pour `systeme` faux (extension non autorisée pour ce genre) ; chaîne vide faux.
- `contentTypeForKey("voix/t1/<uuid>.m4a")` = `"audio/mp4"` ; `contentTypeForKey("demo/systeme-1.png")` = `"image/png"` ; `contentTypeForKey("x/y.exe")` = `null`.
- `isDemoKey("demo/systeme-1.png")` vrai ; `"demo/../.env"` faux ; `"demo/a/b.png"` faux ; `"systeme/t1/x.png"` faux.

---

## Tâche 10.2 : module de stockage serveur, pilote S3 et variables d'environnement

**Exigences** : ENF-05 (stockage privé, URL signées courtes), AGENTS.md (envoi direct du navigateur).

**Fichiers** : créer `src/lib/storage.ts`, `src/lib/storage.test.ts` ; modifier `package.json` (deux dépendances), `.env.example`, `deploy/env.prod.example`.

**Interfaces** : consomme `storage-rules.ts` (tâche 10.1). Produit `getStorageDriver`, `createUploadUrl`, `getDownloadUrl`, `deleteFile`, `SIGNED_URL_TTL_SECONDS` (voir « Interfaces du module »). Les fonctions du pilote `local` viennent de la tâche 10.3 : en 10.2, la branche `local` est écrite contre `signLocalUrl(method: "PUT" | "GET", key: string, now?: Date): string` et `deleteLocalFile(key: string): Promise<void>`, que 10.3 fournit dans `storage-local.ts`. **Ordre conseillé** : écrire 10.3 (fichier `storage-local.ts` seul) avant de brancher `local` dans `storage.ts`, ou laisser `local` lever « pas encore branché » jusqu'à la fin de 10.3.

- [ ] **Étape 1 : écrire les tests** de `storage.test.ts` (voir points de test). Les variables d'environnement sont posées avec `vi.stubEnv` ; `vi.mock("server-only", () => ({}))`.
- [ ] **Étape 2 : lancer** `npx vitest run src/lib/storage.test.ts`, échec attendu.
- [ ] **Étape 3 : `npm install @aws-sdk/client-s3 @aws-sdk/s3-request-presigner`.**
- [ ] **Étape 4 : implémenter `getStorageDriver(env = process.env): "s3" | "local"`** : `STORAGE_DRIVER` vaut `s3` ou `local` s'il est défini ; sinon `s3` seulement si les cinq `S3_*` sont non vides, sinon `local`. Une valeur `STORAGE_DRIVER` inconnue est une erreur.
- [ ] **Étape 5 : implémenter `createUploadUrl`** : refuse (erreur) si `!isAllowedContentType` ou `!isAllowedSize` ; la clé est `${kind}/${teamId}/${randomUUID()}.${extensionFor(...)}`, jamais fournie par l'appelant ; renvoie `{ key, url, method: "PUT", headers: { "Content-Type": <normalisé> } }`. Pilote S3 : `getSignedUrl(client, new PutObjectCommand({ Bucket, Key, ContentType, ContentLength: size }), { expiresIn: 300 })`. Client S3 : `new S3Client({ endpoint, region, credentials, forcePathStyle: true, requestChecksumCalculation: "WHEN_REQUIRED", responseChecksumValidation: "WHEN_REQUIRED" })` (sans cela le SDK glisse des `x-amz-checksum-*` dans l'URL). Le client est créé une fois, à la demande (pas à l'import, pour que les tests puissent changer l'environnement). Pilote local : `url = signLocalUrl("PUT", key)`.
- [ ] **Étape 6 : implémenter `getDownloadUrl(key)`** : `isDemoKey(key)` donne `"/" + key` (fichier statique de `public/`, sans appel réseau) ; une clé qui ne ressemble à rien de connu (ni `demo/`, ni `<kind>/<segment>/<uuid>.<ext>`) lève une erreur ; sinon S3 `GetObjectCommand` signée 300 s, ou `signLocalUrl("GET", key)`.
- [ ] **Étape 7 : implémenter `deleteFile(key)`** : sans effet pour une clé `demo/` ; S3 `DeleteObjectCommand` ; local `deleteLocalFile`. Ne lève pas si l'objet n'existe plus.
- [ ] **Étape 8 : variables.** Ajouter à `.env.example` un bloc commenté : les 5 `S3_*` vides avec la mention « vides = les fichiers vont dans `.data/fichiers` en local », `STORAGE_DRIVER` et `STORAGE_LOCAL_DIR` en commentaire. Ajouter à `deploy/env.prod.example` les 5 `S3_*` (optionnels, vides = volume du VPS). Valeurs attendues : `S3_ENDPOINT=https://s3.<région>.io.cloud.ovh.net`, `S3_REGION=<région en minuscules, ex. gra>`, `S3_BUCKET=<nom du bucket>`.
- [ ] **Étape 9 : relancer les tests**, tout passe.

**Points de test** (`storage.test.ts`) :
- `getStorageDriver({})` = `"local"` ; avec les 5 `S3_*` renseignés = `"s3"` ; avec 4 sur 5 = `"local"` ; `{ STORAGE_DRIVER: "local", ...5 S3_* }` = `"local"` ; `{ STORAGE_DRIVER: "ftp" }` lève.
- Pilote `s3` avec de fausses clés (`S3_ENDPOINT=https://s3.gra.io.cloud.ovh.net`, bucket `lucidd-test`) : `createUploadUrl({ kind: "systeme", teamId: "t1", contentType: "application/pdf", size: 1000 })` renvoie une `key` qui valide `keyBelongsTo("systeme", "t1", key)`, une `url` qui contient `X-Amz-Expires=300` et `X-Amz-Signature`, ne contient **aucun** `x-amz-checksum` ni `x-amz-sdk-checksum-algorithm` (insensible à la casse), et `headers` égal `{ "Content-Type": "application/pdf" }`. Aucun appel réseau (le test ne simule pas `fetch` ; il échouerait sinon).
- La clé ne contient ni le nom du bucket ni un segment fourni par l'appelant : avec `teamId: "t1"`, deux appels donnent deux clés différentes.
- `createUploadUrl` refuse : `contentType: "image/svg+xml"` ; `size: 10 * 1024 * 1024 + 1` pour `systeme` ; `size: 0` ; `kind: "voix"` avec `video/mp4`.
- `createUploadUrl({ kind: "voix", ..., contentType: "audio/webm;codecs=opus", size: 5000 })` accepté, `headers["Content-Type"]` = `"audio/webm"`, clé en `.webm`.
- `getDownloadUrl("demo/systeme-1.png")` = `"/demo/systeme-1.png"` (sans signature, sans réseau). `getDownloadUrl("demo/../x")` lève. `getDownloadUrl("n-importe-quoi")` lève.
- Pilote `s3` : `getDownloadUrl("systeme/t1/<uuid>.png")` contient `X-Amz-Expires=300` et `lucidd-test`.
- Pilote `local` : `createUploadUrl` renvoie une `url` qui commence par `/api/fichiers/systeme/t1/` et contient `exp=` et `sig=`.
- `deleteFile("demo/systeme-1.png")` ne lève pas et ne touche à rien.

---

## Tâche 10.3 : pilote local (repli), Route Handler `/api/fichiers`, volume Docker

**Exigences** : question 1 du plan principal (repli), ENF-05. Prépare EF-41 (la lecture gère `Range`, indispensable à Safari pour la vidéo de la tranche 12).

**Fichiers** : créer `src/lib/storage-local.ts`, `src/lib/storage-local.test.ts`, `src/app/api/fichiers/[...key]/route.ts` ; modifier `.gitignore` (`/.data/`), `deploy/Dockerfile.dockerignore` (`.data`), `deploy/Dockerfile`, `deploy/docker-compose.prod.yml`, `.github/workflows/deploy.yml`, `deploy/README.md`.

**Interfaces** : consomme `storage-rules.ts` (10.1). Produit, dans `storage-local.ts` (`server-only`) :

```ts
export function signLocalUrl(method: "PUT" | "GET", key: string, now?: Date): string;      // "/api/fichiers/<key>?exp=<secondes>&sig=<hex>", exp = now + 300 s
export function verifyLocalUrl(method: "PUT" | "GET", key: string, exp: string | null, sig: string | null, now?: Date): boolean; // comparaison en temps constant
export function resolveLocalPath(key: string): string | null;                               // null si la clé n'a pas la forme <genre>/<segment>/<uuid>.<ext> ou sort du dossier
export async function writeLocalFile(key: string, body: ReadableStream<Uint8Array>, maxBytes: number): Promise<"ok" | "trop-gros">; // supprime le fichier partiel en cas de dépassement
export async function openLocalFile(key: string, range?: { start: number; end: number }): Promise<{ stream: ReadableStream; size: number } | null>;
export function parseRange(header: string | null, size: number): { start: number; end: number } | "invalide" | null; // une seule plage "bytes=a-b", "bytes=a-", "bytes=-n"
export async function deleteLocalFile(key: string): Promise<void>;
```

Le secret de signature : `STORAGE_SIGNING_SECRET`, sinon `BETTER_AUTH_SECRET`, sinon (hors production) une constante de développement ; en production sans secret, `signLocalUrl` lève.

- [ ] **Étape 1 : écrire les tests** de `storage-local.test.ts` (voir points de test). `STORAGE_LOCAL_DIR` pointe vers un dossier créé avec `fs.mkdtemp` dans `os.tmpdir()`, supprimé en `afterAll`.
- [ ] **Étape 2 : lancer, échec attendu.**
- [ ] **Étape 3 : implémenter `storage-local.ts`.** Signature : HMAC-SHA256 hex de `` `${method}\n${key}\n${exp}` ``. `writeLocalFile` crée les dossiers, écrit en flux (`Readable.fromWeb` + `pipeline`) avec un compteur d'octets qui interrompt au-delà de `maxBytes` ; écrit dans un fichier temporaire puis le renomme à la fin (jamais de fichier partiel lisible).
- [ ] **Étape 4 : écrire le Route Handler** `src/app/api/fichiers/[...key]/route.ts` (Runtime Node) : `await connection()` ; `const { key: parts } = await ctx.params` ; `key = parts.join("/")` ; 404 si `getStorageDriver() !== "local"` ou si `resolveLocalPath(key)` est `null` ; 403 si `verifyLocalUrl` échoue (signature, expiration, méthode). `PUT` : 400 si le `Content-Type` normalisé de la requête diffère de `contentTypeForKey(key)` ; 413 si `Content-Length` dépasse `maxBytes(genre de la clé)` ou si `writeLocalFile` renvoie `"trop-gros"` ; 200 sans corps sinon (comme S3). `GET` : 404 si absent ; réponse `200` ou `206` (avec `Range` valide, `Content-Range`, `Accept-Ranges: bytes`), `416` si `Range` invalide ; en-têtes `Content-Type` (d'après la clé), `Content-Length`, `X-Content-Type-Options: nosniff`, `Cache-Control: private, no-store`, `Content-Disposition: inline`. Aucun `console.*`.
- [ ] **Étape 5 : déploiement du repli.**
  - `deploy/Dockerfile` (stage `runner`, avant `USER node`) : `RUN mkdir -p /data/fichiers && chown node:node /data/fichiers` (un volume nommé monté sur un dossier existant reprend ses droits).
  - `deploy/docker-compose.prod.yml` : service `app`, ajouter `volumes: [files:/data/fichiers]`, et dans `environment` : `STORAGE_LOCAL_DIR: /data/fichiers`, `S3_ENDPOINT: ${S3_ENDPOINT:-}`, `S3_REGION: ${S3_REGION:-}`, `S3_BUCKET: ${S3_BUCKET:-}`, `S3_ACCESS_KEY: ${S3_ACCESS_KEY:-}`, `S3_SECRET_KEY: ${S3_SECRET_KEY:-}` (valeurs vides acceptées, donc pas de `:?`) ; déclarer `files:` dans `volumes:` en bas.
  - `.github/workflows/deploy.yml`, étape « Copier la configuration sur le VPS » : lire `S3_ENDPOINT`, `S3_REGION`, `S3_BUCKET` depuis `vars.*` et `S3_ACCESS_KEY`, `S3_SECRET_KEY` depuis `secrets.*`, et les écrire dans `prod.env`. **Ne pas** les ajouter à la liste de l'étape « Vérifier la configuration » : leur absence = pilote `local`.
  - `deploy/README.md` : section « Fichiers » : (1) tant que les `S3_*` sont vides, les fichiers vivent dans le volume `files` du VPS (perdus si le volume est supprimé : acceptable, données fictives) ; (2) pour passer à OVH : créer le bucket privé dans une région UE, un utilisateur S3 avec droits sur ce bucket seulement, renseigner `S3_ENDPOINT`, `S3_REGION`, `S3_BUCKET` en variables et `S3_ACCESS_KEY`, `S3_SECRET_KEY` en secrets de l'environnement `production` (`gh secret set S3_ACCESS_KEY --env production`), puis relancer le déploiement ; (3) **CORS du bucket**, obligatoire car le navigateur envoie directement : origines `https://<DOMAIN>` et `http://localhost:3000`, méthodes `PUT` et `GET`, en-têtes autorisés `Content-Type`, `MaxAgeSeconds` 3000, appliqué avec `aws s3api put-bucket-cors --endpoint-url <S3_ENDPOINT> --bucket <bucket> --cors-configuration file://cors.json` ; (4) checklist d'essai manuel : envoyer un PNG depuis `/systemes/nouveau`, vérifier qu'il s'affiche, vérifier que l'URL brute du bucket sans signature répond 403, vérifier qu'une URL signée expire après 5 minutes.
- [ ] **Étape 6 : relancer les tests**, puis `npm run lint && npm run typecheck`.

**Points de test** (`storage-local.test.ts`, tests purs ou dans le dossier temporaire ; le Route Handler est testé en l'appelant directement avec des `Request` construites) :
- `signLocalUrl("PUT", k, now)` puis `verifyLocalUrl("PUT", k, exp, sig, now)` vrai ; à `now + 299 s` vrai ; à `now + 301 s` faux (expiré).
- `verifyLocalUrl("GET", k, exp, sig)` avec la signature d'un `PUT` : faux ; autre clé, même `exp` et `sig` : faux ; `sig` altérée d'un caractère : faux ; `exp` ou `sig` à `null` : faux ; `exp` non numérique : faux.
- `resolveLocalPath("systeme/t1/<uuid>.png")` donne un chemin dans le dossier de stockage ; `"systeme/t1/../../secret.png"`, `"../x"`, `"/etc/passwd"`, `"demo/systeme-1.png"` (les fichiers de démo ne passent jamais par ici), `"autre/t1/<uuid>.png"` : `null`.
- `writeLocalFile` : flux de 100 octets, plafond 100 : `"ok"` ; flux de 101 octets, plafond 100 : `"trop-gros"` et le fichier n'existe pas ; ensuite `openLocalFile` rend `size` = 100 et le même contenu.
- `openLocalFile` d'un fichier absent : `null`. Avec `range { start: 10, end: 19 }` : 10 octets.
- `parseRange("bytes=0-9", 100)` = `{ start: 0, end: 9 }` ; `"bytes=90-"` = `{ start: 90, end: 99 }` ; `"bytes=-10"` = `{ start: 90, end: 99 }` ; `"bytes=0-999"` = `{ start: 0, end: 99 }` ; `"bytes=100-"` = `"invalide"` ; `"bytes=0-9,20-29"` = `"invalide"` ; `null` = `null`.
- Route Handler, `PUT` : URL signée valide + `Content-Type` correct + 100 octets : 200 ; sans signature : 403 ; `Content-Type: application/pdf` pour une clé `.png` : 400 ; corps de plus de 10 Mo pour un `systeme` : 413 et aucun fichier ; clé hors forme : 404 ; pilote `s3` actif : 404.
- Route Handler, `GET` : 200 avec `Content-Type: image/png`, `X-Content-Type-Options: nosniff`, `Cache-Control` contenant `no-store` ; `Range: bytes=0-9` : 206 avec `Content-Range: bytes 0-9/100` ; URL expirée : 403.

---

## Tâche 10.4 : couche données et actions des systèmes de jeu

**Exigences** : EF-64, ENF-05.

**Fichiers** : créer `src/lib/play-systems.ts`, `src/lib/play-systems-data.ts`, `src/app/systemes/actions.ts`, `src/lib/play-systems.test.ts`, `src/lib/play-systems-actions.test.ts` (mêmes mocks que `src/lib/callups-actions.test.ts` : `server-only`, `next/cache`, `next/navigation` qui lève `REDIRECT:<url>`, `@/lib/session`, `@/lib/db` en mémoire).

**Interfaces** :
- Consomme : `requireCoachTeam(): Promise<{ user; team }>` (`src/lib/team.ts`), `getMyTeam`, `requireAccess` (`src/lib/session.ts`), `createUploadUrl`, `keyBelongsTo`, `isAllowedContentType`, `isAllowedSize`, `contentTypeForKey`, `UploadTarget` (10.1 et 10.2).
- Produit, `play-systems.ts` (pur) :
  ```ts
  export const TITLE_MAX = 80;
  export function validatePlaySystemTitle(raw: unknown): { ok: true; title: string } | { ok: false; error: string };   // Zod : texte rogné, 1 à 80 caractères
  ```
- Produit, `play-systems-data.ts` (`server-only`) :
  ```ts
  export type PlaySystemView = { id: string; title: string; contentType: string; createdAt: Date };   // jamais de fileKey
  export async function listPlaySystems(teamId: string): Promise<PlaySystemView[]>;                    // plus récent d'abord
  export async function getPlaySystemFileKey(teamId: string, id: string): Promise<{ key: string; contentType: string } | null>; // null si le système n'est pas de cette équipe
  export async function getPlaySystemView(teamId: string, id: string): Promise<PlaySystemView | null>;
  export async function createPlaySystem(teamId: string, input: { title: string; key: string; contentType: string }): Promise<{ id: string }>;
  ```
  Toutes les requêtes filtrent sur `teamId`.
- Produit, `actions.ts` :
  ```ts
  export type UploadRequestResult = { ok: true; target: UploadTarget } | { ok: false; error: string };
  export async function requestPlaySystemUploadAction(input: { contentType: string; size: number }): Promise<UploadRequestResult>;
  export type CreateResult = { ok: true } | { ok: false; error: string };
  export async function createPlaySystemAction(input: { title: string; key: string; contentType: string }): Promise<CreateResult>;
  ```
  `requestPlaySystemUploadAction` : `requireCoachTeam()`, type refusé donne « Choisis une image PNG ou JPG, ou un PDF. », taille refusée donne « Ce fichier est trop lourd : 10 Mo au maximum. » (et pour 0 octet « Ce fichier est vide. »), sinon `createUploadUrl({ kind: "systeme", teamId: team.id, ... })`. `createPlaySystemAction` : `requireCoachTeam()`, valide le titre (« Donne un titre à ton schéma. » si vide, « Le titre est trop long : 80 caractères au maximum. »), `keyBelongsTo("systeme", team.id, key)` sinon « Ce fichier n'est pas valide. Recommence l'envoi. », `contentType` doit égaler `contentTypeForKey(key)`, puis `createPlaySystem`, `revalidatePath("/systemes")`, `revalidatePath("/accueil")`. Aucune de ces fonctions n'accepte un `teamId` du client.

- [ ] **Étape 1 : écrire les tests** (voir points de test).
- [ ] **Étape 2 : lancer, échec attendu.**
- [ ] **Étape 3 : implémenter** les trois fichiers ; ne pas lever d'exception pour une erreur de saisie (résultat typé), lever seulement pour une erreur technique.
- [ ] **Étape 4 : relancer**, tout passe.

**Points de test** :
- `validatePlaySystemTitle("  Réception à 5  ")` = `{ ok: true, title: "Réception à 5" }` ; `""` et `"   "` : erreur « Donne un titre à ton schéma. » ; `"a".repeat(80)` accepté ; `"a".repeat(81)` refusé ; `undefined` et `42` refusés.
- `requestPlaySystemUploadAction` : profil coach de l'équipe, `application/pdf`, 1000 octets : `ok: true` avec `target.key` qui valide `keyBelongsTo("systeme", "t1", …)` ; `image/svg+xml` : `ok: false` ; taille `10 * 1024 * 1024 + 1` : `ok: false` ; taille `0` : `ok: false` ; profil **joueur** : lève `REDIRECT:/accueil` et `createUploadUrl` n'est pas appelée ; coach sans équipe : `REDIRECT:/equipe`.
- `createPlaySystemAction` : coach de l'équipe, clé valide de son équipe, type cohérent, titre valide : ligne créée avec `teamId` = équipe du coach, `revalidatePath` appelé pour `/systemes` ; clé `systeme/t2/<uuid>.png` (autre équipe) : refus, aucune ligne ; clé `video/t1/<uuid>.mp4` : refus ; clé `demo/systeme-1.png` : refus ; clé `systeme/t1/../t2/<uuid>.png` : refus ; `contentType: "application/pdf"` avec une clé `.png` : refus ; titre vide : refus, aucune ligne ; profil joueur : `REDIRECT:/accueil`, aucune ligne.
- `listPlaySystems("t1")` ne rend pas les systèmes de `t2` ; le résultat ne contient pas de propriété `fileKey` ; tri du plus récent au plus ancien. `getPlaySystemFileKey("t1", idDeT2)` = `null` ; `getPlaySystemFileKey("t1", idDeT1)` = `{ key, contentType }` ; `getPlaySystemView("t1", "inconnu")` = `null`.

---

## Tâche 10.5 : écrans, route de lecture, navigation, seed et fichiers de démo

**Exigences** : EF-64, EF-65, EF-03 (navigation par rôle), EF-02 (seed).

**Fichiers** : créer `src/lib/upload-client.ts`, `src/app/systemes/layout.tsx`, `src/app/systemes/page.tsx`, `src/app/systemes/nouveau/page.tsx`, `src/app/systemes/nouveau/play-system-form.tsx`, `src/app/systemes/[id]/page.tsx`, `src/app/systemes/[id]/fichier/route.ts`, `src/app/systemes/[id]/fichier/route.test.ts`, `public/demo/systeme-1.png`, `public/demo/systeme-2.png`, `public/demo/systeme-3.pdf` ; modifier `src/lib/demo-data.ts`, `src/lib/demo-data.test.ts`, `prisma/seed.ts`, `src/components/bottom-nav.tsx`, `src/components/bottom-nav-links.tsx`, `src/components/bottom-nav.test.ts`, `src/app/accueil/page.tsx`, `src/proxy.ts`, `docs/plans/2026-12-09-prototype-lucidd.md` (tranche 10 : une ligne renvoyant à ce plan).

**Interfaces** : consomme `listPlaySystems`, `getPlaySystemView`, `getPlaySystemFileKey` (10.4), `getDownloadUrl` (10.2), `requestPlaySystemUploadAction`, `createPlaySystemAction` (10.4), `maxBytes`, `UploadTarget` (10.1), `requireAccess`, `getMyTeam`, `requireCoachTeam`. Produit `uploadFile(target: UploadTarget, file: Blob, onProgress?: (percent: number) => void): Promise<void>` dans `upload-client.ts` (client, `XMLHttpRequest` : `open(target.method, target.url)`, un `setRequestHeader` par entrée de `target.headers`, `upload.onprogress` en pourcentage entier, rejette si le statut n'est pas 2xx ou en cas d'erreur réseau) et la route `GET /systemes/[id]/fichier`.

- [ ] **Étape 1 : écrire les tests** : `route.test.ts`, mise à jour de `demo-data.test.ts` et de `bottom-nav.test.ts` (voir points de test).
- [ ] **Étape 2 : lancer, échec attendu.**
- [ ] **Étape 3 : route de lecture** `src/app/systemes/[id]/fichier/route.ts` : `await connection()` ; `const user = await requireAccess()` ; `getMyTeam(user.id)` ; sans équipe ou `getPlaySystemFileKey(team.id, id)` nul : `new Response(null, { status: 404 })` ; sinon `Response` 307 avec `Location` = `await getDownloadUrl(key)` (URL relative acceptée) et `Cache-Control: private, no-store`. Pas de contrôle de rôle : un joueur et le coach de l'équipe lisent. Aucun journal.
- [ ] **Étape 4 : liste** `src/app/systemes/page.tsx` : motif de `src/app/groupe/page.tsx` (`<Suspense>`, `await connection()`, `requireAccess`, `AppShell` avec retour vers `/accueil`). Titre « Systèmes de jeu ». Pour le coach, un bouton « Ajouter un système » vers `/systemes/nouveau`. Une carte par système (`CardSection`, cible tactile 44 px minimum), lien vers `/systemes/<id>` : aperçu `<img src="/systemes/<id>/fichier" alt="Schéma : <titre>">` pour les images, icône de fichier (Lucide) pour les PDF, titre, date. État vide : « Pas encore de système de jeu. » (coach : « Ajoute ton premier schéma. »). Ne passe aux composants que `PlaySystemView`.
- [ ] **Étape 5 : plein écran** `src/app/systemes/[id]/page.tsx` (`params` asynchrone) : `getPlaySystemView(team.id, id)` nul donne `notFound()`. Image : `<img>` pleine largeur sur fond sombre, le zoom au pincement du navigateur reste actif ; PDF : message court et gros bouton « Ouvrir le PDF » (lien `target="_blank"` vers `/systemes/<id>/fichier`, car l'affichage en `<iframe>` ne marche pas sur iPhone). Retour vers `/systemes`. `eslint-disable-next-line @next/next/no-img-element` avec le motif « fichier privé servi par redirection signée ».
- [ ] **Étape 6 : formulaire** `src/app/systemes/nouveau/page.tsx` (`requireCoachTeam()`, donc un joueur est renvoyé vers `/accueil`) et `play-system-form.tsx` (client) : champ titre (`maxLength={80}`), champ fichier `accept="image/png,image/jpeg,application/pdf"`, bouton « Partager avec l'équipe ». Séquence : contrôle local du type et de la taille (message immédiat), `requestPlaySystemUploadAction({ contentType: file.type, size: file.size })`, `uploadFile(target, file, setPercent)` avec barre de progression, `createPlaySystemAction({ title, key: target.key, contentType: file.type })`, puis `router.push("/systemes")`. Messages d'erreur en français dans un `FormAlert` (existant). Désactiver le bouton pendant l'envoi (pas de doublon au double tap). `file.type` normalisé par le serveur.
- [ ] **Étape 7 : navigation.** `bottom-nav-links.tsx` : ajouter l'icône `systems` (une icône Lucide de tableau tactique, par exemple `Presentation`, à vérifier dans la version installée). `bottom-nav.tsx` : `COACH_ITEMS` gagne `{ href: "/systemes", label: "Systèmes", icon: "systems" }` en dernière position avant « Aide » (6 entrées). `PLAYER_ITEMS` ne change pas. `accueil/page.tsx` : carte « Systèmes de jeu » (libellé secondaire « Les schémas de ton coach ») visible du joueur, vers `/systemes`, même gabarit que la carte « Écrire au groupe ». `proxy.ts` : ajouter `"/systemes/:path*"` au `matcher`.
- [ ] **Étape 8 : seed.** `demo-data.ts` : type `DemoPlaySystem = { id: string; teamId: string; title: string; fileKey: string; contentType: string; createdAt: Date }`, champ `playSystems` dans `DemoData`, trois entrées sur `DEMO_TEAM_ID` : « Réception à 5 » (`demo/systeme-1.png`, `image/png`), « Rotation à 6 » (`demo/systeme-2.png`, `image/png`), « Placement sur le service adverse » (`demo/systeme-3.pdf`, `application/pdf`), ids stables (`demo-system-1`…), dates relatives à `now` (de 1 à 3 semaines en arrière). `prisma/seed.ts` : `await tx.playSystem.createMany({ data: data.playSystems })` après la création de l'équipe (la suppression de l'équipe emporte déjà les anciens par cascade). Les trois fichiers de `public/demo/` : schémas fictifs de terrain de volley, 200 Ko maximum chacun, aucun texte médical, aucune personne réelle ; générés avec l'outil de ton choix, le script n'est pas commité. Mettre à jour la ligne de la tranche 10 du plan principal : « Détail : [stockage et systèmes](2026-12-09-stockage-et-systemes.md), branche `feat/stockage-systemes` ».
- [ ] **Étape 9 : relancer les tests**, puis `npm run lint && npm run typecheck && npm test && npm run build`.
- [ ] **Étape 10 : essai à la main** (pilote `local`, `npm run db:up`, `npm run db:seed`, `npm run dev`) : profil coach, ajouter un PNG de 3 Mo avec un titre, le voir dans la liste ; profil joueur, ouvrir le système, ouvrir le PDF de démo ; profil joueur, `/systemes/nouveau` renvoie à l'accueil ; un fichier de 11 Mo est refusé avec le message prévu ; sur téléphone, envoyer une photo prise à l'appareil.

**Points de test** :
- `route.test.ts` (mocks `server-only`, `@/lib/session`, `@/lib/team`, `@/lib/play-systems-data`, `@/lib/storage`) : joueur de l'équipe `t1`, système de `t1` : 307, `Location` = valeur renvoyée par `getDownloadUrl` (appelée avec la clé), `Cache-Control` contient `no-store` ; joueur de `t2` demandant un système de `t1` : 404 et `getDownloadUrl` **non appelée** ; coach de `t1` : 307 ; id inconnu : 404 ; utilisateur sans équipe : 404.
- `demo-data.test.ts` : `playSystems` a 3 entrées ; toutes sur `DEMO_TEAM_ID` ; `fileKey` valide `isDemoKey` ; `contentType` égal `contentTypeForKey(fileKey)` et accepté par `isAllowedContentType("systeme", …)` ; titres de 1 à 80 caractères ; ids uniques. Le test existant des mots interdits (`demo-data-rgpd.test.ts`) couvre aussi ces titres : vérifier qu'il parcourt le nouveau champ, sinon l'étendre.
- Fichiers de démo : un test lit `public/demo/systeme-*` et vérifie qu'ils existent et pèsent au plus 200 Ko (les clés du seed ne doivent pas pointer dans le vide).
- `bottom-nav.test.ts` : `COACH_ITEMS` contient `{ href: "/systemes", label: "Systèmes", icon: "systems" }` ; les tests existants (6 entrées au plus, href uniques, libellés de 10 caractères au plus, entrée « Aide ») passent toujours ; `PLAYER_ITEMS` ne contient pas `/systemes` (accès par l'accueil).
- `proxy.test.ts` : si le fichier teste le `matcher`, ajouter l'assertion que `/systemes` y figure (`/api/fichiers` n'y figure pas).

---

## Couverture

- **EF-64** : tâches 10.4 (création, droits coach) et 10.5 (formulaire, liste visible de l'équipe).
- **EF-65** : tâche 10.5 (liste avec titre et aperçu, plein écran).
- **ENF-05** : tâches 10.2 (URL signées 5 min, bucket privé), 10.3 (CORS, repli signé), 10.4 et 10.5 (contrôle des droits côté serveur).
- **Question 1 du plan principal (repli)** : tâche 10.3.
- **Tranches 11 et 12** : section « Interfaces du module » et tâche 10.1 (types voix et vidéo déjà dans les règles, `Range` géré par le pilote local).
- Hors périmètre : suppression ou remplacement d'un système (question 2), vérification que l'objet existe avant l'enregistrement de la ligne, nettoyage des fichiers orphelins après un reseed (données fictives), durée de conservation (à fixer avant le pilote, AGENTS.md « Points ouverts »).
