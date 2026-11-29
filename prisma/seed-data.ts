// Données de démonstration insérées dans la base par prisma/seed.ts.
// Tous les musiciens sont fictifs. C'est la seule source des données de
// démonstration : le site les lit ensuite dans la base, jamais dans ce fichier.
import { Level } from "../src/generated/prisma/enums";
import type { Instrument } from "../src/lib/reference-lists";

// Listes de référence des tables Genre et Goal. Celle des instruments est dans
// src/lib/reference-lists.ts, car le site s'en sert aussi (emojis).
export const GENRES = [
  "Rock",
  "Metal",
  "Pop",
  "Jazz",
  "Blues",
  "Funk",
  "Reggae",
  "Hip-hop",
  "Électro",
  "Folk",
  "Chanson française",
  "Classique",
] as const;

export const GOALS = ["groupe", "jam", "projet", "cours", "studio"] as const;

// Communes des musiciens fictifs, avec leur code INSEE, leur département et les
// coordonnées de leur centre. Valeurs copiées une fois depuis geo.api.gouv.fr :
// le seed n'appelle jamais l'API et fonctionne même hors ligne.
export const COMMUNES = {
  "Aix-en-Provence": { cityCode: "13001", department: "13", latitude: 43.536, longitude: 5.3879 },
  Béziers: { cityCode: "34032", department: "34", latitude: 43.3481, longitude: 3.2342 },
  Lattes: { cityCode: "34129", department: "34", latitude: 43.567, longitude: 3.899 },
  Marseille: { cityCode: "13055", department: "13", latitude: 43.2803, longitude: 5.3806 },
  Montpellier: { cityCode: "34172", department: "34", latitude: 43.61, longitude: 3.8742 },
  Nîmes: { cityCode: "30189", department: "30", latitude: 43.8322, longitude: 4.3429 },
  "Saint-Jean-de-Védas": { cityCode: "34270", department: "34", latitude: 43.5732, longitude: 3.8329 },
  Sète: { cityCode: "34301", department: "34", latitude: 43.3844, longitude: 3.6441 },
  Toulouse: { cityCode: "31555", department: "31", latitude: 43.6007, longitude: 1.4328 },
} as const;

// Les types ci-dessous n'acceptent que des valeurs présentes dans les listes :
// une faute de frappe ("Guitar" au lieu de "Guitare") est signalée par TypeScript.
export interface SeedMusician {
  /** Adresse fictive : le domaine .invalid ne peut recevoir aucun e-mail (RFC 2606). */
  email: string;
  name: string;
  /** Une des communes ci-dessus : une faute de frappe est signalée par TypeScript. */
  city: keyof typeof COMMUNES;
  level: Level;
  instruments: Instrument[];
  genres: (typeof GENRES)[number][];
  goals: (typeof GOALS)[number][];
  bio: string;
  /** Teinte de l'avatar (0 à 359) : réparties sur le cercle des couleurs. */
  hue: number;
  youtubeUrl?: string;
}

