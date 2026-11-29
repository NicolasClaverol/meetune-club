import Link from "next/link";
import { Suspense } from "react";
import MusicianCard from "@/components/musicians/MusicianCard";
import { getMusicianPreview } from "@/lib/musicians";
import { getSessionUser } from "@/lib/session";

const PREVIEW_COUNT = 3;

const primaryButton =
  "flex min-h-11 items-center justify-center rounded-lg bg-accent px-6 font-semibold text-background transition-colors hover:bg-amber-400";
const secondaryButton =
  "flex min-h-11 items-center justify-center rounded-lg border border-primary/60 px-6 font-semibold text-violet-200 transition-colors hover:bg-primary/20";

// Les trois étapes de « Comment ça marche ».
const steps = [
  {
    title: "Créez votre profil",
    text: "Instruments, styles, ville, niveau et ce que vous cherchez : en une seule page.",
  },
  {
    title: "Trouvez des musiciens",
    text: "Filtrez par instrument, genre, ville, niveau ou objectif pour trouver les bons partenaires.",
  },
  {
    title: "Contactez-les",
    text: "Envoyez un court message. Si la personne accepte, vous échangez vos adresses e-mail.",
  },
];

// Boutons selon le visiteur : ils lisent la session, donc ils sont affichés
// dans un Suspense (voir plus bas), comme la partie « compte » de l'en-tête.
async function HomeActions() {
  const user = await getSessionUser();

  return (
    <div className="flex flex-col gap-3 sm:flex-row">
      {user ? (
        // /profil renvoie lui-même vers /onboarding si le profil n'existe pas encore.
        <Link href="/profil" className={primaryButton}>
          Mon profil
        </Link>
      ) : (
        <Link href="/inscription" className={primaryButton}>
          Créer mon profil
        </Link>
      )}
      <Link href="/musiciens" className={secondaryButton}>
        Explorer les musiciens
      </Link>
    </div>
  );
}

// Aperçu de quelques profils de la base.
async function MusicianPreview() {
  // Si la base ne répond pas, seul cet aperçu est remplacé par un message :
  // le reste de l'accueil (recherche, explications) reste utilisable.
  let musicians;
  try {
    musicians = await getMusicianPreview(PREVIEW_COUNT);
  } catch (error) {
    console.error("Erreur pendant la lecture de l'aperçu des musiciens :", error);
    return <p className="text-muted">Les profils ne peuvent pas être affichés pour le moment.</p>;
  }

  // Base vide : rien à montrer, le lien « Voir tous les musiciens » suffit.
  if (musicians.length === 0) return null;

  return (
    <ul className="grid grid-cols-1 gap-6 md:grid-cols-3">
      {musicians.map((musician) => (
        <li key={musician.id}>
          {/* h3 : le nom est sous le titre h2 de la section. */}
          <MusicianCard musician={musician} headingLevel="h3" />
        </li>
      ))}
    </ul>
  );
}

// Squelette de l'aperçu, de la taille des vraies cartes, pendant la lecture en base.
function PreviewSkeleton() {
  return (
    <div role="status" className="grid grid-cols-1 gap-6 md:grid-cols-3">
      <span className="sr-only">Chargement des profils…</span>
      {Array.from({ length: PREVIEW_COUNT }, (_, index) => (
        <div
          key={index}
          aria-hidden="true"
          className="h-72 rounded-2xl border border-white/10 bg-surface motion-safe:animate-pulse"
        />
      ))}
    </div>
  );
}

export default function Home() {
  return (
    <>
      <section className="mx-auto max-w-6xl px-4 py-16 sm:py-24">
        <h1 className="max-w-2xl text-4xl font-bold sm:text-5xl">
          Trouvez les musiciens <span className="text-primary">avec qui jouer</span>
        </h1>
        <p className="mt-4 max-w-xl text-lg text-muted">
          Guitariste, batteuse, chanteur ou pianiste : créez votre profil et rencontrez des
          musiciens près de chez vous.
        </p>

        {/*
          Recherche par ville : formulaire GET, comme le panneau de filtres. Au clic
          sur « Chercher », le navigateur construit lui-même l'adresse
          /musiciens?ville=Lyon à partir du name du champ. Pas de JavaScript ni de
          code serveur : c'est la page /musiciens qui fait la recherche.
        */}
        <form method="get" action="/musiciens" className="mt-8 max-w-xl">
          <label htmlFor="accueil-ville" className="text-sm text-muted">
            Votre ville
          </label>
          <div className="mt-1 flex flex-col gap-3 sm:flex-row">
            <input
              id="accueil-ville"
              name="ville"
              type="text"
              placeholder="Ex. : Lyon"
              autoComplete="address-level2"
              className="min-h-11 w-full rounded-lg border border-white/10 bg-background px-3 text-foreground placeholder:text-muted"
            />
            {/* Style secondaire : l'appel à l'action principal (ambre) reste
                « Créer mon profil », juste en dessous. */}
            <button type="submit" className={`${secondaryButton} shrink-0`}>
              Chercher
            </button>
          </div>
        </form>

        <div className="mt-6">
          {/* Emplacement de même hauteur que les boutons (44 px, deux lignes sur mobile). */}
          <Suspense fallback={<div aria-hidden="true" className="h-[100px] sm:h-11" />}>
            <HomeActions />
          </Suspense>
        </div>
      </section>

      <section className="border-y border-white/10 bg-surface">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:py-16">
          <h2 className="text-2xl font-bold sm:text-3xl">Comment ça marche</h2>
          {/* <ol> : liste numérotée, le lecteur d'écran annonce « 1 sur 3 »… Les
              numéros affichés dans les ronds sont décoratifs (aria-hidden). */}
          <ol className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
            {steps.map((step, index) => (
              <li key={step.title} className="flex gap-4">
                <span
                  aria-hidden="true"
                  className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/20 font-display font-bold text-violet-200"
                >
                  {index + 1}
                </span>
                <div>
                  <h3 className="font-bold">{step.title}</h3>
                  <p className="mt-1 text-muted">{step.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12 sm:py-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="text-2xl font-bold sm:text-3xl">Quelques musiciens</h2>
          <Link
            href="/musiciens"
            className="inline-flex min-h-11 items-center font-semibold text-violet-200 underline-offset-4 hover:underline"
          >
            Voir tous les musiciens
          </Link>
        </div>
        <div className="mt-6">
          <Suspense fallback={<PreviewSkeleton />}>
            <MusicianPreview />
          </Suspense>
        </div>
      </section>
    </>
  );
}
