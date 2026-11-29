// Accès à l'API publique des communes françaises (geo.api.gouv.fr), gratuite et
// sans clé. Ce fichier est utilisé par le serveur pour VÉRIFIER une commune :
// nom, département et coordonnées viennent toujours de l'API, jamais du formulaire.
// (Les suggestions pendant la saisie sont demandées directement par le
// navigateur : voir CommuneCombobox.)

import { cacheLife } from "next/cache";
import { GEO_API_URL } from "@/lib/geo-api";

// Au-delà de 4 secondes sans réponse, on abandonne et on prévient le visiteur,
// plutôt que de le laisser attendre indéfiniment.
const TIMEOUT_MS = 4000;

/** Commune vérifiée, telle que renvoyée par l'API. */
export interface Commune {
  code: string; // code INSEE (« 69123 »)
  name: string; // « Lyon »
  department: string; // « 69 »
  latitude: number;
  longitude: number;
}

/** L'API ne répond pas (délai dépassé, panne, réseau) : à distinguer d'une commune inexistante. */
export class CommuneServiceError extends Error {}

// Code INSEE : 5 chiffres, ou 2A / 2B suivi de 3 chiffres pour la Corse.
// Vérifié AVANT l'appel : une valeur trafiquée n'est jamais envoyée à l'API.
const CODE_FORMAT = /^(\d{5}|2[AB]\d{3})$/;

// Forme brute renvoyée par l'API. Attention à l'ordre des coordonnées en
// GeoJSON : [longitude, latitude], et non l'inverse.
interface ApiCommune {
  nom: string;
  code: string;
  codeDepartement: string;
  centre?: { coordinates: [number, number] };
  population?: number;
}

const FIELDS = "nom,code,codeDepartement,centre,population";

async function callApi(path: string): Promise<Response> {
  try {
    return await fetch(`${GEO_API_URL}${path}`, { signal: AbortSignal.timeout(TIMEOUT_MS) });
  } catch (error) {
    // Délai dépassé ou réseau coupé.
    throw new CommuneServiceError("API des communes injoignable", { cause: error });
  }
}

function toCommune(api: ApiCommune): Commune | null {
  // Une commune sans centre ne peut pas servir à la recherche par distance.
  if (!api.centre) return null;
  const [longitude, latitude] = api.centre.coordinates;
  return { code: api.code, name: api.nom, department: api.codeDepartement, latitude, longitude };
}

/**
 * Commune correspondant à un code INSEE, ou null si le code n'existe pas.
 * Lève CommuneServiceError si l'API ne répond pas.
 */
export async function getCommuneByCode(code: string): Promise<Commune | null> {
  if (!CODE_FORMAT.test(code)) return null;

  const response = await callApi(`/communes/${code}?fields=${FIELDS}`);
  if (response.status === 404) return null; // code inconnu
  if (!response.ok) throw new CommuneServiceError(`API des communes : erreur ${response.status}`);
  return toCommune(await response.json());
}

// « Saint-Étienne », « saint etienne » et « SAINT ETIENNE » deviennent
// « saint etienne » : on compare les noms sans majuscules, accents ni tirets.
function normalize(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "") // accents
    .replace(/[-'’]/g, " ") // tirets et apostrophes
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Commune portant exactement ce nom (aux majuscules, accents et tirets près).
 * S'il y a des homonymes (Saint-Denis…), on retient la plus peuplée.
 * Sert quand aucune suggestion n'a été choisie (navigateur sans JavaScript,
 * ou nom tapé sans cliquer sur une suggestion). null si aucun nom ne correspond.
 * Lève CommuneServiceError si l'API ne répond pas.
 */
export async function findCommuneByName(name: string): Promise<Commune | null> {
  const params = new URLSearchParams({ nom: name, fields: FIELDS, boost: "population", limit: "20" });
  const response = await callApi(`/communes?${params}`);
  if (!response.ok) throw new CommuneServiceError(`API des communes : erreur ${response.status}`);

  const target = normalize(name);
  const exact = ((await response.json()) as ApiCommune[])
    .filter((commune) => normalize(commune.nom) === target)
    .sort((a, b) => (b.population ?? 0) - (a.population ?? 0));
  return exact.length > 0 ? toCommune(exact[0]) : null;
}

/**
 * Comme getCommuneByCode, mais le résultat est mis en cache : une recherche
 * par proximité n'interroge l'API qu'une fois par commune, puis réutilise la
 * réponse. Une commune ne bouge pas : « weeks » la garde jusqu'à 30 jours.
 * Une erreur (API injoignable) n'est pas mise en cache : la recherche
 * suivante réessaie.
 */
export async function getCommuneForSearch(code: string): Promise<Commune | null> {
  "use cache";
  cacheLife("weeks");
  return getCommuneByCode(code);
}
