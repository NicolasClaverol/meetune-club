import Link from "next/link";
import { signOut } from "@/auth";
import { getSessionUser } from "@/lib/session";

// Les deux parties de l'en-tête qui dépendent du visiteur (connecté ou non).
// Elles lisent la session : elles ne peuvent pas être préparées à l'avance et
// sont affichées dans des <Suspense> (voir Header.tsx), pour que le reste de
// l'en-tête et de la page, identique pour tous, reste pré-rendu.
// La session est un JWT : getSessionUser() déchiffre le cookie, sans requête en base.

// Classes communes : min-h-11 = 44 px, taille minimale conseillée pour le doigt.
// px-2 sur mobile (au lieu de px-3) : les trois liens tiennent sur 320 px.
export const navLinkClasses =
  "flex min-h-11 items-center rounded-lg px-2 text-muted transition-colors hover:text-foreground md:px-3";

// Déconnexion : une Server Action, déclenchée par un formulaire (POST) et non
// par un simple lien (GET). Un lien pourrait être « cliqué » à notre insu par
// une autre page (une image qui pointe vers l'adresse, par exemple) ; un
// formulaire Next.js est protégé contre ça. Il fonctionne aussi sans JavaScript.
async function logout() {
  "use server";
  await signOut({ redirectTo: "/" });
}

/** Liens de navigation propres au visiteur, ajoutés après « Explorer ». */
export async function AccountNavLinks() {
  const user = await getSessionUser();

  if (!user) {
    return (
      <li>
        <Link href="/connexion" className={navLinkClasses}>
          Connexion
        </Link>
      </li>
    );
  }

  return (
    <>
      <li>
        {/* Toujours /profil : la page renvoie vers /onboarding si le profil
            n'existe pas encore. L'en-tête n'a donc pas besoin d'interroger la base. */}
        <Link href="/profil" className={navLinkClasses}>
          Mon profil
        </Link>
      </li>
      <li>
        <Link href="/messages" className={navLinkClasses}>
          Messages
        </Link>
      </li>
    </>
  );
}

/** Action principale du compte : « S'inscrire » ou « Déconnexion ». */
export async function AccountAction() {
  const user = await getSessionUser();

  if (!user) {
    return (
      <Link
        href="/inscription"
        className="flex min-h-11 items-center rounded-lg bg-accent px-4 font-semibold text-background transition-colors hover:bg-amber-400"
      >
        S&apos;inscrire
      </Link>
    );
  }

  return (
    <div className="flex items-center gap-3">
      {/* E-mail affiché seulement sur grand écran (lg), faute de place avant ;
          tronqué s'il est long (le title affiche l'adresse complète au survol). */}
      {user.email && (
        <p className="hidden max-w-48 truncate text-sm text-muted lg:block" title={user.email}>
          <span className="sr-only">Connecté en tant que </span>
          {user.email}
        </p>
      )}
      <form action={logout}>
        <button
          type="submit"
          className="flex min-h-11 items-center rounded-lg border border-white/15 px-3 font-semibold text-foreground transition-colors hover:bg-white/5 md:px-4"
        >
          Déconnexion
        </button>
      </form>
    </div>
  );
}
