import Link from "next/link";
import { Suspense } from "react";
import { AccountAction, AccountNavLinks, navLinkClasses } from "@/components/layout/AccountMenu";

// Disposition :
// - mobile (moins de 768 px) : ligne 1 = logo + action du compte (Déconnexion
//   ou S'inscrire) ; ligne 2 = navigation (Explorer, Mon profil, Messages ou Connexion).
//   Les quatre éléments ne tiendraient pas sur une seule ligne de 320 px.
// - à partir de md (768 px) : tout sur une ligne, navigation et compte à droite.
// L'ordre visuel est réglé avec les classes order-* : chaque lien n'existe
// qu'une fois dans le code. Dans le HTML, l'ordre reste logo → navigation →
// compte, celui que suivent le clavier et les lecteurs d'écran.
export default function Header() {
  return (
    <header className="border-b border-white/10 bg-surface">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-4 md:gap-x-6">
        <Link href="/" className="order-1 font-display text-xl font-bold">
          Meetune <span className="text-primary">Club</span>
        </Link>

        <nav
          aria-label="Navigation principale"
          className="order-3 w-full md:order-2 md:ml-auto md:w-auto"
        >
          {/* -ml-2 sur mobile : compense la marge intérieure des liens, pour que
              le texte « Explorer » soit aligné avec le logo au-dessus. */}
          <ul className="-ml-2 flex items-center gap-1 md:ml-0 md:gap-2">
            <li>
              <Link href="/musiciens" className={navLinkClasses}>
                Explorer
              </Link>
            </li>
            {/* Pas d'emplacement réservé : « Explorer » donne déjà sa hauteur à
                la ligne, les liens suivants s'ajoutent à côté sans la changer. */}
            <Suspense fallback={null}>
              <AccountNavLinks />
            </Suspense>
          </ul>
        </nav>

        <div className="order-2 md:order-3">
          {/* Pendant qu'on lit la session, un bloc vide de même hauteur (44 px)
              tient la place du bouton : l'en-tête ne change pas de taille et la
              page ne « saute » pas quand il apparaît. */}
          <Suspense fallback={<div aria-hidden="true" className="h-11 w-28" />}>
            <AccountAction />
          </Suspense>
        </div>
      </div>
    </header>
  );
}
