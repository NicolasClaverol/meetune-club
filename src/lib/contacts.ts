// Lecture des demandes de contact dans la base.
import type { RequestStatus } from "@/generated/prisma/enums";
import { prisma } from "@/lib/db";

/** Où en sont deux comptes : demande envoyée (et son statut), demande reçue. */
export interface ContactStatus {
  /** Statut de la demande envoyée par le visiteur, ou null s'il n'a pas écrit. */
  sentStatus: RequestStatus | null;
  /** Vrai si l'autre musicien a déjà écrit au visiteur. */
  hasReceived: boolean;
}

export async function getContactStatus(viewerId: string, otherId: string): Promise<ContactStatus> {
  // @@unique([fromId, toId]) dans le schéma : Prisma crée la clé composée
  // « fromId_toId », qui permet un findUnique sur la paire.
  // Les deux sens sont lus en même temps : (moi → lui) et (lui → moi).
  const [sent, received] = await Promise.all([
    prisma.contactRequest.findUnique({
      where: { fromId_toId: { fromId: viewerId, toId: otherId } },
      select: { status: true },
    }),
    prisma.contactRequest.findUnique({
      where: { fromId_toId: { fromId: otherId, toId: viewerId } },
      select: { id: true },
    }),
  ]);

  return { sentStatus: sent?.status ?? null, hasReceived: received !== null };
}

// Ce qu'on affiche de l'autre musicien : son profil public (nom, couleur
// d'avatar, lien vers sa page). Rien de plus, en particulier pas son e-mail.
const otherProfile = { select: { profile: { select: { id: true, name: true, hue: true } } } };

/** Demandes reçues et envoyées par un compte, les plus récentes d'abord. */
export async function getRequestsForUser(userId: string) {
  // Le filtre (toId ou fromId = le compte connecté) est la vraie protection :
  // la requête ne peut renvoyer que les demandes qui concernent ce compte.
  const [received, sent] = await Promise.all([
    prisma.contactRequest.findMany({
      where: { toId: userId },
      orderBy: { createdAt: "desc" },
      select: { id: true, message: true, status: true, createdAt: true, from: otherProfile },
    }),
    prisma.contactRequest.findMany({
      where: { fromId: userId },
      orderBy: { createdAt: "desc" },
      select: { id: true, message: true, status: true, createdAt: true, to: otherProfile },
    }),
  ]);

  // On aplatit : « l'autre musicien » s'appelle other dans les deux listes,
  // ce qui permet d'afficher les deux avec le même composant.
  return {
    received: received.map(({ from, ...request }) => ({ ...request, other: from.profile })),
    sent: sent.map(({ to, ...request }) => ({ ...request, other: to.profile })),
  };
}

export type ContactRequestItem = Awaited<ReturnType<typeof getRequestsForUser>>["received"][number];
