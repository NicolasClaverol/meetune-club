"use server";
// Server Actions des demandes de contact : envoi (depuis le profil public
// d'un musicien) et réponse (Accepter / Refuser, depuis /messages).

import { refresh } from "next/cache";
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

/** Ce que l'action renvoie aux boutons Accepter / Refuser. */
export interface RespondState {
  error?: string;
}

// Seules réponses possibles. Le statut PENDING (en attente) ne peut pas être
// « choisi » : une demande ne revient jamais en attente.
const DECISIONS = ["ACCEPTED", "DECLINED"] as const;
type Decision = (typeof DECISIONS)[number];

function isDecision(value: string): value is Decision {
  return (DECISIONS as readonly string[]).includes(value);
}

export async function respondToRequest(
  _previous: RespondState,
  formData: FormData,
): Promise<RespondState> {
  // 1. Le destinataire vient de la session, jamais du formulaire.
  const userId = await requireUserId();

  const requestId = String(formData.get("requestId") ?? "");
  // 2. La décision vient du bouton cliqué (name="decision"). Un formulaire
  //    trafiqué pourrait envoyer « PENDING » ou n'importe quoi : refusé.
  const decision = String(formData.get("decision") ?? "");
  if (!isDecision(decision)) {
    return { error: "Réponse inconnue." };
  }

  // 3. Mise à jour PROTÉGÉE PAR LE FILTRE LUI-MÊME : la ligne n'est modifiée
  //    que si les trois conditions sont vraies en même temps :
  //    - c'est bien cette demande (id),
  //    - le compte connecté en est le DESTINATAIRE (toId),
  //    - elle est encore en attente (une réponse est définitive).
  //    updateMany (et non update) accepte un filtre sur plusieurs colonnes et
  //    renvoie le nombre de lignes modifiées. Vérification et écriture se font
  //    en une seule requête : rien ne peut changer entre les deux.
  //    L'identifiant de la demande peut donc rester dans le formulaire sans
  //    danger : changer cet identifiant ne donne accès à aucune autre demande.
  let count: number;
  try {
    ({ count } = await prisma.contactRequest.updateMany({
      where: { id: requestId, toId: userId, status: "PENDING" },
      data: { status: decision },
    }));
  } catch (error) {
    console.error("Erreur pendant la réponse à une demande de contact :", error);
    return { error: "Un problème technique empêche l'enregistrement. Réessayez dans un instant." };
  }

  // 0 ligne modifiée : la demande n'existe pas, appartient à quelqu'un
  // d'autre, ou a déjà reçu une réponse. Un seul message, qui ne dit pas lequel.
  if (count === 0) {
    return { error: "Cette demande n'existe pas ou a déjà reçu une réponse." };
  }

  // 4. On réaffiche /messages avec les données à jour (statut, e-mail révélé).
  refresh();
  return {};
}
