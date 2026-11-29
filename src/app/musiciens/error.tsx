"use client"; // Next exige un composant client pour error.tsx (il réagit à un clic).

import Link from "next/link";

// Affiché à la place de la page si le rendu échoue, par exemple si la base de
// données ne répond pas. Sans ce fichier, Next montrerait son écran d'erreur brut.
// Le détail technique de l'erreur reste dans les journaux du serveur, il n'est
// pas montré au visiteur.
export default function MusiciansError({ retry }: { retry: () => void }) {
  return (
    <section className="mx-auto max-w-3xl px-4 py-10">
      <div role="alert" className="rounded-2xl border border-white/10 bg-surface px-6 py-12 text-center">
        <h1 className="text-2xl font-bold">Impossible de charger les musiciens</h1>
        <p className="mt-2 text-muted">
          Un problème temporaire nous empêche d&apos;afficher les profils. Réessayez dans un instant.
        </p>
        <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
          {/* retry() relance le rendu de la page, sans recharger tout le site. */}
          <button
            type="button"
            onClick={retry}
            className="min-h-11 rounded-lg bg-accent px-6 font-semibold text-background transition-colors hover:bg-amber-400"
          >
            Réessayer
          </button>
          <Link
            href="/"
            className="flex min-h-11 items-center justify-center rounded-lg border border-primary/60 px-6 font-semibold text-violet-200 transition-colors hover:bg-primary/20"
          >
            Retour à l&apos;accueil
          </Link>
        </div>
      </div>
    </section>
  );
}
