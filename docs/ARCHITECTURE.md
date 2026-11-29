# Architecture et choix techniques

Document technique du projet (nom provisoire : Meetune Club). Il décrit les pages, le modèle de données, l'organisation du code, les choix techniques et la direction visuelle.

## 1. Pages

| Route | Rôle | Accès |
|---|---|---|
| `/` | Accueil : recherche par ville avec suggestions (rayon de 30 km), « Comment ça marche », aperçu de 3 profils, boutons selon l'état connecté (voir sections 9 et 10) | Public |
| `/musiciens` | Exploration : cartes de musiciens + filtres (instrument, genre, ville et rayon, niveau, objectif), tri par distance en recherche par proximité (voir section 10) | Public |
| `/musiciens/[id]` | Profil détaillé + bloc « Contact » (voir section 8) | Public (contact : connecté, avec profil) |
| `/inscription` | Création de compte | Non connecté (sinon redirection vers `/profil`) |
| `/connexion` | Connexion | Non connecté (sinon redirection vers `/profil`) |
| `/onboarding` | Création du profil, sur une seule page (voir section 6) | Connecté, sans profil (sinon redirection vers `/profil`) |
| `/profil` | Modification de son propre profil | Connecté, avec profil (sinon redirection vers `/onboarding`) |
| `/messages` | Demandes de contact reçues (Accepter / Refuser) et envoyées (statut) | Connecté, avec profil (sinon redirection vers `/onboarding`) |
| toute autre adresse | Page « introuvable » en français (`not-found.tsx`) | Public |

**Adresses des profils** : `[id]` est l'identifiant du profil en base (`Profile.id`), un cuid généré par Prisma (ex. `/musiciens/cmwe3dbih00016rtc2amzanr7`). Il est unique et ne se devine pas, mais il n'est pas lisible. Un identifiant inconnu affiche la page « introuvable ». Comme la page est envoyée en streaming (voir `loading.tsx`), le code HTTP reste 200 ; Next ajoute une balise `noindex` pour que les moteurs de recherche ne l'indexent pas.

## 2. Fonctionnalités du MVP

