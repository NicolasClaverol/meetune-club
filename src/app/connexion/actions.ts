"use server";

import { AuthError } from "next-auth";
import { signIn } from "@/auth";

/** Ce que l'action renvoie au formulaire après un échec. */
export interface LoginState {
  /** Message affiché au-dessus du bouton. */
  error?: string;
  /** E-mail saisi, réaffiché dans le champ (jamais le mot de passe). */
  email: string;
}

export async function login(_previous: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");

  try {
    // signIn appelle authorize() (voir src/auth.ts). Si les identifiants sont
    // bons, Auth.js pose le cookie de session puis REDIRIGE vers redirectTo.
    // Provisoire : /musiciens, en attendant la page /onboarding (étape 4.6).
    await signIn("credentials", { email, password, redirectTo: "/musiciens" });
  } catch (error) {
    // Piège important : dans Next.js, une redirection fonctionne en LANÇANT une
    // erreur spéciale, que Next intercepte pour changer de page. Si on attrapait
    // toutes les erreurs ici, la redirection serait « avalée » et la connexion
    // semblerait échouer. On ne traite donc que les erreurs d'Auth.js, et on
    // relance tout le reste (throw error) pour que Next fasse la redirection.
    if (error instanceof AuthError) {
      if (error.type === "CredentialsSignin") {
        // Un seul message, que l'e-mail soit inconnu ou le mot de passe faux :
        // on ne révèle pas quels e-mails sont inscrits.
        return { error: "E-mail ou mot de passe incorrect.", email };
      }
      // Autre erreur d'Auth.js (base injoignable pendant authorize…).
      console.error("Erreur pendant la connexion :", error);
      return {
        error: "Un problème technique empêche la connexion. Réessayez dans un instant.",
        email,
      };
    }
    throw error;
  }

  // Jamais atteint : en cas de succès, signIn a déjà redirigé.
  return { email };
}
