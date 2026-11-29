import Link from "next/link";

// Bloc affiché par les fichiers error.tsx (/musiciens, /profil, /onboarding,
// /messages) : message simple, bouton « Réessayer » et lien vers l'accueil.
// Le détail technique de l'erreur reste dans les journaux du serveur, il n'est
// jamais montré au visiteur.
// Pas de "use client" ici : ce composant n'est importé que par des error.tsx,
// qui sont déjà des composants client (il le devient donc aussi).

interface ErrorStateProps {
  title: string;
  message: string;
  /** Fonction retry() fournie par Next à error.tsx : relance le rendu de la page. */
  retry: () => void;
}

export default function ErrorState({ title, message, retry }: ErrorStateProps) {
  return (
    <section className="mx-auto max-w-3xl px-4 py-10">
      <div
        role="alert"
        className="rounded-2xl border border-white/10 bg-surface px-6 py-12 text-center"
      >
        <h1 className="text-2xl font-bold">{title}</h1>
        <p className="mt-2 text-muted">{message}</p>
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
