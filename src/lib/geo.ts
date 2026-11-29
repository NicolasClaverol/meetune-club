// Calculs de distance pour la recherche par proximité. Fonctions « pures » :
// elles ne font que des calculs, sans base de données ni réseau.

export interface Point {
  latitude: number; // en degrés
  longitude: number;
}

/** Rayons proposés dans la recherche, en kilomètres. */
export const RADII_KM = [10, 30, 50, 100] as const;
export const DEFAULT_RADIUS_KM = 30;

const EARTH_RADIUS_KM = 6371;
// Un degré de latitude (nord-sud) mesure environ 111 km partout sur Terre.
const KM_PER_DEGREE = 111.32;

const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

/**
 * Rectangle de coordonnées qui contient le cercle de rayon radiusKm autour
 * de center. Il sert à la requête Prisma : la base ne lit que les profils de
 * ce rectangle, au lieu de tous les profils de France.
 * Un degré de longitude (est-ouest) rétrécit en allant vers les pôles :
 * environ 111 km à l'équateur, 78 km à Lyon. D'où la division par cos(latitude).
 */
export function boundingBox(center: Point, radiusKm: number) {
  const latDelta = radiusKm / KM_PER_DEGREE;
  const lonDelta = radiusKm / (KM_PER_DEGREE * Math.cos(toRadians(center.latitude)));
  return {
    minLatitude: center.latitude - latDelta,
    maxLatitude: center.latitude + latDelta,
    minLongitude: center.longitude - lonDelta,
    maxLongitude: center.longitude + lonDelta,
  };
}

/**
 * Distance « à vol d'oiseau » entre deux points, en kilomètres (formule de
 * Haversine). Elle tient compte de la courbure de la Terre, assimilée à une
 * sphère : précise à quelques dixièmes de pourcent, largement assez ici.
 */
export function distanceKm(a: Point, b: Point): number {
  const dLat = toRadians(b.latitude - a.latitude);
  const dLon = toRadians(b.longitude - a.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(a.latitude)) * Math.cos(toRadians(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h));
}

/** Distance affichée sur les cartes : « à 12 km », ou « à moins d'1 km ». */
export function formatDistance(km: number): string {
  return km < 1 ? "à moins d'1 km" : `à ${Math.round(km)} km`;
}

/**
 * Rayon lu dans l'adresse (?rayon=50). Une adresse peut être modifiée à la
 * main : toute valeur autre que 10, 30, 50 ou 100 donne le rayon par défaut.
 */
export function parseRadius(value: string | undefined): number {
  const radius = Number(value);
  return (RADII_KM as readonly number[]).includes(radius) ? radius : DEFAULT_RADIUS_KM;
}
