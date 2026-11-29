# Meetune Club — Trouve les musiciens qui te ressemblent

> Nom retenu pour l'instant ; à revérifier (domaine, marque) avant un éventuel lancement réel.

Meetune Club est une plateforme de mise en relation entre musiciens et groupes. Elle permet de trouver des partenaires musicaux selon l'instrument, le style, la ville et le niveau.

🎥 **Vidéo de démonstration** : _lien YouTube non répertorié à ajouter_
🌐 **Site en ligne** : https://meetune-club.vercel.app

---

## Le problème

Les musiciens, surtout les débutants, ont du mal à trouver d'autres musiciens près de chez eux : les groupes Facebook sont désorganisés et les sites existants sont peu pratiques (annonces textuelles, pas de vrais profils, interface datée).

## La solution

Une plateforme moderne avec des profils musiciens riches, une recherche par filtres et une mise en relation simple.

## Fonctionnalités

- Exploration des profils de musiciens sous forme de cartes
- Recherche avec filtres combinables (instrument, genre, ville, niveau, objectif), partageable par l'adresse de la page
- Recherche par proximité : choix de la commune dans une liste de suggestions, musiciens dans un rayon de 10, 30, 50 ou 100 km, triés par distance (« à 12 km »)
- Page de profil détaillé
- Inscription par e-mail et mot de passe, avec messages d'erreur sous chaque champ
- Connexion et déconnexion, connexion automatique après l'inscription
- Créer et modifier son profil (nom, commune choisie dans une liste de suggestions et vérifiée par le serveur, niveau, présentation, instruments, genres, objectifs, lien YouTube facultatif)
- Prise de contact entre musiciens : demande avec un court message depuis un profil, réponse (accepter ou refuser) sur la page Messages, adresses e-mail échangées seulement après acceptation
- Pages protégées : le profil et les messages sont réservés aux musiciens connectés
- Page d'accueil : recherche par ville, présentation en trois étapes, aperçu de quelques profils
- Page « introuvable » en français, messages d'erreur clairs et squelettes pendant les chargements
- Interface responsive (mobile, tablette et ordinateur), vérifiée à 320, 375, 768 et 1280 px

## Accessibilité

Contrôles de base effectués (pas un audit complet) :

- Lien « Aller au contenu » au premier appui sur Tab, pour sauter l'en-tête
- Contour de focus violet visible sur tous les éléments au clavier
- Contrastes mesurés selon les règles WCAG : au moins 4,5:1 pour les textes, 3:1 pour les bordures de champs et le contour de focus
- Un seul titre principal par page, titres sans saut de niveau
- Champs de formulaire avec libellé, messages d'erreur reliés au champ concerné
- Zones cliquables d'au moins 44 px de haut, animations coupées si le système le demande

## Service externe : API des communes

Les suggestions de communes et la recherche par proximité utilisent l'API publique [geo.api.gouv.fr](https://geo.api.gouv.fr), un service de l'État, gratuit et sans clé.

- **Depuis le navigateur du visiteur** (suggestions pendant la saisie) : l'API reçoit les lettres tapées dans le champ « Ville » ou « Commune », ainsi que l'adresse IP du visiteur, comme pour toute requête sur internet.
- **Depuis notre serveur** : l'API reçoit le code ou le nom de la commune, à l'enregistrement d'un profil et lors d'une recherche par proximité.
- Aucune autre donnée n'est envoyée : ni nom, ni adresse e-mail, ni contenu du profil.

## Stack technique

| Technologie | Rôle |
|---|---|
| Next.js | Framework (App Router) |
| Tailwind CSS | Mise en forme |
| Prisma + PostgreSQL (Neon) | Base de données |
| Auth.js (NextAuth v5) + bcryptjs | Authentification et hachage des mots de passe |

## Installation et lancement

```bash
git clone <url-du-repo>
cd meetune-club
npm install
npm run dev
```

Le site est ensuite accessible sur http://localhost:3000.

## Architecture et choix techniques

