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

- [ ] Inscription et connexion
- [ ] Création et édition de son profil (instruments, genres, ville, niveau, bio)
- [ ] Exploration des profils sous forme de cartes
- [ ] Recherche avec filtres (instrument, genre, ville, niveau)
- [ ] Prise de contact entre musiciens
- [ ] Interface responsive (mobile et ordinateur)

## Stack technique

| Technologie | Rôle |
|---|---|
| Next.js | Framework (App Router) |
| Tailwind CSS | Mise en forme |
| _À compléter_ | Base de données |
| _À compléter_ | Authentification |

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

- Filtre par ville : les majuscules sont ignorées, mais pas les accents (« beziers » ne trouve pas « Béziers »).

## Améliorations futures

- Carte interactive des musiciens autour de soi
- Extrait audio sur le profil
- Messagerie intégrée
- Notifications par e-mail
- Recherche libre par mot-clé dans le nom et la présentation des musiciens
- Recherche de ville insensible aux accents (extension PostgreSQL `unaccent`)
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
