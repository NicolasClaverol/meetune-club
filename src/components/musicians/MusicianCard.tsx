import Link from "next/link";
import Avatar from "@/components/ui/Avatar";
import Badge from "@/components/ui/Badge";
import InstrumentLabel from "@/components/ui/InstrumentLabel";
import { formatDistance } from "@/lib/geo";
import { cityLabel, LEVEL_LABELS } from "@/lib/labels";
import type { Musician } from "@/lib/musicians";

interface MusicianCardProps {
  musician: Musician;
  /** Niveau du titre (nom du musicien) : h2 sous le h1 de /musiciens, h3 sous un
   *  h2 de section sur l'accueil. Les titres doivent se suivre sans saut. */
  headingLevel?: "h2" | "h3";
  /** Distance en km, seulement pendant une recherche par proximité. */
  distanceKm?: number;
}

export default function MusicianCard({
  musician,
  headingLevel = "h2",
  distanceKm,
}: MusicianCardProps) {
  // Une variable avec une majuscule peut servir de balise JSX : <Heading> donne <h2> ou <h3>.
  const Heading = headingLevel;

  return (
    // h-full + flex-col : toutes les cartes d'une même ligne ont la même hauteur,
    // et mt-auto sur le bouton l'aligne en bas, quelle que soit la quantité de badges.
    <article className="flex h-full flex-col gap-4 rounded-2xl border border-white/10 bg-surface p-5">
      <div className="flex items-center gap-4">
        <Avatar name={musician.name} hue={musician.hue} />
        <div>
          <Heading className="text-lg font-bold">{musician.name}</Heading>
          <p className="text-sm text-muted">
            {cityLabel(musician.city, musician.department)}
            {/* « · à 12 km » : affiché seulement si une distance est connue. */}
            {distanceKm !== undefined && (
              <span className="text-foreground"> · {formatDistance(distanceKm)}</span>
            )}
          </p>
        </div>
      </div>

      <ul className="flex flex-wrap gap-2" aria-label="Instruments">
        {/* Chaque instrument est un objet { name } venu de la base (voir musicianInclude). */}
        {musician.instruments.map(({ name }) => (
          <li key={name}>
            <Badge variant="primary">
              <InstrumentLabel name={name} />
            </Badge>
          </li>
        ))}
      </ul>

      <ul className="flex flex-wrap gap-2" aria-label="Genres">
        {musician.genres.map(({ name }) => (
          <li key={name}>
            <Badge>{name}</Badge>
          </li>
        ))}
      </ul>

      <p className="text-sm text-muted">
        Niveau : <span className="text-foreground">{LEVEL_LABELS[musician.level]}</span>
      </p>

      <Link
        href={`/musiciens/${musician.id}`}
        // Sans ce label, un lecteur d'écran annoncerait 20 fois « Voir le profil »
        // sans dire de qui il s'agit.
        aria-label={`Voir le profil de ${musician.name}`}
        className="mt-auto flex min-h-11 items-center justify-center rounded-lg border border-primary font-semibold text-violet-200 transition-colors hover:bg-primary/20"
      >
        Voir le profil
      </Link>
    </article>
  );
}
