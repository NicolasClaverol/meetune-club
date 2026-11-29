# Architecture et choix techniques

Document technique du projet (nom provisoire : Meetune Club). Il décrit les pages, le modèle de données, l'organisation du code, les choix techniques et la direction visuelle.

## 1. Pages

| Route | Rôle | Accès |
|---|---|---|
| `/` | Page d'accueil : accroche, recherche rapide, profils à la une | Public |
| `/musiciens` | Exploration : cartes de musiciens + filtres (instrument, genre, ville, niveau, objectif) | Public |
| `/musiciens/[id]` | Profil détaillé + bouton « Contacter » | Public (contact : connecté) |
| `/inscription` | Création de compte | Public |
| `/connexion` | Connexion | Public |
| `/onboarding` | Création du profil en étapes (instruments → genres → ville et niveau → bio) | Connecté |
| `/profil` | Édition de son propre profil | Connecté |
| `/messages` | Demandes de contact reçues et envoyées | Connecté |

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
│   ├── inscription/ connexion/ onboarding/ profil/ messages/   # à venir
│   └── api/                      # à venir : routes API (auth, contact)
├── components/
│   ├── layout/                   # Header, Footer
│   ├── musicians/                # MusicianCard, MusicianResults, FilterPanel
│   └── ui/                       # Avatar, Badge
├── generated/prisma/             # client Prisma généré (ignoré par Git)
└── lib/
    ├── db.ts                     # client Prisma partagé
    ├── musicians.ts              # lecture des musiciens et traduction des filtres en requête Prisma
    ├── labels.ts                 # libellés affichés (niveaux, objectifs)
    ├── search-params.ts          # lecture des paramètres d'URL
    └── auth.ts                   # à venir : configuration NextAuth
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
| **NextAuth** | Solution d'authentification éprouvée, évite de gérer soi-même les sessions. |
| **Contrainte d'unicité sur ContactRequest** | Empêche les doublons au niveau de la base, pas seulement dans l'interface. |
| **Avatars à initiales colorées** | Pas d'hébergement d'images au départ ; l'upload de photo devient une amélioration future. |

## 6. Direction visuelle

- **Thème** : sombre, inspiré des plateformes musicales
- **Fond** : `#0B0B12` (presque noir, légère teinte violette) ; cartes `#15151F`
- **Accent principal** : violet électrique `#8B5CF6` ; accent secondaire : ambre `#F59E0B` (appels à l'action)
- **Texte** : `#F4F4F8` ; texte secondaire `#9A9AB0`
- **Typographie** : titres en police géométrique (ex. Space Grotesk), texte en Inter
- **Carte musicien** : avatar rond coloré, nom, ville, badges d'instruments, badges de genres, niveau, bouton « Voir le profil »
- **Accessibilité** : contraste suffisant, focus visibles, boutons de taille tactile sur mobile

## 7. Ordre de développement

1. Initialiser le projet, le dépôt Git et le README
2. Composants d'interface avec `mock-data.ts` (accueil, cartes, filtres)
3. Page profil détaillé et responsive
4. Base de données, authentification, onboarding
   - fait : installation de Prisma, schéma et migration, client partagé, script de seed
   - fait : liste `/musiciens` et profil `/musiciens/[id]` lus depuis la base (suppression de `mock-data.ts`)
   - à faire : authentification (NextAuth), inscription, connexion, onboarding
5. Contact entre musiciens
6. Finitions : gestion d'erreurs, états vides, responsive, README final, section « Mon activité »
7. Vidéo de démonstration

## 8. Améliorations futures

- Carte interactive des musiciens autour de soi
- Extrait audio sur le profil
- Messagerie intégrée en temps réel
- Notifications par e-mail
- Photos de profil (Cloudinary)
- Profils de groupes qui recrutent
- Offre Premium et offre pro (écoles de musique, salles)
- Recherche libre par mot-clé (nom, présentation)
- Filtre par ville insensible aux accents (extension PostgreSQL `unaccent`)
- Adresses de profil lisibles (`/musiciens/lea-fontaine`), avec un champ `slug` unique
