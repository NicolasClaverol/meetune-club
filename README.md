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

_À compléter au fil du développement : pourquoi chaque technologie, organisation des dossiers, gestion des données._

## Modèle de données

_À compléter._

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

## Mon activité

> Cette section est une simulation : elle décrit l'activité que je compte lancer à l'issue de ma formation. Les chiffres sont des hypothèses de travail.

### Statut envisagé

_À compléter : micro-entreprise, et pourquoi._

### Tarif journalier (simulation)

_À compléter avec les résultats de l'outil [Combien facturer](https://believemy.com/fr/outils/combien-facturer) : objectif net, chiffre d'affaires annuel, cotisations, tarif par jour, reste après cotisations._

### Prix du produit

_À compléter : offre gratuite, offre Premium, offre pro._

### Premiers clients visés

_À compléter : cibles et canaux pour les trouver._
