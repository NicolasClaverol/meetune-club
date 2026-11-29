// Textes affichés à l'écran pour les valeurs stockées en base.
// La base garde des valeurs courtes et stables (CONFIRME, jam…) ; le texte
// lisible (« Confirmé », « Jam sessions ») relève de l'interface, donc du code.
import type { Level, RequestStatus } from "@/generated/prisma/enums";
import type { Instrument } from "@/lib/reference-lists";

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

// Emoji affiché devant chaque instrument (décoratif : le nom reste écrit à côté).
// Record<Instrument, string> : TypeScript exige un emoji pour chaque instrument
// de la liste de référence. Si on en ajoute un sans emoji, il signale l'oubli ici.
// Seulement des emojis anciens, affichés sur tous les systèmes : pas d'emoji
// « basse » (on reprend la guitare), et des remplaçants pour la flûte et les
// percussions, dont les emojis récents (🪈, 🪘) manquent sur Windows 10.
export const INSTRUMENT_EMOJIS: Record<Instrument, string> = {
  Guitare: "🎸",
  Basse: "🎸",
  Batterie: "🥁",
  Chant: "🎤",
  "Piano / Clavier": "🎹",
  Violon: "🎻",
  Saxophone: "🎷",
  Trompette: "🎺",
  Flûte: "🎶",
  Percussions: "🥁",
  "DJ / Machines": "🎧",
};

/** Emoji d'un instrument lu en base, ou 🎵 s'il n'est pas dans la liste ci-dessus. */
export function instrumentEmoji(name: string): string {
  // Le nom vient de la base (simple texte) : on vérifie qu'il est bien une clé
  // de la table avant de la lire, sinon emoji par défaut.
  return Object.hasOwn(INSTRUMENT_EMOJIS, name)
    ? INSTRUMENT_EMOJIS[name as Instrument]
    : "🎵";
}

/** Commune affichée : « Lyon (69) », ou « Lyon » si le département est inconnu (ancien profil). */
export function cityLabel(city: string, department: string | null): string {
  return department ? `${city} (${department})` : city;
}
