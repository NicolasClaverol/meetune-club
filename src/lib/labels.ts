// Textes affichés à l'écran pour les valeurs stockées en base.
// La base garde des valeurs courtes et stables (CONFIRME, jam…) ; le texte
// lisible (« Confirmé », « Jam sessions ») relève de l'interface, donc du code.
import type { Level, RequestStatus } from "@/generated/prisma/enums";

// Record<Level, string> : TypeScript exige un libellé pour chaque niveau de
// l'enum Prisma. Si on ajoute un niveau au schéma, il signale l'oubli ici.
export const LEVEL_LABELS: Record<Level, string> = {
  DEBUTANT: "Débutant",
  INTERMEDIAIRE: "Intermédiaire",
  CONFIRME: "Confirmé",
  PRO: "Professionnel",
};

// Clés = noms des lignes de la table Goal (voir prisma/seed-data.ts).
export const GOAL_LABELS: Record<string, string> = {
  groupe: "Cherche un groupe",
  jam: "Jam sessions",
  projet: "Projet de compo",
  cours: "Échange / cours",
  studio: "Enregistrement studio",
};

// Statut d'une demande de contact (enum RequestStatus du schéma).
export const REQUEST_STATUS_LABELS: Record<RequestStatus, string> = {
  PENDING: "En attente",
  ACCEPTED: "Acceptée",
  DECLINED: "Refusée",
};
