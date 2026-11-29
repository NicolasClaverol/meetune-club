import Link from "next/link";
import MusicianCard from "@/components/musicians/MusicianCard";
import { Level } from "@/generated/prisma/enums";
import { getCommuneForSearch } from "@/lib/communes";
import { parseRadius, RADII_KM } from "@/lib/geo";
import { cityLabel, GOAL_LABELS } from "@/lib/labels";
import { getMusicians } from "@/lib/musicians";
import { first, withParam, type SearchParams } from "@/lib/search-params";

interface MusicianResultsProps {
  searchParams: Promise<SearchParams>;
}

// Une URL peut être modifiée à la main : on vérifie que la valeur fait bien
// partie des niveaux et objectifs connus. Sinon, le filtre est ignoré.
// Le niveau est en minuscules dans l'URL (?niveau=confirme, plus lisible) et en
// majuscules dans la base (CONFIRME) : on convertit avant de comparer.
function toLevel(value: string | undefined): Level | undefined {
  const upper = value?.toUpperCase();
  return Object.values(Level).find((level) => level === upper);
}

function toGoal(value: string | undefined): string | undefined {
  return value !== undefined && Object.hasOwn(GOAL_LABELS, value) ? value : undefined;
}

// Recherche par proximité : la commune choisie dans les suggestions (code
// INSEE dans l'adresse) est retrouvée auprès de l'API, en cache. Renvoie le
// critère « near » de getMusicians, ou un avertissement si l'API ne répond pas.
async function resolveNear(code: string | undefined, radiusKm: number) {
  if (!code) return { near: undefined, commune: undefined, apiDown: false };
  try {
    const commune = await getCommuneForSearch(code);
    // Code inconnu (adresse modifiée à la main) : pas de recherche par distance.
    if (!commune) return { near: undefined, commune: undefined, apiDown: false };
    return { near: { center: commune, radiusKm }, commune, apiDown: false };
  } catch (error) {
    // API injoignable : on se rabat sur le filtre texte (paramètre ville),
    // en prévenant le visiteur au-dessus des résultats.
    console.error("Recherche par distance indisponible :", error);
    return { near: undefined, commune: undefined, apiDown: true };
  }
}

export default async function MusicianResults({ searchParams }: MusicianResultsProps) {
  const params = await searchParams;
  const ville = first(params.ville)?.trim();
  const radiusKm = parseRadius(first(params.rayon));
  const { near, commune, apiDown } = await resolveNear(first(params.commune), radiusKm);

  // Traduction des noms français de l'URL vers les critères de getMusicians.
  // Un instrument ou un genre inconnu n'est pas vérifié ici : la base ne trouve
  // alors personne, et on affiche l'état « Aucun musicien trouvé ».
  // Avec une commune : recherche par distance. Sans commune (pas de suggestion
  // choisie, navigateur sans JavaScript, ancien lien, API en panne) : le texte
  // « ville » filtre les noms de ville, comme avant.
  const results = await getMusicians({
    instrument: first(params.instrument),
    genre: first(params.genre),
    city: ville,
    level: toLevel(first(params.niveau)),
    goal: toGoal(first(params.objectif)),
    near,
  });

  // « à moins de 30 km de Lyon (69) », affiché avec le nombre de résultats.
  const area = commune
    ? ` à moins de ${radiusKm} km de ${cityLabel(commune.name, commune.department)}`
    : "";

  // Avertissement affiché si la recherche par distance a dû être remplacée.
  const fallbackNotice = apiDown && (
    <p className="mb-4 rounded-lg bg-primary/10 px-4 py-3">
      La recherche par distance est momentanément indisponible
      {ville ? <> : résultats pour les villes dont le nom contient « {ville} »</> : null}.
    </p>
  );

  if (results.length === 0) {
    // Rayon suivant (30 → 50 → 100), pour proposer d'élargir la recherche.
    const widerRadius = RADII_KM.find((radius) => radius > radiusKm);
    const widerHref = commune && widerRadius ? withParam(params, "rayon", String(widerRadius)) : null;

    return (
      <>
        {fallbackNotice}
        <div className="rounded-2xl border border-white/10 bg-surface px-6 py-12 text-center">
          <h2 className="text-xl font-bold">Aucun musicien trouvé{area}</h2>
          <p className="mt-2 text-muted">
            {commune
              ? "Élargissez le rayon de recherche, ou retirez un critère."
              : "Aucun profil ne correspond à tous ces critères. Essayez d'en retirer un."}
          </p>
          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            {widerHref && (
              <Link
                href={widerHref}
                className="inline-flex min-h-11 items-center justify-center rounded-lg bg-accent px-4 font-semibold text-background transition-colors hover:bg-amber-400"
              >
                Élargir à {widerRadius} km
              </Link>
            )}
            <Link
              href="/musiciens"
              className="inline-flex min-h-11 items-center justify-center rounded-lg border border-primary px-4 font-semibold text-violet-200 transition-colors hover:bg-primary/20"
            >
              Voir tous les musiciens
            </Link>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      {fallbackNotice}
      {/* role="status" : un lecteur d'écran annonce le nouveau nombre quand les filtres changent. */}
      <p role="status" className="text-muted">
        {results.length} {results.length === 1 ? "musicien trouvé" : "musiciens trouvés"}
        {area}
        {commune && ", du plus proche au plus loin"}
      </p>

      {/* Mobile d'abord : 1 colonne, 2 dès la tablette (md), 3 sur grand écran (xl),
          car sur ordinateur le panneau de filtres occupe déjà la colonne de gauche. */}
      <ul className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
        {results.map((musician) => (
          <li key={musician.id}>
            <MusicianCard musician={musician} distanceKm={musician.distanceKm} />
          </li>
        ))}
      </ul>
    </>
  );
}