1. Inscription et connexion
2. Création et édition du profil musicien
3. Exploration sous forme de cartes
4. Recherche par filtres (priorité : c'est ce que le formateur veut voir travaillé)
5. Prise de contact entre musiciens
6. Interface responsive

## 3. Modèle de données (Prisma)

```prisma
model User {
  id        String   @id @default(cuid())
  email     String   @unique
  password  String   // hash bcrypt
  createdAt DateTime @default(now())
  profile   Profile?
  sent      ContactRequest[] @relation("sent")
  received  ContactRequest[] @relation("received")
}

model Profile {
  id          String   @id @default(cuid())
  userId      String   @unique
  user        User     @relation(fields: [userId], references: [id])
  name        String
  city        String   // nom de la commune, affiché
  cityCode    String?  // code INSEE, vérifié auprès de geo.api.gouv.fr
  latitude    Float?   // centre de la commune
  longitude   Float?
  department  String?  // code du département (« 69 », « 2A », « 974 »)
  level       Level
  bio         String
  youtubeUrl  String?
  hue         Int      @default(200)
  instruments Instrument[]
  genres      Genre[]
  goals       Goal[]
}

model Instrument { id Int @id @default(autoincrement())  name String @unique  profiles Profile[] }
model Genre      { id Int @id @default(autoincrement())  name String @unique  profiles Profile[] }
model Goal       { id Int @id @default(autoincrement())  name String @unique  profiles Profile[] }

model ContactRequest {
  id         String   @id @default(cuid())
  fromId     String
  toId       String
  from       User     @relation("sent", fields: [fromId], references: [id])
  to         User     @relation("received", fields: [toId], references: [id])
  message    String
  status     RequestStatus @default(PENDING)
  createdAt  DateTime @default(now())

  @@unique([fromId, toId]) // pas de doublon de demande
}

enum Level { DEBUTANT INTERMEDIAIRE CONFIRME PRO }
enum RequestStatus { PENDING ACCEPTED DECLINED }
```

Les quatre colonnes de la commune sont facultatives (`?`) : les profils créés avant la recherche par proximité n'en ont pas (voir section 10).

Relations plusieurs-à-plusieurs (instruments, genres, objectifs) : un musicien peut jouer de plusieurs instruments et un instrument a plusieurs musiciens.

## 4. Organisation du code

```
src/
├── app/
│   ├── layout.tsx                # structure commune (Header, Footer, polices, lien d'évitement, modèle de titre)
│   ├── page.tsx                  # accueil
│   ├── not-found.tsx             # page « introuvable » (404) en français
│   ├── icon.svg                  # favicon
│   ├── globals.css               # thème (couleurs, polices), focus visible
│   ├── musiciens/
│   │   ├── page.tsx              # liste + filtres
│   │   ├── error.tsx             # message si la base ne répond pas (liste et profil)
│   │   └── [id]/
│   │       ├── page.tsx          # profil détaillé
│   │       └── loading.tsx       # squelette pendant la lecture du profil
│   ├── inscription/
│   │   ├── page.tsx              # page d'inscription
│   │   └── actions.ts            # Server Action : validation, hachage, création du compte, connexion
│   ├── connexion/
│   │   ├── page.tsx              # page de connexion
│   │   └── actions.ts            # Server Action : appelle signIn d'Auth.js
│   ├── onboarding/               # création du profil (page.tsx, error.tsx)
│   ├── profil/                   # modification du profil (page.tsx, error.tsx)
│   ├── messages/                 # demandes de contact reçues et envoyées (page.tsx, error.tsx)
│   └── api/auth/[...nextauth]/route.ts   # route API d'Auth.js (session, déconnexion…)
├── auth.ts                       # configuration d'Auth.js (Credentials, session JWT)
├── proxy.ts                      # protection des pages, avant leur affichage (voir section 7)
├── components/
│   ├── auth/                     # SignupForm, LoginForm
│   ├── contact/                  # ContactSection, ContactForm (profil), RequestList, RequestActions (/messages)
│   ├── layout/                   # Header, AccountMenu (liens et bouton selon l'état connecté), Footer
│   ├── musicians/                # MusicianCard, MusicianResults, FilterPanel
│   ├── profile/                  # ProfileForm (création et modification)
│   └── ui/                       # Avatar, Badge, FormField, ErrorState, Skeleton, InstrumentLabel, CommuneCombobox
├── generated/prisma/             # client Prisma généré (ignoré par Git)
└── lib/
    ├── db.ts                     # client Prisma partagé
    ├── musicians.ts              # lecture des musiciens et traduction des filtres en requête Prisma
    ├── contacts.ts               # lecture des demandes de contact (statut d'une paire, listes de /messages)
    ├── labels.ts                 # libellés affichés (niveaux, objectifs, statuts de demande, emojis des instruments)
    ├── reference-lists.ts        # liste des instruments (partagée par le seed et le site)
    ├── communes.ts               # vérification d'une commune auprès de geo.api.gouv.fr (serveur), cache
    ├── geo-api.ts                # adresse de l'API des communes (partagée avec le navigateur)
    ├── geo.ts                    # rectangle de recherche, distance (Haversine), rayons
    ├── validation.ts             # validation des formulaires (inscription, profil, message de contact)
    ├── profile-actions.ts        # Server Action saveProfile (création et modification)
    ├── contact-actions.ts        # Server Actions sendContactRequest et respondToRequest
    ├── session.ts                # getSessionUser() (avec cache), getUserId(), requireUserId()
    └── search-params.ts          # lecture des paramètres d'URL
prisma/
├── schema.prisma                 # modèle de données
├── migrations/                   # historique des changements de la base
├── seed.ts                       # remplit la base (npx prisma db seed)
└── seed-data.ts                  # musiciens fictifs de démonstration
docs/
└── ARCHITECTURE.md
```

Les pages ne parlent jamais directement à Prisma : elles passent par `lib/musicians.ts`. La logique des filtres est donc écrite à un seul endroit.

## 5. Choix techniques et justifications

| Choix | Pourquoi |
|---|---|
| **Next.js (App Router)** | Imposé. Rendu côté serveur : bon pour le référencement des profils et chargement rapide. |
| **TypeScript** | Les types évitent des erreurs de données et documentent le code. Le type `Musician` est généré par Prisma à partir du schéma, il ne peut donc pas s'en écarter. |
| **Tailwind CSS** | Imposé. Composants cohérents, responsive rapide avec les préfixes `sm:` `md:` `lg:`. |
| **Filtres dans l'URL** (`/musiciens?genre=Rock&ville=Lyon`) | Recherche partageable, bouton retour fonctionnel, rendu serveur simple. |
| **Données fictives d'abord** | L'interface a été construite et validée avec un fichier `mock-data.ts`, remplacé ensuite par des requêtes Prisma (étape 4) puis supprimé. |
| **Lecture à chaque visite** (pas de pages pré-générées) | Un profil créé après la mise en ligne s'affiche tout de suite, et le build n'a pas besoin d'accéder à la base. `loading.tsx` affiche un squelette pendant la requête. |
| **Libellés dans le code** (`labels.ts`) | La base stocke des valeurs courtes et stables (`CONFIRME`, `jam`) ; le texte affiché (« Confirmé », « Jam sessions ») relève de l'interface. |
| **Prisma + PostgreSQL** | Schéma lisible, types générés, relations claires. Hébergement gratuit possible (Supabase ou Neon). |
| **Auth.js (NextAuth v5), version bêta épinglée** (`5.0.0-beta.32`, sans `^`) | Comparé à NextAuth v4 (stable mais pensé pour l'ancien routeur `pages/`) et à Better Auth (très actif, mais qui impose ses propres tables et aurait demandé une migration du schéma et des mots de passe). La v5 réutilise tels quels la table `User` et les mots de passe hachés, et `signIn()` s'appelle depuis une Server Action. Risque assumé : c'est une bêta, maintenue depuis septembre 2025 par l'équipe de Better Auth pour les seuls correctifs de sécurité ; la version exacte est épinglée pour éviter tout changement d'API, et la migration vers Better Auth est prévue en amélioration future. |
| **Connexion par e-mail et mot de passe** (fournisseur Credentials) | Pas de dépendance à Google ou GitHub. `authorize()` compare le mot de passe avec bcrypt ; si l'e-mail est inconnu, il compare quand même avec un faux hash, pour que le temps de réponse ne révèle pas quels e-mails sont inscrits. Un seul message d'erreur : « E-mail ou mot de passe incorrect ». |
| **Session JWT** (cookie chiffré avec `AUTH_SECRET`) | Seul mode accepté par Auth.js avec Credentials. Aucune table `Session`, aucune requête en base pour savoir qui est connecté. Limite : une session ne peut pas être fermée à distance avant son expiration (30 jours). |
| **bcryptjs** (et non `bcrypt`) | Hachage des mots de passe (coût 12, sel aléatoire). Écrit en JavaScript pur, sans dépendance ni compilation : pas de problème de build sur Vercel, contrairement au module natif `bcrypt`. Un peu plus lent, sans effet perceptible. Mot de passe limité à 72 octets, la limite de bcrypt. |
| **Validation à la main** (`lib/validation.ts`) | Trois champs à l'inscription : quelques `if` suffisent, sans paquet en plus (Zod). Validation refaite côté serveur, car celle du navigateur se contourne. Question à reposer pour l'onboarding, qui a plus de champs. |
| **Server Actions + `useActionState`** | Le formulaire appelle une fonction serveur sans route API à écrire ; les erreurs reviennent sous chaque champ, et le formulaire fonctionne aussi sans JavaScript. |
| **Doublon d'e-mail géré par la base** | La contrainte `@unique` refuse un deuxième compte avec le même e-mail (erreur Prisma `P2002`), même si deux inscriptions arrivent en même temps. |
| **Déconnexion par formulaire** (POST), pas par lien | Un lien pourrait être déclenché à notre insu par une autre page ; une Server Action est protégée contre ça. |
| **Contrainte d'unicité sur ContactRequest** | Empêche les doublons au niveau de la base, pas seulement dans l'interface. |
| **Avatars à initiales colorées** | Pas d'hébergement d'images au départ ; l'upload de photo devient une amélioration future. |

## 6. Création et modification du profil

| Choix | Pourquoi |
|---|---|
| **Un seul formulaire** (`ProfileForm`) pour `/onboarding` et `/profil` | Les deux pages ne diffèrent que par les valeurs de départ (vides ou celles du profil) et le texte du bouton. Moins de code, et un comportement identique. |
| **Une seule Server Action** (`saveProfile`) avec `upsert` sur `userId` | `upsert` crée le profil s'il n'existe pas, sinon le met à jour. `userId` est `@unique` : un compte ne peut avoir qu'un profil. Après l'enregistrement, redirection vers la page publique du profil. |
| **Couleur de l'avatar tirée au hasard**, à la création seulement | Teinte entre 0 et 359, écrite uniquement dans la partie « création » de l'`upsert` : elle ne change pas quand on modifie son profil. Saturation et luminosité fixes : le contraste reste bon quelle que soit la teinte. |
| **Listes remplacées avec `set`** à la modification | `set` remplace les anciens liens (instruments, genres, objectifs) par les nouveaux : une case décochée disparaît du profil. `connect`, utilisé à la création, ne ferait qu'en ajouter. |
| **Cases cochées vérifiées contre la base**, côté serveur | Le formulaire n'affiche que les valeurs des tables `Instrument`, `Genre` et `Goal`, mais on peut en envoyer d'autres en le trafiquant. Chaque valeur reçue est comparée aux listes lues en base ; un choix inconnu est refusé avec un message. |
| **Lien YouTube vérifié avec `new URL()`** | Seuls `https://www.youtube.com/` et `https://youtu.be/` sont acceptés : on vérifie séparément le protocole (`https:`) et le nom exact du site. Un lien `javascript:` exécuterait du code dans le site au clic (attaque XSS) ; une simple comparaison de texte accepterait `https://www.youtube.com.pirate.fr`. |
| **Valeurs renvoyées en cas d'erreur** | React vide le formulaire après chaque envoi : l'action renvoie toutes les valeurs saisies, cases cochées comprises, pour les réafficher avec les messages d'erreur. |

## 7. Protection des pages

| Choix | Pourquoi |
|---|---|
| **`proxy.ts` : première barrière** | S'exécute avant les pages, sur le serveur (Node.js). Lit la session dans le cookie JWT, sans requête en base. Redirige un visiteur non connecté de `/profil`, `/onboarding` et `/messages` vers `/connexion`, et un visiteur connecté de `/connexion` et `/inscription` vers `/profil`. La redirection a lieu avant l'affichage : vrai code HTTP 307, aucun contenu affiché par erreur. Le matcher exclut `_next/static`, `_next/image`, `api/auth` et les fichiers statiques. |
| **`requireUserId()` dans chaque page protégée et chaque Server Action : deuxième barrière** | Une erreur dans le matcher suffirait à ouvrir une page ; et une Server Action est une adresse qu'on peut appeler directement, sans passer par la page. La vérification est donc refaite là où les données sont lues et modifiées. |
| **L'identifiant vient toujours de la session, jamais du formulaire** | `saveProfile`, `sendContactRequest` et `respondToRequest` utilisent l'identifiant de la session (cookie chiffré et signé avec `AUTH_SECRET`). Si l'identifiant venait d'un champ du formulaire, n'importe qui pourrait modifier le profil d'un autre en changeant ce champ. |

## 8. Prise de contact

| Choix | Pourquoi |
|---|---|
| **Aucune migration** | La table `ContactRequest` existait déjà dans le schéma : expéditeur (`fromId`) et destinataire (`toId`) reliés à `User`, message, statut (`PENDING`, `ACCEPTED`, `DECLINED`) et contrainte `@@unique([fromId, toId])`. |
| **Le formulaire n'envoie que le `profileId`** | L'identifiant du profil visé est public (il est dans l'adresse de la page). Le compte destinataire est retrouvé en base par le serveur : l'identifiant de compte du propriétaire n'est jamais envoyé au navigateur. |
| **L'expéditeur vient de la session** | `sendContactRequest` lit l'expéditeur avec `requireUserId()`, jamais dans le formulaire : impossible d'envoyer une demande au nom de quelqu'un d'autre. |
| **Bloc « Contact » à 6 cas** (`ContactSection`) | Une seule situation affichée, testée dans cet ordre : 1. non connecté → lien vers `/connexion` ; 2. son propre profil → « C'est votre profil » ; 3. connecté sans profil → lien vers `/onboarding` ; 4. demande déjà envoyée → son statut ; 5. l'autre musicien a déjà écrit → lien vers `/messages` ; 6. sinon → formulaire (dans un `<details>`, sans JavaScript). Le bloc dépend du visiteur : il est dans un `Suspense`, le reste du profil s'affiche tout de suite. |
| **Vérifications côté serveur** dans `sendContactRequest` | Toutes les règles du bloc sont refaites dans l'action, car un formulaire trafiqué passerait outre l'affichage : compte connecté, profil existant (sinon redirection vers `/onboarding`), profil visé existant, pas de demande à soi-même, pas de demande si l'autre a déjà écrit, message de 10 à 500 caractères. Le doublon est refusé par la base (`@@unique`, erreur Prisma `P2002`), même en cas de double clic. |
| **`/messages` filtrée par `toId` / `fromId`** | Les demandes reçues sont lues avec `where: { toId: userId }`, les envoyées avec `where: { fromId: userId }` : la requête ne peut renvoyer que les demandes du compte connecté. Seul le profil public de l'autre musicien est lu (nom, couleur d'avatar, lien). |
| **`respondToRequest` avec `updateMany`** | Le filtre contient l'identifiant de la demande, `toId` = le compte de la session et `status: "PENDING"`. Vérification et écriture se font en une seule requête : seul le destinataire peut répondre, une seule fois. Si aucune ligne n'est modifiée : « Cette demande n'existe pas ou a déjà reçu une réponse ». La décision est vérifiée (`ACCEPTED` ou `DECLINED` seulement). `refresh()` réaffiche la page avec les données à jour. |
| **E-mails seulement sur `/messages`, seulement après acceptation** | Aucune adresse n'apparaît sur une page publique. Une fois la demande acceptée, chacun voit l'e-mail de l'autre (lien `mailto:`) : l'expéditeur a été prévenu en écrivant, le destinataire a accepté. Une requête à part ne lit l'e-mail que pour les demandes `ACCEPTED` : pour une demande en attente ou refusée, l'adresse n'est même pas lue en base. |
| **`getSessionUser()` avec `cache()`** | Les deux parties de l'en-tête et la page lisent la session : `cache()` (de React) fait qu'elle n'est déchiffrée qu'une fois par visite. |

## 9. Finitions

| Choix | Pourquoi |
|---|---|
| **Accueil : recherche par ville en formulaire GET** | Le champ « Votre ville » envoie vers `/musiciens?ville=…&commune=…&rayon=30` : le navigateur construit l'adresse lui-même à partir du `name` des champs, comme pour les filtres. Les suggestions de communes demandent JavaScript (voir section 10) ; sans lui, le champ reste un champ texte et la recherche se fait par nom de ville. |
| **Accueil : aperçu et boutons dans des `Suspense`** | L'aperçu (3 profils par ordre alphabétique, `getMusicianPreview`) lit la base, et les boutons (« Créer mon profil » ou « Mon profil ») lisent la session : chacun est dans un `Suspense`, le reste de l'accueil s'affiche tout de suite. Si la base ne répond pas, seul l'aperçu est remplacé par un message. `Profile` n'a pas de date de création : sans migration, pas de « derniers inscrits ». |
| **Page 404 en français** (`not-found.tsx`) | Affichée pour toute adresse inconnue (vrai code HTTP 404) et quand une page appelle `notFound()`. Pour un profil inconnu, la page est déjà envoyée en streaming : le code reste 200, et Next ajoute `noindex` dans les deux cas. |
| **`ErrorState`** partagé par les `error.tsx` | Un seul bloc d'erreur (titre, message, « Réessayer » avec `retry()`, retour à l'accueil) pour `/musiciens`, `/profil`, `/onboarding` et `/messages`. Le détail technique reste dans les journaux du serveur. |
| **`Skeleton`** dans les `Suspense` existants | Trois squelettes (grille de cartes, formulaire de profil, listes de demandes) de la taille du vrai contenu : la page ne « saute » pas. Gardés dans les `Suspense` des pages plutôt qu'en `loading.tsx`, pour que le titre de la page s'affiche sans attendre. `role="status"` et un texte annoncent le chargement aux lecteurs d'écran ; l'animation est coupée si le visiteur l'a demandé (`motion-safe`). |
| **Modèle de titre** | `title: { default: "Meetune Club", template: "%s · Meetune Club" }` dans le layout : chaque page ne déclare que son nom (« Connexion », « Messages »…). Une description par page. |
| **`noindex` sur les pages privées** | `/profil`, `/onboarding` et `/messages` déclarent `robots: { index: false }` : propres à chaque musicien, elles n'ont pas à apparaître dans un moteur de recherche. |
| **Favicon `icon.svg`** | Un « M » tracé (sans police) sur le violet du thème, détecté par Next grâce au nom du fichier. |
| **Lien d'évitement « Aller au contenu »** | Premier élément atteint avec Tab, invisible jusque-là : il permet de sauter l'en-tête au clavier ou au lecteur d'écran. Il mène à `<main id="contenu">`. |
| **Contrastes mesurés** | Calculés avec la formule WCAG pour chaque couleur du thème : textes de 5,8:1 à 17,9:1 (minimum 4,5:1), contour de focus violet 4,3:1 à 4,6:1 (minimum 3:1). |
| **Bordures de champs** (`--color-field`, classe `border-field`) | Les bordures `white/10` (1,3:1) ne permettaient pas de repérer les champs. Blanc à 40 % : 3,8:1, au-dessus des 3:1 exigés pour un élément d'interface (critère 1.4.11). Une seule variable dans le thème, utilisée par tous les champs. Les boutons secondaires passent à une bordure violette pleine (4,6:1). |
| **Titres dans l'ordre** | Un seul `h1` par page, sans saut de niveau. `MusicianCard` accepte un `headingLevel` (`h2` sur `/musiciens`, `h3` sous un titre de section sur l'accueil). Vérifié par un script sur les pages publiques, à 320, 375, 768 et 1280 px. |

