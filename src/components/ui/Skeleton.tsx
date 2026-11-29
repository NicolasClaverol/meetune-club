// Squelettes : blocs gris affichés pendant qu'une partie de page attend la base.
// Ils ont à peu près la taille du vrai contenu, pour que la page ne « saute »
// pas quand il arrive. Chacun est annoncé aux lecteurs d'écran par un texte
// (role="status"), et les blocs gris, décoratifs, leur sont masqués.

// motion-safe : l'animation est coupée si le visiteur a demandé moins
// d'animations dans les réglages de son système.
const block = "rounded-lg bg-white/10 motion-safe:animate-pulse";
const card = "rounded-2xl border border-white/10 bg-surface motion-safe:animate-pulse";

interface CardGridSkeletonProps {
  count: number;
  label: string;
  /** Colonnes selon la largeur, identiques à la vraie grille de la page. */
  columns: string;
}

/** Grille de cartes de musiciens (accueil, /musiciens). */
export function CardGridSkeleton({ count, label, columns }: CardGridSkeletonProps) {
  return (
    <div role="status">
      <span className="sr-only">{label}</span>
      <div aria-hidden="true" className={`grid grid-cols-1 gap-6 ${columns}`}>
        {Array.from({ length: count }, (_, index) => (
          <div key={index} className={`h-72 ${card}`} />
        ))}
      </div>
    </div>
  );
}

/** Formulaire de profil (/onboarding, /profil). */
export function FormSkeleton({ label }: { label: string }) {
  return (
    <div role="status" className="rounded-2xl border border-white/10 bg-surface p-6 sm:p-8">
      <span className="sr-only">{label}</span>
      <div aria-hidden="true" className="flex flex-col gap-6">
        {/* Nom, ville : libellé + champ. */}
        {[0, 1].map((index) => (
          <div key={index} className="flex flex-col gap-2">
            <div className={`h-4 w-24 ${block}`} />
            <div className={`h-11 w-full ${block}`} />
          </div>
        ))}
        {/* Niveau, instruments, genres : libellé + rangée d'étiquettes. */}
        {[0, 1, 2].map((index) => (
          <div key={index} className="flex flex-col gap-2">
            <div className={`h-4 w-28 ${block}`} />
            <div className="flex flex-wrap gap-2">
              {/* Classes écrites en entier : Tailwind ne repère pas une classe
                  construite par morceaux (ex. `w-${n}`). */}
              {["w-20", "w-24", "w-16", "w-28"].map((width) => (
                <div key={width} className={`h-11 ${width} ${block}`} />
              ))}
            </div>
          </div>
        ))}
        {/* Présentation. */}
        <div className={`h-32 w-full ${block}`} />
      </div>
    </div>
  );
}

/** Listes de demandes de contact (/messages). */
export function RequestListSkeleton({ label }: { label: string }) {
  return (
    <div role="status" className="flex flex-col gap-10">
      <span className="sr-only">{label}</span>
      {/* Deux sections (reçues, envoyées), chacune avec un titre et une carte. */}
      {[0, 1].map((index) => (
        <div key={index} aria-hidden="true">
          <div className={`h-7 w-56 ${block}`} />
          <div className={`mt-3 h-36 ${card}`} />
        </div>
      ))}
    </div>
  );
}
