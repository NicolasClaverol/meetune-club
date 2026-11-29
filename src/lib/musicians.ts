// Lecture des musiciens dans la base. Les pages ne parlent pas à Prisma
// directement : elles passent par les fonctions de ce fichier.
import { cache } from "react";
import type { Prisma } from "@/generated/prisma/client";
import type { Level } from "@/generated/prisma/enums";
import { prisma } from "@/lib/db";
import { boundingBox, distanceKm, type Point } from "@/lib/geo";

// Les identifiants des listes de référence suivent l'ordre d'insertion du seed,
// choisi à la main (Guitare, Basse, Batterie…). Trier par id garde cet ordre,
// alors qu'un tri alphabétique en base peut mal placer les mots accentués
// (« Électro » rangé après « Rock » selon le réglage de PostgreSQL).
const byListOrder = { orderBy: { id: "asc" } } as const;

// Données liées à charger avec chaque profil. Sans « include », Prisma ne
// renvoie que les colonnes de la table Profile, sans instruments ni genres.
// On ne garde que le nom de chaque élément lié.
const musicianInclude = {
  instruments: { select: { name: true }, ...byListOrder },
  genres: { select: { name: true }, ...byListOrder },
  goals: { select: { name: true }, ...byListOrder },
} satisfies Prisma.ProfileInclude;

// Type d'un musicien tel que renvoyé par la requête ci-dessus, calculé par
// Prisma : il suit automatiquement le schéma, pas besoin de l'écrire à la main.
export type Musician = Prisma.ProfileGetPayload<{ include: typeof musicianInclude }>;

// Tous les critères sont facultatifs : undefined = pas de filtre.
export interface MusicianFilters {
  instrument?: string;
  genre?: string;
  /** Texte contenu dans le nom de la ville (recherche sans commune choisie). */
  city?: string;
  level?: Level;
  goal?: string;
  /** Recherche par proximité : musiciens à moins de radiusKm du centre. */
  near?: { center: Point; radiusKm: number };
}

/** Musicien, avec sa distance quand une recherche par proximité est active. */
export type MusicianResult = Musician & { distanceKm?: number };

/**
 * Musiciens correspondant à TOUS les critères donnés : triés par distance si
 * une recherche par proximité est active, sinon par nom.
 */
export async function getMusicians(filters: MusicianFilters): Promise<MusicianResult[]> {
  // On construit le filtre (« where ») critère par critère, et on n'ajoute un
  // critère que s'il est renseigné. Attention au piège : écrire
  // { some: { name: undefined } } ne voudrait pas dire « pas de filtre » mais
  // « au moins un instrument, peu importe lequel », ce qui exclurait les
  // profils sans instrument. D'où les « if » plutôt qu'un objet écrit d'un bloc.
  // Prisma combine les critères avec un ET : un musicien doit tous les remplir.
  const where: Prisma.ProfileWhereInput = {};

  // Relations plusieurs-à-plusieurs : « some » = au moins un élément lié
  // porte ce nom (ex. : au moins un de ses instruments s'appelle « Guitare »).
  if (filters.instrument) where.instruments = { some: { name: filters.instrument } };
  if (filters.genre) where.genres = { some: { name: filters.genre } };
  if (filters.goal) where.goals = { some: { name: filters.goal } };

  // Le niveau est une colonne simple : comparaison directe.
  if (filters.level) where.level = filters.level;

  if (filters.near) {
    // Proximité, étape 1 (dans la base) : seulement les profils dont les
    // coordonnées sont dans le RECTANGLE qui entoure le cercle de recherche.
    // C'est une comparaison simple (entre min et max), que PostgreSQL fait
    // vite. Les profils sans coordonnées (créés avant la recherche par
    // proximité, latitude NULL) ne remplissent pas ces conditions : ils sont
    // exclus, car on ne peut pas calculer leur distance.
    const box = boundingBox(filters.near.center, filters.near.radiusKm);
    where.latitude = { gte: box.minLatitude, lte: box.maxLatitude };
    where.longitude = { gte: box.minLongitude, lte: box.maxLongitude };
  } else if (filters.city) {
    // Ville : « contains » cherche le texte n'importe où dans le nom ("lyo"
    // trouve "Lyon") et mode "insensitive" ignore les majuscules.
    // Limite connue : les accents comptent ("beziers" ne trouve pas "Béziers").
    where.city = { contains: filters.city, mode: "insensitive" };
  }

  const musicians = await prisma.profile.findMany({
    where,
    include: musicianInclude,
    orderBy: { name: "asc" },
  });
  if (!filters.near) return musicians;

  // Proximité, étape 2 (dans le code) : la vraie distance de chaque profil
  // (formule de Haversine). On retire ceux qui sont dans les coins du
  // rectangle, donc hors du cercle, puis on trie du plus proche au plus loin.
  const { center, radiusKm } = filters.near;
  return musicians
    .flatMap((musician) => {
      // Toujours renseignées ici (filtre de l'étape 1) ; ce test le prouve à TypeScript.
      if (musician.latitude === null || musician.longitude === null) return [];
      const km = distanceKm(center, { latitude: musician.latitude, longitude: musician.longitude });
      return km <= radiusKm ? [{ ...musician, distanceKm: km }] : [];
    })
    .sort((a, b) => a.distanceKm - b.distanceKm);
}

/** Listes de référence (instruments, genres, objectifs) : filtres et formulaire de profil. */
export interface ReferenceLists {
  instruments: string[];
  genres: string[];
  goals: string[];
}

export async function getReferenceLists(): Promise<ReferenceLists> {
  // Les trois requêtes sont indépendantes : Promise.all les lance en même
  // temps au lieu d'attendre la fin de l'une pour lancer la suivante.
  const [instruments, genres, goals] = await Promise.all([
    prisma.instrument.findMany({ select: { name: true }, ...byListOrder }),
    prisma.genre.findMany({ select: { name: true }, ...byListOrder }),
    prisma.goal.findMany({ select: { name: true }, ...byListOrder }),
  ]);

  return {
    instruments: instruments.map(({ name }) => name),
    genres: genres.map(({ name }) => name),
    goals: goals.map(({ name }) => name),
  };
}

// Un seul profil, ou null si l'identifiant n'existe pas.
// cache() (de React) mémorise le résultat le temps d'une visite : la page de
// profil appelle cette fonction deux fois (pour le titre de l'onglet dans
// generateMetadata, puis pour le contenu), mais la base n'est interrogée qu'une fois.
export const getMusicianById = cache(async (id: string): Promise<Musician | null> => {
  return prisma.profile.findUnique({ where: { id }, include: musicianInclude });
});

/** Profil du compte connecté, ou null s'il n'a pas encore créé son profil. */
export async function getProfileByUserId(userId: string): Promise<Musician | null> {
  // userId est @unique dans le schéma : findUnique est possible (un compte = un profil).
  return prisma.profile.findUnique({ where: { userId }, include: musicianInclude });
}

/** Quelques profils pour l'aperçu de l'accueil : les premiers par ordre alphabétique. */
export async function getMusicianPreview(count: number): Promise<Musician[]> {
  // Profile n'a pas de date de création : sans migration, on ne peut pas
  // montrer « les derniers inscrits ». L'ordre alphabétique est stable et simple.
  return prisma.profile.findMany({
    include: musicianInclude,
    orderBy: { name: "asc" },
    take: count, // take = LIMIT en SQL : seulement les « count » premiers
  });
}
