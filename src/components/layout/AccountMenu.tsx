import Link from "next/link";
import { connection } from "next/server";
import { auth, signOut } from "@/auth";

// Classes communes : min-h-11 = 44 px, taille minimale conseillée pour le doigt.
const linkClasses =
  "flex min-h-11 items-center rounded-lg px-3 text-muted transition-colors hover:text-foreground";

// Déconnexion : une Server Action, déclenchée par un formulaire (POST) et non
// par un simple lien (GET). Un lien pourrait être « cliqué » à notre insu par
// une autre page (une image qui pointe vers l'adresse, par exemple) ; un
// formulaire Next.js est protégé contre ça. Il fonctionne aussi sans JavaScript.
async function logout() {
  "use server";
  await signOut({ redirectTo: "/" });
}

// Partie « compte » de l'en-tête. auth() lit le cookie de session : ce
// composant dépend donc de chaque visiteur et ne peut pas être préparé à
// l'avance. Il est affiché dans un <Suspense> (voir Header.tsx) pour que le
// reste de l'en-tête et de la page, identique pour tous, reste pré-rendu.
// La session est un JWT : auth() déchiffre le cookie, sans requête en base.
export default async function AccountMenu() {
  // Pendant le pré-rendu, Next refuse les valeurs qui changent à chaque visite.
  // Or auth() génère une valeur aléatoire (crypto.getRandomValues) avant même
  // de lire le cookie. connection() dit à Next : « arrête le pré-rendu ici,
  // la suite ne s'exécute qu'à la visite ». Le Suspense affiche l'emplacement
  // réservé en attendant.
  await connection();
  const session = await auth();
  const email = session?.user?.email;

  if (!email) {
    return (
      <ul className="flex items-center gap-2">
        <li>
          <Link href="/connexion" className={linkClasses}>
            Connexion
          </Link>
        </li>
        <li>
          <Link
            href="/inscription"
            className="flex min-h-11 items-center rounded-lg bg-accent px-4 font-semibold text-background transition-colors hover:bg-amber-400"
          >
            S&apos;inscrire
          </Link>
        </li>
      </ul>
    );
  }

  return (
    <div className="flex items-center gap-2">
      {/* E-mail masqué sur mobile, faute de place ; tronqué s'il est long
          (le title affiche l'adresse complète au survol). */}
      <p className="hidden max-w-48 truncate text-sm text-muted sm:block" title={email}>
        <span className="sr-only">Connecté en tant que </span>
        {email}
      </p>
      {/* Toujours /profil : la page renvoie vers /onboarding si le profil
          n'existe pas encore. L'en-tête n'a donc pas besoin d'interroger la base. */}
      <Link href="/profil" className={linkClasses}>
        Mon profil
      </Link>
      <form action={logout}>
        <button
          type="submit"
          className="flex min-h-11 items-center rounded-lg border border-white/15 px-4 font-semibold text-foreground transition-colors hover:bg-white/5"
        >
          Déconnexion
        </button>
      </form>
    </div>
  );
}