- **Next.js (App Router) et TypeScript** : pages rendues côté serveur, qui lisent la base à chaque visite ; les parties qui dépendent du visiteur ou de la base s'affichent dans des `Suspense`, avec un squelette pendant le chargement.
- **Server Actions avec `useActionState`** : chaque formulaire (inscription, connexion, profil, contact) appelle une fonction serveur sans route API à écrire ; les erreurs reviennent sous les champs, et les formulaires fonctionnent aussi sans JavaScript.
- **Prisma et PostgreSQL (Neon)** : schéma lisible, types générés, et contraintes en base (e-mail unique, un profil par compte, une demande par paire de musiciens) qui protègent même en cas d'envois simultanés.
- **Auth.js (NextAuth v5) avec session JWT** : connexion par e-mail et mot de passe haché avec bcryptjs ; la session est un cookie chiffré, sans table ni requête en base. Version bêta épinglée, choix expliqué dans la documentation.
- **Protection en deux couches** : `proxy.ts` redirige les visiteurs non connectés avant l'affichage des pages réservées ; `requireUserId()` revérifie la session dans chaque page réservée et chaque Server Action, et l'identifiant vient toujours de la session, jamais du formulaire.
- **API geo.api.gouv.fr pour la proximité** : les suggestions de communes sont demandées par le navigateur, et le serveur revérifie la commune choisie auprès de l'API. La recherche lit en base les profils d'un rectangle de coordonnées, puis calcule la distance exacte (formule de Haversine) et trie dans le code.
- **Accessibilité** : lien d'évitement, focus visible, contrastes mesurés, titres hiérarchisés et champ de commune conforme au modèle « combobox » de WAI-ARIA.

