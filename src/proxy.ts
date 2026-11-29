// Proxy (anciennement « middleware ») : s'exécute AVANT chaque page visée par
// le matcher ci-dessous, sur le serveur (runtime Node.js par défaut dans Next 16).
// Il redirige tôt, avant que la page commence à s'afficher, d'où un vrai code
// HTTP 307 et aucun flash de contenu.
//
// Ce n'est qu'une première barrière : chaque page réservée et chaque Server
// Action (saveProfile, sendContactRequest…) revérifient la session avec
// requireUserId() (src/lib/session.ts).
// Si le matcher était mal écrit ou contourné, les données resteraient protégées.

import { NextResponse } from "next/server";
import { auth } from "@/auth";

// Pages réservées aux musiciens connectés.
const PROTECTED = ["/profil", "/onboarding", "/messages"];
// Pages réservées aux visiteurs NON connectés (inutiles une fois connecté).
const GUEST_ONLY = ["/connexion", "/inscription"];

// "/profil" et "/profil/…" correspondent, mais pas "/profilxyz".
function matches(pathname: string, paths: string[]): boolean {
  return paths.some((path) => pathname === path || pathname.startsWith(`${path}/`));
}

// auth(…) enveloppe notre fonction : Auth.js lit le cookie de session avant
// de l'appeler et range le résultat dans req.auth (null si personne n'est
// connecté). Session JWT : le cookie est seulement déchiffré, sans requête en base.
export default auth((req) => {
  const { pathname } = req.nextUrl;
  const isLoggedIn = Boolean(req.auth?.user);

  if (!isLoggedIn && matches(pathname, PROTECTED)) {
    return NextResponse.redirect(new URL("/connexion", req.nextUrl));
  }

  // Connecté : direction /profil, qui renvoie vers /onboarding si le profil
  // n'existe pas encore.
  if (isLoggedIn && matches(pathname, GUEST_ONLY)) {
    return NextResponse.redirect(new URL("/profil", req.nextUrl));
  }

  // Toutes les autres pages sont publiques : on laisse passer.
  return NextResponse.next();
});

export const config = {
  // Adresses sur lesquelles le proxy s'exécute : toutes, SAUF celles qui
  // commencent par _next/static (fichiers JS et CSS), _next/image (images
  // optimisées) ou api/auth (Auth.js gère lui-même ses adresses), et sauf les
  // fichiers avec une extension (favicon.ico, images de public/…).
  // Sans cette exclusion, chaque fichier du site passerait par auth().
  matcher: ["/((?!_next/static|_next/image|api/auth|.*\\..*).*)"],
};
