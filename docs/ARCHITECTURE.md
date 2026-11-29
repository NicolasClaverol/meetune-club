# Architecture et choix techniques

Document technique du projet (nom provisoire : Meetune Club). Il décrit les pages, le modèle de données, l'organisation du code, les choix techniques et la direction visuelle.

## 1. Pages

| Route | Rôle | Accès |
|---|---|---|
| `/` | Page d'accueil : accroche, recherche rapide, profils à la une | Public |
| `/musiciens` | Exploration : cartes de musiciens + filtres (instrument, genre, ville, niveau, objectif) | Public |
| `/musiciens/[id]` | Profil détaillé + bloc « Contact » (voir section 8) | Public (contact : connecté, avec profil) |
| `/inscription` | Création de compte | Non connecté (sinon redirection vers `/profil`) |
| `/connexion` | Connexion | Non connecté (sinon redirection vers `/profil`) |
| `/onboarding` | Création du profil, sur une seule page (voir section 6) | Connecté, sans profil (sinon redirection vers `/profil`) |
| `/profil` | Modification de son propre profil | Connecté, avec profil (sinon redirection vers `/onboarding`) |
| `/messages` | Demandes de contact reçues (Accepter / Refuser) et envoyées (statut) | Connecté, avec profil (sinon redirection vers `/onboarding`) |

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
  city        String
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

Relations plusieurs-à-plusieurs (instruments, genres, objectifs) : un musicien peut jouer de plusieurs instruments et un instrument a plusieurs musiciens.

## 4. Organisation du code

```
src/
├── app/
│   ├── layout.tsx                # structure commune (Header, Footer, polices)
│   ├── page.tsx                  # accueil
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
│   ├── onboarding/page.tsx       # création du profil
│   ├── profil/page.tsx           # modification du profil
│   ├── messages/page.tsx         # demandes de contact reçues et envoyées
│   └── api/auth/[...nextauth]/route.ts   # route API d'Auth.js (session, déconnexion…)
├── auth.ts                       # configuration d'Auth.js (Credentials, session JWT)
├── proxy.ts                      # protection des pages, avant leur affichage (voir section 7)
├── components/
│   ├── auth/                     # SignupForm, LoginForm
│   ├── contact/                  # ContactSection, ContactForm (profil), RequestList, RequestActions (/messages)
│   ├── layout/                   # Header, AccountMenu (liens et bouton selon l'état connecté), Footer
│   ├── musicians/                # MusicianCard, MusicianResults, FilterPanel
│   ├── profile/                  # ProfileForm (création et modification)
│   └── ui/                       # Avatar, Badge, FormField
├── generated/prisma/             # client Prisma généré (ignoré par Git)
└── lib/
    ├── db.ts                     # client Prisma partagé
    ├── musicians.ts              # lecture des musiciens et traduction des filtres en requête Prisma
    ├── contacts.ts               # lecture des demandes de contact (statut d'une paire, listes de /messages)
    ├── labels.ts                 # libellés affichés (niveaux, objectifs, statuts de demande)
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

## 9. Direction visuelle

- **Thème** : sombre, inspiré des plateformes musicales
- **Fond** : `#0B0B12` (presque noir, légère teinte violette) ; cartes `#15151F`
- **Accent principal** : violet électrique `#8B5CF6` ; accent secondaire : ambre `#F59E0B` (appels à l'action)
- **Texte** : `#F4F4F8` ; texte secondaire `#9A9AB0`
- **Typographie** : titres en police géométrique (ex. Space Grotesk), texte en Inter
- **Carte musicien** : avatar rond coloré, nom, ville, badges d'instruments, badges de genres, niveau, bouton « Voir le profil »
- **Accessibilité** : contraste suffisant, focus visibles, boutons de taille tactile sur mobile

## 10. Ordre de développement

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
7. Vidéo de démonstration

## 11. Améliorations futures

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
