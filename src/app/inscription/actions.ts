"use server";
// « use server » : les fonctions de ce fichier ne s'exécutent que sur le
// serveur. Le navigateur ne reçoit jamais leur code, seulement une référence
// qui permet de les appeler quand le formulaire est envoyé.

import { hash } from "bcryptjs";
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
  success: boolean;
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
    return { errors, email, success: false };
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
        success: false,
      };
    }

    // Autre problème (base injoignable…) : le détail reste dans les journaux du
    // serveur, le visiteur reçoit un message simple.
    console.error("Erreur pendant l'inscription :", error);
    return {
      errors: {},
      message: "Un problème technique empêche la création du compte. Réessayez dans un instant.",
      email,
      success: false,
    };
  }

  // Provisoire : la connexion n'existe pas encore. À l'étape suivante, on
  // connectera directement le musicien et on l'enverra vers /onboarding.
  return { errors: {}, email, success: true };
}
