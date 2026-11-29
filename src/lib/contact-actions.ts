"use server";
// Server Action : envoi d'une demande de contact depuis le profil public d'un musicien.

import { redirect } from "next/navigation";
import { Prisma } from "@/generated/prisma/client";
import { getContactStatus } from "@/lib/contacts";
import { prisma } from "@/lib/db";
import { getProfileByUserId } from "@/lib/musicians";
import { requireUserId } from "@/lib/session";
import { validateContactMessage } from "@/lib/validation";

/** Ce que l'action renvoie au formulaire. */
export interface ContactFormState {
  /** Erreur affichée sous le champ message. */
  messageError?: string;
  /** Erreur générale (doublon, base injoignable…). */
  error?: string;
  /** Message saisi, réaffiché après un refus (React vide le formulaire). */
  message: string;
  /** Vrai une fois la demande enregistrée. */
  sent: boolean;
}

export async function sendContactRequest(
  _previous: ContactFormState,
  formData: FormData,
): Promise<ContactFormState> {
  // 1. L'expéditeur vient de la session (cookie chiffré), JAMAIS du formulaire :
  //    sinon on pourrait envoyer une demande au nom de quelqu'un d'autre.
  //    Pas de session : requireUserId redirige vers /connexion.
  const fromId = await requireUserId();

  // 2. Il faut un profil pour contacter : le destinataire doit savoir qui lui écrit.
  if (!(await getProfileByUserId(fromId))) redirect("/onboarding");

  const message = String(formData.get("message") ?? "").trim();
  // Le formulaire envoie l'identifiant du PROFIL visé (public, il est dans
  // l'adresse de la page). Le compte destinataire est retrouvé en base.
  const profileId = String(formData.get("profileId") ?? "");
  const target = await prisma.profile.findUnique({
    where: { id: profileId },
    select: { userId: true },
  });
  if (!target) {
    return { error: "Ce musicien n'existe pas ou plus.", message, sent: false };
  }
  const toId = target.userId;

  // 3. Règles vérifiées ici, et pas seulement dans l'affichage du profil :
  //    un formulaire trafiqué ou un envoi direct de l'action passerait outre.
  if (toId === fromId) {
    return { error: "Vous ne pouvez pas vous écrire à vous-même.", message, sent: false };
  }
  const { hasReceived } = await getContactStatus(fromId, toId);
  if (hasReceived) {
    return {
      error: "Cette personne vous a déjà écrit : répondez à sa demande dans vos messages.",
      message,
      sent: false,
    };
  }

  const messageError = validateContactMessage(message);
  if (messageError) {
    return { messageError, message, sent: false };
  }

  // 4. Enregistrement. Le statut prend sa valeur par défaut : PENDING (en attente).
  try {
    await prisma.contactRequest.create({ data: { fromId, toId, message } });
  } catch (error) {
    // @@unique([fromId, toId]) : la base refuse une deuxième demande à la même
    // personne, même si deux envois arrivent en même temps (double clic…).
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { error: "Vous avez déjà envoyé une demande à ce musicien.", message, sent: false };
    }
    console.error("Erreur pendant l'envoi d'une demande de contact :", error);
    return {
      error: "Un problème technique empêche l'envoi. Réessayez dans un instant.",
      message,
      sent: false,
    };
  }

  return { message: "", sent: true };
}