Détail de chaque choix : [docs/ARCHITECTURE.md, section 5 « Choix techniques et justifications »](docs/ARCHITECTURE.md#5-choix-techniques-et-justifications), complétée par les sections 6 à 10.

## Modèle de données

Base PostgreSQL décrite dans `prisma/schema.prisma` :

- **User** : le compte de connexion (e-mail unique, mot de passe haché avec bcrypt, date de création).
- **Profile** : le profil public du musicien (nom, commune, niveau, présentation, lien YouTube facultatif, teinte de l'avatar). Relation un-à-un avec `User` : `userId` est unique, donc un compte a au plus un profil.
- **Instrument**, **Genre** et **Goal** : listes de référence, reliées à `Profile` par des relations plusieurs-à-plusieurs (un musicien joue de plusieurs instruments, un instrument a plusieurs musiciens).
- **ContactRequest** : une demande de contact d'un compte (`fromId`) vers un autre (`toId`), avec un message et un statut (`PENDING`, `ACCEPTED` ou `DECLINED`). La contrainte `@@unique([fromId, toId])` interdit une deuxième demande à la même personne.
- **Localisation du profil** : `city` (nom affiché) et quatre champs facultatifs, vérifiés auprès de geo.api.gouv.fr : `cityCode` (code INSEE), `latitude` et `longitude` (centre de la commune), `department` (code du département). Ils sont facultatifs car les profils créés avant la recherche par proximité n'en ont pas.
- **Énumérations** : `Level` (`DEBUTANT`, `INTERMEDIAIRE`, `CONFIRME`, `PRO`) et `RequestStatus`.

Détail et schéma complet : [docs/ARCHITECTURE.md, section 3 « Modèle de données (Prisma) »](docs/ARCHITECTURE.md#3-modèle-de-données-prisma).

## Limites connues

- Sans commune choisie dans les suggestions, le filtre par nom de ville tient compte des accents (« beziers » ne trouve pas « Béziers »).
- Distances calculées depuis le centre de la commune, à vol d'oiseau, et non depuis une adresse précise.
- Profils créés avant la recherche par proximité : sans coordonnées, ils n'apparaissent pas dans les recherches par distance tant que leur propriétaire n'a pas choisi sa commune dans la liste.
- Dépendance à une API externe : si elle ne répond pas, les suggestions sont indisponibles, l'enregistrement d'un changement de commune est refusé, et la recherche revient au filtre par nom de ville.
- Communes françaises seulement (y compris l'outre-mer).
- Session JWT non révocable : une session ouverte reste valable jusqu'à son expiration (30 jours) ; on ne peut pas la fermer à distance, par exemple après un vol de mot de passe.
- Pas de limite du nombre de demandes de contact envoyées : un compte pourrait écrire à tous les musiciens (risque de spam).
- Pas de notification : il faut ouvrir la page Messages pour voir ses nouvelles demandes et les réponses.
- Une demande refusée ne peut pas être renvoyée (une seule demande par paire de musiciens).
- Après la connexion, on arrive sur la liste des musiciens, et non sur le profil qu'on voulait contacter.

## Mon activité

> Simulation de mon activité de développeur web freelance après la formation.
> Les chiffres viennent du simulateur Believemy « Combien facturer » (barèmes 2026,
> calcul du 29 novembre 2026). Ce sont des hypothèses, pas des résultats réels.

### 1. Statut et cible

- Statut : micro-entrepreneur, activité libérale (BNC), en franchise de TVA au départ.
- Lieu : Montpellier, avec des clients locaux et à distance.
- Cible : artisans, petits commerces, restaurateurs, associations et artistes
  qui n'ont pas de site ou ont un site vieillissant.
- Base de départ : mon site professionnel (nicolasclaverol.com) présente déjà mes offres.

### 2. Simulation « Combien facturer »

Hypothèses : seul, sans enfant, aucun autre revenu, imposition au barème,
100 € de frais par mois (hébergement, domaine, outils, assurance),
4 jours facturés par semaine (le 5e jour sert à la prospection, aux devis
et à la comptabilité).

| Élément | Résultat |
|---|---|
| Objectif | 2 500 € nets par mois |
| Jours facturés par an | 181 |
| Chiffre d'affaires à réaliser | 44 694 € par an (3 725 € par mois) |
| Cotisations sociales | 11 442 € |
| Impôt sur le revenu | 1 963 € |
| Contribution à la formation professionnelle | 89 € |
| Frais | 1 200 € |
| Reste | 30 000 € par an |
| **Tarif minimum** | **247 € par jour, hors taxe** |

### 3. Ce que cela implique pour mes tarifs

Mes offres sont au forfait. En les comparant au tarif minimum de 247 € par jour,
je sais combien de jours je peux y passer sans perdre d'argent :

| Offre | Prix à partir de | Jours de travail maximum |
|---|---|---|
| Assistant sur site existant | 800 € | 3,2 jours |
| Site vitrine Essentiel | 900 € | 3,6 jours |
| Site Pro + gestion autonome | 1 200 € | 4,9 jours |
| Site Pro + assistant automatique | 1 300 € | 5,3 jours |
| Site e-commerce | 1 800 € | 7,3 jours |
| Refonte et maintenance | sur devis | selon le devis |

Avec un prix moyen d'environ 1 200 €, il faut environ 37 projets par an,
soit 3 par mois, pour atteindre 44 694 €.
Les prix « à partir de » sont des planchers : un projet plus complexe
se facture plus cher, ce qui laisse de la marge.

### 4. Premiers clients visés

- Artisans du bâtiment et de services (plombiers, électriciens, coiffeurs…).
- Restaurateurs et petits commerces de proximité.
- Associations, musiciens et artistes qui veulent présenter leur travail.

### 5. Comment les trouver

- Référencement local : une page par métier et par ville, et une fiche Google Business Profile.
- Portfolio en ligne : ce projet (Meetune Club) montre ce que je sais construire.
- Bouche-à-oreille et réseau professionnel local.
- Démarchage de proximité : cartes de visite et courts échanges avec les commerçants.

### 6. Points de vigilance

- **Seuil de TVA** : 44 694 € dépasse le seuil de la franchise (41 250 € la première année).
  Dans ce scénario, je devrais facturer la TVA en cours d'année.
  Il faudra l'anticiper dans mes devis.
- **Plafond de la micro** : 83 600 € pour les prestations de services.
  Avec 44 694 €, j'en suis à environ 53 %.
- **Prospection** : 1 jour par semaine y est consacré, ce qui est pris en compte dans le calcul.

### 7. Meetune Club dans cette activité

Meetune Club est un projet vitrine : il prouve mes compétences (Next.js, base de
données, authentification, accessibilité) et alimente mon portfolio.

## Améliorations futures

- Carte interactive des musiciens autour de soi
- Extrait audio sur le profil
- Messagerie intégrée
- Notifications par e-mail
- Recherche libre par mot-clé dans le nom et la présentation des musiciens
- Recherche de ville insensible aux accents (extension PostgreSQL `unaccent`)
- Migration de l'authentification vers Better Auth : Auth.js v5 est encore en bêta et ne reçoit plus que des correctifs de sécurité
- Mot de passe oublié (lien de réinitialisation par e-mail)
- Suppression de son compte
- Branche de développement de la base séparée de celle du site en ligne
- Tri par distance directement dans la base (SQL), utile avec beaucoup de profils
- Communes d'autres pays (Belgique, Suisse…)
- Vrai code HTTP 404 pour un profil introuvable : aujourd'hui la page « introuvable » s'affiche bien, mais avec un code 200, car la page est envoyée en streaming
