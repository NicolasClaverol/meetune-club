import Link from "next/link";
import MusicianCard from "@/components/musicians/MusicianCard";
import { Level } from "@/generated/prisma/enums";
import { GOAL_LABELS } from "@/lib/labels";
import { getMusicians } from "@/lib/musicians";
import { first, type SearchParams } from "@/lib/search-params";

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

export default async function MusicianResults({ searchParams }: MusicianResultsProps) {
  const params = await searchParams;

  // Traduction des noms français de l'URL vers les critères de getMusicians.
  // Un instrument ou un genre inconnu n'est pas vérifié ici : la base ne trouve
  // alors personne, et on affiche l'état « Aucun musicien trouvé ».
  const results = await getMusicians({
    instrument: first(params.instrument),
    genre: first(params.genre),
    city: first(params.ville)?.trim(),
    level: toLevel(first(params.niveau)),
    goal: toGoal(first(params.objectif)),
  });

  if (results.length === 0) {
    return (
      <div className="rounded-2xl border border-white/10 bg-surface px-6 py-12 text-center">
        <h2 className="text-xl font-bold">Aucun musicien trouvé</h2>
        <p className="mt-2 text-muted">
          Aucun profil ne correspond à tous ces critères. Essayez d&apos;en retirer un.
        </p>
        <Link
          href="/musiciens"
          className="mt-6 inline-flex min-h-11 items-center rounded-lg border border-primary/60 px-4 font-semibold text-violet-200 transition-colors hover:bg-primary/20"
        >
          Voir tous les musiciens
        </Link>
      </div>
    );
  }

  return (
    <>
      {/* role="status" : un lecteur d'écran annonce le nouveau nombre quand les filtres changent. */}
      <p role="status" className="text-muted">
        {results.length} {results.length === 1 ? "musicien trouvé" : "musiciens trouvés"}
      </p>

      {/* Mobile d'abord : 1 colonne, 2 dès la tablette (md), 3 sur grand écran (xl),
          car sur ordinateur le panneau de filtres occupe déjà la colonne de gauche. */}
      <ul className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
        {results.map((musician) => (
          <li key={musician.id}>
            <MusicianCard musician={musician} />
          </li>
        ))}
      </ul>
    </>
  );
}
