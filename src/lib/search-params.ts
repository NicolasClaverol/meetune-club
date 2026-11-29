// Objet des paramètres d'URL tel que Next.js le donne à une page.
export type SearchParams = { [key: string]: string | string[] | undefined };

// Un paramètre répété (?genre=Rock&genre=Jazz) arrive sous forme de tableau :
// on garde seulement la première valeur.
export function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/**
 * Adresse de /musiciens avec les mêmes paramètres, sauf un qui change
 * (ex. : rayon=50 pour « Élargir à 50 km »). Les filtres déjà choisis sont gardés.
 */
export function withParam(params: SearchParams, name: string, value: string): string {
  const query = new URLSearchParams();
  for (const [key, raw] of Object.entries(params)) {
    const current = first(raw);
    if (current !== undefined && current !== "" && key !== name) query.set(key, current);
  }
  query.set(name, value);
  return `/musiciens?${query}`;
}
