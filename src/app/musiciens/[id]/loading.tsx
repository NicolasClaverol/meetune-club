// Squelette affiché pendant que le profil est lu dans la base.
// Next l'utilise automatiquement comme fallback d'un <Suspense> autour de page.tsx.
// Il reprend les dimensions de la vraie carte : quand le profil arrive, la page
// ne « saute » pas.

// Bloc gris qui tient la place d'un texte. motion-safe : l'animation est
// coupée si le visiteur a demandé moins d'animations dans son système.
const bar = "rounded-lg bg-white/10 motion-safe:animate-pulse";

export default function ProfileLoading() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      {/* Place du lien « Retour aux musiciens ». */}
      <div className={`h-11 w-48 ${bar}`} />

      {/* role="status" : un lecteur d'écran annonce le chargement ; les blocs
          gris, purement décoratifs, sont masqués pour lui (aria-hidden). */}
      <div
        role="status"
        className="mt-4 rounded-2xl border border-white/10 bg-surface p-6 sm:p-8"
      >
        <span className="sr-only">Chargement du profil…</span>

        <div aria-hidden="true">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-6">
            <div className="size-24 shrink-0 rounded-full bg-white/10 motion-safe:animate-pulse" />
            <div className="flex flex-col gap-3">
              <div className={`h-9 w-56 ${bar}`} />
              <div className={`h-5 w-40 ${bar}`} />
            </div>
          </div>

          <div className={`mt-8 h-6 w-32 ${bar}`} />
          <div className="mt-3 flex gap-2">
            <div className={`h-7 w-20 ${bar}`} />
            <div className={`h-7 w-24 ${bar}`} />
          </div>

          <div className={`mt-6 h-6 w-24 ${bar}`} />
          <div className={`mt-3 h-20 w-full ${bar}`} />
        </div>
      </div>
    </div>
  );
}
