import Link from "next/link";

// Page « introuvable » du site, en français. Next l'affiche :
// - pour toute adresse qui ne correspond à aucune page (ex. /concerts) ;
// - quand une page appelle notFound() (ex. /musiciens/identifiant-inconnu).
// Elle s'affiche dans le layout principal : l'en-tête et le pied de page restent là.
// Next ajoute lui-même <meta name="robots" content="noindex"> : les moteurs de
// recherche ne l'indexent pas.
export default function NotFound() {
  return (
    <section className="mx-auto max-w-3xl px-4 py-16 text-center sm:py-24">
      {/* « 404 » est décoratif : le titre dit la même chose en clair. */}
      <p aria-hidden="true" className="font-display text-6xl font-bold text-primary">
        404
      </p>
      <h1 className="mt-4 text-3xl font-bold sm:text-4xl">Page introuvable</h1>
      <p className="mt-3 text-muted">
        Cette page n&apos;existe pas ou plus. Le lien est peut-être incorrect, ou le profil a été
        retiré.
      </p>
      <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
        <Link
          href="/"
          className="flex min-h-11 items-center justify-center rounded-lg bg-accent px-6 font-semibold text-background transition-colors hover:bg-amber-400"
        >
          Retour à l&apos;accueil
        </Link>
        <Link
          href="/musiciens"
          className="flex min-h-11 items-center justify-center rounded-lg border border-primary/60 px-6 font-semibold text-violet-200 transition-colors hover:bg-primary/20"
        >
          Explorer les musiciens
        </Link>
      </div>
    </section>
  );
}