| **Icônes des instruments** (emojis) | `INSTRUMENT_EMOJIS: Record<Instrument, string>` dans `labels.ts` : TypeScript exige un emoji pour chaque instrument de la liste de référence ; un instrument de la base absent de la table reçoit 🎵. La liste `INSTRUMENTS` est dans `src/lib/reference-lists.ts`, un fichier sans dépendance : l'importer depuis `prisma/seed-data.ts` aurait envoyé au navigateur tout le fichier de seed (profils fictifs et e-mails), car le formulaire de profil est un composant client. Seulement des emojis anciens, visibles sous Windows 10 (🎶 pour la flûte, 🥁 pour les percussions, 🎸 pour la basse). L'emoji est décoratif (`aria-hidden`, composant `InstrumentLabel`) : le nom reste écrit à côté. Affiché sur les cartes, le profil et le formulaire de profil ; pas dans le panneau de filtres, dont les `<option>` natives n'acceptent que du texte : un lecteur d'écran y lirait l'emoji en plus du nom. |

## 10. Recherche par proximité

| Choix | Pourquoi |
|---|---|
| **Colonnes facultatives, migration rétrocompatible** | `cityCode`, `latitude`, `longitude` et `department` ajoutées à `Profile` sans `NOT NULL` ni valeur par défaut : la migration (`ALTER TABLE … ADD COLUMN`) ne modifie aucune donnée, et le code déjà en ligne, qui ne connaît pas ces colonnes, continue de fonctionner. La base de développement étant celle du site, la migration a été créée avec `migrate dev --create-only`, relue, puis appliquée avec `migrate deploy`, qui ne réinitialise jamais la base. |
| **Communes : API publique `geo.api.gouv.fr`** | Gratuite, sans clé, à jour (code INSEE, nom, département, centre de la commune). Aucun paquet ajouté. Les 20 profils fictifs ont leurs valeurs écrites en dur dans `seed-data.ts` : le seed n'appelle pas l'API. |
| **Suggestions : appel direct du navigateur** (`CommuneCombobox`) | Plus simple et plus rapide qu'une route de notre serveur, sans fonction Vercel appelée à chaque frappe ; surtout, chaque visiteur a sa propre limite d'appels de l'API, au lieu de partager celle de notre serveur. En échange, le navigateur du visiteur contacte un service de l'État (mentionné dans le README). Au moins 2 lettres, 300 ms d'attente après la dernière frappe, 8 suggestions classées par population, requête précédente annulée (`AbortController`). |
| **Revalidation côté serveur** (`saveProfile`) | Le formulaire n'envoie que le texte tapé et le code INSEE de la suggestion choisie. Le serveur vérifie le format du code, redemande la commune à l'API et enregistre le nom, le département et les coordonnées **renvoyés par l'API** : rien de ce qui vient du navigateur n'est enregistré tel quel. Code inchangé : pas d'appel, on garde les valeurs déjà vérifiées. Pas de code (navigateur sans JavaScript, ou nom tapé sans choisir) : recherche par nom, la commune la plus peuplée de ce nom est retenue, et le profil affiche « Saint-Denis (974) » : le choix est visible. |
| **Distance : rectangle, puis Haversine** | Étape 1, dans la requête Prisma : seulement les profils dont la latitude et la longitude sont dans le rectangle qui entoure le cercle (un degré de latitude ≈ 111 km ; un degré de longitude rétrécit avec la latitude). Étape 2, dans le code : la vraie distance à vol d'oiseau (formule de Haversine), pour retirer les coins du rectangle et trier du plus proche au plus loin. Aucune extension de base de données. |
| **Adresse partageable** | `/musiciens?ville=Lyon&commune=69123&rayon=30` : le code de la commune, le rayon (10, 30, 50 ou 100 km ; toute autre valeur donne 30) et le nom. Sans `commune` (pas de suggestion choisie, sans JavaScript, ancien lien `?ville=`), le nom filtre les villes comme avant. |
| **`"use cache"` sur la commune recherchée** | `getCommuneForSearch` met en cache la réponse de l'API (`cacheLife("weeks")`, jusqu'à 30 jours) : une commune ne bouge pas, et une recherche n'interroge l'API qu'une fois par commune. Une erreur n'est pas mise en cache. |
| **Profils sans coordonnées** | Les profils créés avant la migration ont une latitude `NULL` : ils ne remplissent pas les conditions du rectangle et sont exclus des recherches par distance, puisqu'on ne peut pas calculer leur distance. Ils restent visibles sans filtre de ville. Dans `/profil`, un message leur demande de choisir leur commune dans la liste. |
| **Secours si l'API est en panne** | Délai maximal de 4 s. À l'enregistrement d'un profil : rien n'est enregistré, un message invite à réessayer et toutes les saisies sont conservées. Pendant une recherche : retour au filtre par nom de ville, avec un message au-dessus des résultats. Pendant la saisie : « Suggestions indisponibles », le champ reste un champ texte. |
| **Combobox accessible** | Modèle « combobox » WAI-ARIA, sans paquet : `role="combobox"`, `aria-expanded`, `aria-controls`, `aria-autocomplete="list"`, `aria-activedescendant` ; liste `role="listbox"` d'options `role="option"` avec `aria-selected`. ↑ / ↓ pour parcourir, Entrée pour choisir, Échap pour fermer ; zone `aria-live` qui annonce le nombre de suggestions. Options de 44 px de haut, département affiché pour distinguer les homonymes. Sans JavaScript, c'est un simple champ texte. |
| **Aucun résultat** | « Aucun musicien trouvé à moins de 10 km de Lyon (69) », avec un bouton « Élargir à 30 km » (rayon suivant, autres filtres conservés). |

