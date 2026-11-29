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
