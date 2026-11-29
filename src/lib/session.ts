// Accès à la session depuis le serveur.
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import { auth } from "@/auth";

/**
 * Utilisateur connecté (id, e-mail), ou null.
 * cache() (de React) : plusieurs composants de la même page peuvent l'appeler
 * (les deux parties de l'en-tête, la page elle-même), le cookie n'est lu et
 * déchiffré qu'une fois par visite.
 */
export const getSessionUser = cache(async () => {
  // auth() génère une valeur aléatoire, que Next refuse pendant le pré-rendu.
  // connection() reporte la suite à la visite.
  await connection();

  const session = await auth();
  return session?.user ?? null;
});

/** Identifiant du compte connecté, ou null si personne n'est connecté. */
export async function getUserId(): Promise<string | null> {
  return (await getSessionUser())?.id ?? null;
}

/**
 * Identifiant du compte connecté. Si personne n'est connecté, redirige vers
 * /connexion : le code qui suit l'appel ne s'exécute jamais sans compte.
 *
 * À appeler au début de CHAQUE page réservée et de CHAQUE Server Action qui
 * modifie des données. Une Server Action est une adresse qu'on peut appeler
 * directement, sans passer par la page : la vérification doit être faite
 * là où les données sont modifiées, pas seulement là où le formulaire s'affiche.
 */
export async function requireUserId(): Promise<string> {
  const userId = await getUserId();
  if (!userId) redirect("/connexion");
  return userId;
}