export const MUSICIANS: SeedMusician[] = [
  {
    email: "yann.jyachbe@meetune-club.invalid",
    name: "Yann Jyachbé",
    city: "Montpellier",
    level: Level.CONFIRME,
    instruments: ["Basse"],
    genres: ["Rock", "Blues"],
    goals: ["groupe", "jam"],
    bio: "Bassiste depuis quinze ans, je cherche un groupe rock-blues qui répète régulièrement sur Montpellier.",
    hue: 0,
  },
  {
    email: "vincent.haem@meetune-club.invalid",
    name: "Vincent Haèm",
    city: "Lattes",
    level: Level.PRO,
    instruments: ["Guitare"],
    genres: ["Jazz", "Blues"],
    goals: ["studio", "projet"],
    bio: "Guitariste de studio, j'accompagne des artistes et je monte un quartet jazz avec contrebasse et batterie.",
    hue: 140,
  },
  {
    email: "larisa.stuparr@meetune-club.invalid",
    name: "Larisa Stuparr",
    city: "Montpellier",
    level: Level.CONFIRME,
    instruments: ["Chant"],
    genres: ["Pop", "Folk"],
    goals: ["groupe", "studio"],
    bio: "Chanteuse à la recherche d'un groupe pop-folk pour des concerts dans l'Hérault et des maquettes.",
    hue: 280,
  },
  {
    email: "nicolas.emkate@meetune-club.invalid",
    name: "Nicolas Emkaté",
    city: "Saint-Jean-de-Védas",
    level: Level.INTERMEDIAIRE,
    instruments: ["Guitare"],
    genres: ["Rock", "Pop"],
    goals: ["groupe", "jam"],
    bio: "Guitariste autodidacte, je cherche des musiciens pour des reprises rock et pop le week-end.",
    hue: 60,
  },
  {
    email: "alexandra.beybe@meetune-club.invalid",
    name: "Alexandra Beybe",
    city: "Montpellier",
    level: Level.CONFIRME,
    instruments: ["Saxophone"],
    genres: ["Jazz", "Pop"],
    goals: ["jam", "projet"],
    bio: "Saxophoniste, je fréquente les jams de Montpellier et je cherche un projet jazz-pop avec claviers.",
    hue: 200,
  },
  {
    email: "theo.marques@meetune-club.invalid",
    name: "Théo Marquès",
    city: "Montpellier",
    level: Level.INTERMEDIAIRE,
    instruments: ["Batterie"],
    genres: ["Rock", "Pop"],
    goals: ["groupe"],
    bio: "Batteur motivé qui cherche un groupe sérieux, avec répétitions hebdomadaires dans l'agglomération.",
    hue: 340,
  },
  {
    email: "salome.vidaillet@meetune-club.invalid",
    name: "Salomé Vidaillet",
    city: "Sète",
    level: Level.DEBUTANT,
    instruments: ["Violon"],
    genres: ["Folk"],
    goals: ["cours", "jam"],
    bio: "Je débute le violon et je cherche un professeur ou des musiciens patients pour progresser en jouant.",
    hue: 120,
  },
  {
    email: "mehdi.laroussi@meetune-club.invalid",
    name: "Mehdi Laroussi",
    city: "Sète",
    level: Level.CONFIRME,
    instruments: ["Percussions"],
    genres: ["Jazz", "Folk"],
    goals: ["jam", "projet"],
    bio: "Percussionniste, je joue du djembé et du cajón, et j'aime les rencontres improvisées en bord de mer.",
    hue: 260,
  },
  {
    email: "clemence.rivoire@meetune-club.invalid",
    name: "Clémence Rivoire",
    city: "Nîmes",
    level: Level.PRO,
    instruments: ["Piano / Clavier"],
    genres: ["Jazz", "Pop"],
    goals: ["studio", "projet"],
    bio: "Pianiste et arrangeuse, je compose pour des artistes et je cherche voix et cuivres pour un projet live.",
    hue: 40,
  },
  {
    email: "baptiste.orsini@meetune-club.invalid",
    name: "Baptiste Orsini",
    city: "Nîmes",
    level: Level.INTERMEDIAIRE,
    instruments: ["Basse"],
    genres: ["Rock", "Hip-hop"],
    goals: ["groupe"],
    bio: "Bassiste, je cherche un groupe rock ou fusion pour répéter et jouer dans le Gard.",
    hue: 180,
  },
  {
    email: "julien.castan@meetune-club.invalid",
    name: "Julien Castan",
    city: "Béziers",
    level: Level.CONFIRME,
    instruments: ["Batterie"],
    genres: ["Rock", "Blues"],
    goals: ["groupe", "jam"],
    bio: "Batteur depuis l'adolescence, je cherche un groupe blues-rock dans le Biterrois, disponible en soirée.",
    hue: 320,
  },
  {
    email: "anais.pellegrin@meetune-club.invalid",
    name: "Anaïs Pellegrin",
    city: "Béziers",
    level: Level.INTERMEDIAIRE,
    instruments: ["Chant"],
    genres: ["Pop", "Électro"],
    goals: ["studio", "projet"],
    bio: "Chanteuse, j'écris mes textes et je cherche un claviériste ou un producteur pour enregistrer mes premiers titres.",
    hue: 100,
  },
  {
    email: "romain.duclos@meetune-club.invalid",
    name: "Romain Duclos",
    city: "Lattes",
    level: Level.DEBUTANT,
    instruments: ["Guitare"],
    genres: ["Folk", "Pop"],
    goals: ["cours", "jam"],
    bio: "Je me mets à la guitare acoustique et cherche des guitaristes pour apprendre en jouant.",
    hue: 240,
  },
  {
    email: "sofiane.brahimi@meetune-club.invalid",
    name: "Sofiane Brahimi",
    city: "Saint-Jean-de-Védas",
    level: Level.CONFIRME,
    instruments: ["DJ / Machines"],
    genres: ["Électro", "Hip-hop"],
    goals: ["projet", "studio"],
    bio: "DJ et producteur, je cherche chanteurs et rappeurs pour des morceaux électro hip-hop.",
    hue: 20,
  },
  {
    email: "margaux.delsol@meetune-club.invalid",
    name: "Margaux Delsol",
    city: "Toulouse",
    level: Level.CONFIRME,
    instruments: ["Flûte"],
    genres: ["Folk", "Jazz"],
    goals: ["projet", "jam"],
    bio: "Flûtiste traversière, j'aime mêler folk et jazz et je cherche un guitariste pour des duos.",
    hue: 160,
  },
  {
    email: "karim.zaoui@meetune-club.invalid",
    name: "Karim Zaoui",
    city: "Marseille",
    level: Level.PRO,
    instruments: ["Trompette"],
    genres: ["Jazz", "Hip-hop"],
    goals: ["projet", "studio"],
    bio: "Trompettiste, je joue dans plusieurs formations marseillaises et je cherche des plans en studio.",
    hue: 300,
  },
  {
    email: "elise.montaubric@meetune-club.invalid",
    name: "Élise Montaubric",
    city: "Aix-en-Provence",
    level: Level.INTERMEDIAIRE,
    instruments: ["Piano / Clavier", "Chant"],
    genres: ["Pop", "Folk"],
    goals: ["groupe", "jam"],
    bio: "Pianiste-chanteuse, je cherche un groupe pop-folk dans le pays d'Aix, de préférence avec une batterie.",
    hue: 80,
  },
  {
    email: "hugo.sabatier@meetune-club.invalid",
    name: "Hugo Sabatier",
    city: "Montpellier",
    level: Level.PRO,
    instruments: ["Guitare", "Basse"],
    genres: ["Rock", "Électro"],
    goals: ["cours", "projet"],
    bio: "Guitariste et bassiste professionnel, je donne des cours à Montpellier et je monte un projet rock-électro.",
    hue: 220,
  },
];
