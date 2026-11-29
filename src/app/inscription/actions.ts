"use server";
// « use server » : les fonctions de ce fichier ne s'exécutent que sur le
// serveur. Le navigateur ne reçoit jamais leur code, seulement une référence
// qui permet de les appeler quand le formulaire est envoyé.

import { hash } from "bcryptjs";
import { redirect } from "next/navigation";
import { AuthError } from "next-auth";
import { signIn } from "@/auth";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";
import { normalizeEmail, validateSignup, type SignupErrors } from "@/lib/validation";

// Coût de bcrypt : le hachage est répété 2^12 fois (environ 250 ms). C'est
// imperceptible pour une inscription, mais ça ralentit énormément quelqu'un
// qui volerait la base et essaierait des milliards de mots de passe.
const BCRYPT_COST = 12;

/** Ce que l'action renvoie au formulaire après chaque envoi. */
export interface SignupState {
  /** Erreurs affichées sous chaque champ. */
  errors: SignupErrors;
  /** Erreur générale (ex. : base injoignable), affichée au-dessus du bouton. */
  message?: string;
  /** E-mail saisi, renvoyé pour le réafficher : React vide le formulaire après
   *  chaque envoi. Le mot de passe, lui, n'est jamais renvoyé au navigateur. */
  email: string;
}

// Le premier paramètre est l'état précédent, imposé par useActionState
// (voir SignupForm.tsx). On ne s'en sert pas ici : d'où le « _ » devant son nom.
export async function signup(_previous: SignupState, formData: FormData): Promise<SignupState> {
  // formData.get() peut renvoyer null (champ absent) ou un fichier : String()
  // garantit une chaîne. Ne jamais faire confiance à ce qui arrive du navigateur.
  const email = normalizeEmail(String(formData.get("email") ?? ""));
  // Le mot de passe n'est PAS nettoyé : un espace en fin fait partie du mot de passe.
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");

  // 1. Validation. Le navigateur vérifie déjà les champs (required, minLength…),
  //    mais ces contrôles se contournent facilement : seule cette vérification compte.
  const errors = validateSignup(email, password, confirm);
  if (Object.keys(errors).length > 0) {
    return { errors, email };
  }

  // 2. Hachage : on ne stocke jamais le mot de passe lui-même, seulement son
  //    hash. bcrypt y ajoute un « sel » aléatoire : deux personnes ayant le même
  //    mot de passe obtiennent deux hashs différents.
  const passwordHash = await hash(password, BCRYPT_COST);

  // 3. Création du compte.
  try {
    await prisma.user.create({ data: { email, password: passwordHash } });
  } catch (error) {
    // E-mail déjà utilisé : on ne vérifie pas avant de créer (findUnique puis
    // create), car deux inscriptions simultanées pourraient passer toutes les
    // deux entre les deux requêtes. On laisse la contrainte @unique de la base
    // refuser le doublon ; Prisma signale ce refus avec le code P2002.
    // Compromis assumé : ce message révèle qu'un e-mail est déjà inscrit, ce qui
    // est l'usage sur une page d'inscription.
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return {
        errors: { email: "Un compte existe déjà avec cette adresse e-mail." },
        email,
      };
    }

    // Autre problème (base injoignable…) : le détail reste dans les journaux du
    // serveur, le visiteur reçoit un message simple.
    console.error("Erreur pendant l'inscription :", error);
    return {
      errors: {},
      message: "Un problème technique empêche la création du compte. Réessayez dans un instant.",
      email,
    };
  }

  // 4. Connexion automatique : le musicien vient de choisir son mot de passe,
  //    inutile de le lui redemander. signIn passe par authorize() (src/auth.ts),
  //    exactement comme une connexion normale, puis pose le cookie de session.
  //    Direction /onboarding : le nouveau musicien crée tout de suite son profil.
  //    Cet appel est volontairement HORS du try ci-dessus : en cas de succès,
  //    signIn LANCE une redirection, qui ne doit pas être attrapée par ce catch.
  try {
    await signIn("credentials", { email, password, redirectTo: "/onboarding" });
  } catch (error) {
    // Cas rare (base injoignable entre la création et la connexion) : le compte
    // existe bien, on envoie donc le musicien se connecter lui-même.
    // Toute autre erreur, dont la redirection en cas de succès, est relancée.
    if (error instanceof AuthError) redirect("/connexion");
    throw error;
  }

  // Jamais atteint : signIn ou redirect ont déjà changé de page.
  return { errors: {}, email };
}