## 11. Direction visuelle

- **Thème** : sombre, inspiré des plateformes musicales
- **Fond** : `#0B0B12` (presque noir, légère teinte violette) ; cartes `#15151F`
- **Accent principal** : violet électrique `#8B5CF6` ; accent secondaire : ambre `#F59E0B` (appels à l'action)
- **Texte** : `#F4F4F8` ; texte secondaire `#9A9AB0`
- **Typographie** : titres en police géométrique (ex. Space Grotesk), texte en Inter
- **Carte musicien** : avatar rond coloré, nom, ville, badges d'instruments, badges de genres, niveau, bouton « Voir le profil »
- **Accessibilité** : contraste suffisant, focus visibles, boutons de taille tactile sur mobile

## 12. Ordre de développement

1. Initialiser le projet, le dépôt Git et le README
2. Composants d'interface avec `mock-data.ts` (accueil, cartes, filtres)
3. Page profil détaillé et responsive
4. Base de données, authentification, onboarding
   - fait : installation de Prisma, schéma et migration, client partagé, script de seed
   - fait : liste `/musiciens` et profil `/musiciens/[id]` lus depuis la base (suppression de `mock-data.ts`)
   - fait : inscription (validation, hachage bcryptjs), connexion avec Auth.js, connexion automatique après l'inscription, état connecté et déconnexion dans l'en-tête
   - fait : création et modification du profil (`/onboarding`, `/profil`), protection des pages (`proxy.ts` et `requireUserId()`)
5. Contact entre musiciens
   - fait : envoi d'une demande depuis le profil public, page `/messages` (reçues et envoyées), acceptation et refus, e-mails révélés après acceptation, en-tête réorganisé sur mobile
6. Finitions : gestion d'erreurs, états vides, responsive, README final, section « Mon activité »
   - fait : page d'accueil, page 404, états d'erreur et squelettes de chargement, métadonnées, accessibilité de base, contrôle responsive
   - à faire : README final, section « Mon activité »
7. Recherche par proximité
   - fait : colonnes de la commune (migration), saisie de la commune avec suggestions et vérification par le serveur, recherche dans un rayon avec tri par distance
8. Vidéo de démonstration

## 13. Améliorations futures

- Carte interactive des musiciens autour de soi
- Extrait audio sur le profil
- Messagerie intégrée en temps réel
- Migration de l'authentification vers Better Auth (projet activement développé), si Auth.js v5 ne sort pas de bêta
- Notifications par e-mail
- Photos de profil (Cloudinary)
- Profils de groupes qui recrutent
- Offre Premium et offre pro (écoles de musique, salles)
- Recherche libre par mot-clé (nom, présentation)
- Filtre par ville insensible aux accents (extension PostgreSQL `unaccent`)
- Adresses de profil lisibles (`/musiciens/lea-fontaine`), avec un champ `slug` unique
- Mot de passe oublié (lien de réinitialisation par e-mail)
- Suppression de son compte
- Date de création des profils (migration), pour montrer les derniers inscrits sur l'accueil
- Branche de développement Neon séparée de la base du site en ligne
- Tri par distance directement en SQL (extension PostGIS ou `earthdistance`), utile avec beaucoup de profils
- Communes d'autres pays (Belgique, Suisse…)
