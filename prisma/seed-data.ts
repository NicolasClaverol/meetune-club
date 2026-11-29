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

// Les types ci-dessous n'acceptent que des valeurs présentes dans les listes :
// une faute de frappe ("Guitar" au lieu de "Guitare") est signalée par TypeScript.
// Communes des musiciens fictifs, avec leur code INSEE, leur département et les
// coordonnées de leur centre. Valeurs copiées une fois depuis geo.api.gouv.fr
// (commune la plus peuplée de ce nom) : le seed n'appelle jamais l'API et
// fonctionne même hors ligne.
export const COMMUNES = {
  Béziers: { cityCode: "34032", department: "34", latitude: 43.3481, longitude: 3.2342 },
  Bordeaux: { cityCode: "33063", department: "33", latitude: 44.8624, longitude: -0.5848 },
  Grenoble: { cityCode: "38185", department: "38", latitude: 45.1842, longitude: 5.7155 },
  Lille: { cityCode: "59350", department: "59", latitude: 50.6311, longitude: 3.0468 },
  Lyon: { cityCode: "69123", department: "69", latitude: 45.758, longitude: 4.8351 },
  Marseille: { cityCode: "13055", department: "13", latitude: 43.2803, longitude: 5.3806 },
  Montpellier: { cityCode: "34172", department: "34", latitude: 43.61, longitude: 3.8742 },
  Nantes: { cityCode: "44109", department: "44", latitude: 47.2382, longitude: -1.5603 },
  Nîmes: { cityCode: "30189", department: "30", latitude: 43.8322, longitude: 4.3429 },
  Paris: { cityCode: "75056", department: "75", latitude: 48.8589, longitude: 2.347 },
  Perpignan: { cityCode: "66136", department: "66", latitude: 42.699, longitude: 2.9045 },
  Rennes: { cityCode: "35238", department: "35", latitude: 48.1159, longitude: -1.6884 },
  Strasbourg: { cityCode: "67482", department: "67", latitude: 48.5691, longitude: 7.7621 },
  Toulouse: { cityCode: "31555", department: "31", latitude: 43.6007, longitude: 1.4328 },
} as const;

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
  hue: number;
  youtubeUrl?: string;
}

export const MUSICIANS: SeedMusician[] = [
  {
    email: "lea.fontaine@meetune-club.invalid",
    name: "Léa Fontaine",
    city: "Montpellier",
    level: Level.INTERMEDIAIRE,
    instruments: ["Chant", "Guitare"],
    genres: ["Pop", "Folk"],
    goals: ["groupe", "projet"],
    bio: "Je chante depuis le lycée et j'écris mes propres morceaux. Je cherche une section rythmique pour monter un projet pop-folk et jouer dans des bars.",
    hue: 280,
  },
  {
    email: "karim.benali@meetune-club.invalid",
    name: "Karim Benali",
    city: "Toulouse",
    level: Level.CONFIRME,
    instruments: ["Batterie"],
    genres: ["Rock", "Funk"],
    goals: ["groupe", "jam"],
    bio: "Batteur depuis 12 ans, ancien d'un groupe de reprises. Dispo en semaine le soir, local de répétition à disposition.",
    hue: 20,
  },
  {
    email: "camille.roux@meetune-club.invalid",
    name: "Camille Roux",
    city: "Lyon",
    level: Level.PRO,
    instruments: ["Piano / Clavier"],
    genres: ["Jazz", "Blues"],
    goals: ["projet", "studio"],
    bio: "Pianiste de formation conservatoire, je joue en trio jazz et j'accompagne des chanteurs en studio. Ouverte aux projets originaux.",
    hue: 200,
  },
  {
    email: "theo.martin@meetune-club.invalid",
    name: "Théo Martin",
    city: "Paris",
    level: Level.CONFIRME,
    instruments: ["Guitare"],
    genres: ["Metal", "Rock"],
    goals: ["groupe"],
    bio: "Guitariste lead, influences metal progressif. Je cherche un groupe motivé qui compose et qui veut faire des concerts.",
    hue: 0,
  },
  {
    email: "ines.garcia@meetune-club.invalid",
    name: "Inès Garcia",
    city: "Marseille",
    level: Level.INTERMEDIAIRE,
    instruments: ["Basse"],
    genres: ["Reggae", "Funk"],
    goals: ["groupe", "jam"],
    bio: "Bassiste groove, j'adore les lignes de basse qui font danser. Je cherche un groupe reggae ou funk dans le sud.",
    hue: 140,
  },
  {
    email: "lucas.moreau@meetune-club.invalid",
    name: "Lucas Moreau",
    city: "Nantes",
    level: Level.DEBUTANT,
    instruments: ["Chant"],
    genres: ["Rock", "Chanson française"],
    goals: ["groupe", "cours"],
    bio: "Je commence à chanter et j'ai besoin de jouer avec d'autres pour progresser. Pas de prétention, beaucoup de motivation.",
    hue: 320,
  },
  {
    email: "sarah.lefevre@meetune-club.invalid",
    name: "Sarah Lefèvre",
    city: "Bordeaux",
    level: Level.PRO,
    instruments: ["Violon"],
    genres: ["Classique", "Folk"],
    goals: ["projet", "studio"],
    bio: "Violoniste, j'ajoute des arrangements à cordes sur des projets pop, folk et électro. Disponible pour des enregistrements.",
    hue: 40,
  },
  {
    email: "maxime.petit@meetune-club.invalid",
    name: "Maxime Petit",
    city: "Lille",
    level: Level.INTERMEDIAIRE,
    instruments: ["Batterie", "Percussions"],
    genres: ["Hip-hop", "Électro"],
    goals: ["projet", "jam"],
    bio: "Je mélange batterie acoustique et pads électroniques. Je cherche un beatmaker ou un MC pour un projet hybride.",
    hue: 170,
  },
  {
    email: "nora.haddad@meetune-club.invalid",
    name: "Nora Haddad",
    city: "Montpellier",
    level: Level.CONFIRME,
    instruments: ["Saxophone"],
    genres: ["Jazz", "Funk"],
    goals: ["jam", "groupe"],
    bio: "Saxophoniste alto, je participe aux jams de la ville et je cherche un groupe funk avec des cuivres.",
    hue: 50,
  },
  {
    email: "hugo.lambert@meetune-club.invalid",
    name: "Hugo Lambert",
    city: "Rennes",
    level: Level.INTERMEDIAIRE,
    instruments: ["Guitare", "Basse"],
    genres: ["Rock", "Blues"],
    goals: ["groupe", "jam"],
    bio: "Je joue de la guitare et de la basse selon les besoins. Plutôt rock blues, j'aime les ambiances brutes et simples.",
    hue: 10,
  },
  {
    email: "eva.girard@meetune-club.invalid",
    name: "Eva Girard",
    city: "Strasbourg",
    level: Level.CONFIRME,
    instruments: ["Chant", "Piano / Clavier"],
    genres: ["Pop", "Électro"],
    goals: ["projet", "studio"],
    bio: "Auteure-compositrice, je produis mes morceaux à la maison. Je cherche un guitariste et un batteur pour passer sur scène.",
    hue: 300,
  },
  {
    email: "yanis.chevalier@meetune-club.invalid",
    name: "Yanis Chevalier",
    city: "Nîmes",
    level: Level.INTERMEDIAIRE,
    instruments: ["Trompette"],
    genres: ["Reggae", "Jazz"],
    goals: ["groupe", "jam"],
    bio: "Trompettiste, je cherche un groupe avec une section cuivres. Dispo les week-ends pour répéter et jouer.",
    hue: 60,
  },
  {
    email: "manon.dubois@meetune-club.invalid",
    name: "Manon Dubois",
    city: "Grenoble",
    level: Level.CONFIRME,
    instruments: ["Flûte"],
    genres: ["Folk", "Classique"],
    goals: ["projet", "cours"],
    bio: "Flûtiste traversière, j'aimerais explorer le folk et les musiques de film avec d'autres instruments acoustiques.",
    hue: 160,
  },
  {
    email: "antoine.faure@meetune-club.invalid",
    name: "Antoine Faure",
    city: "Paris",
    level: Level.CONFIRME,
    instruments: ["DJ / Machines"],
    genres: ["Électro", "Hip-hop"],
    goals: ["projet", "studio"],
    bio: "Producteur et DJ, je cherche des instrumentistes live (guitare, basse, voix) pour un set électro hybride.",
    hue: 260,
  },
  {
    email: "julie.mercier@meetune-club.invalid",
    name: "Julie Mercier",
    city: "Toulouse",
    level: Level.INTERMEDIAIRE,
    instruments: ["Chant"],
    genres: ["Chanson française", "Jazz"],
    goals: ["groupe", "projet"],
    bio: "Chanteuse avec un répertoire de chanson française et de jazz vocal. Je cherche un pianiste ou un guitariste.",
    hue: 340,
  },
  {
    email: "romain.blanc@meetune-club.invalid",
    name: "Romain Blanc",
    city: "Lyon",
    level: Level.DEBUTANT,
    instruments: ["Basse"],
    genres: ["Metal", "Rock"],
    goals: ["groupe", "cours"],
    bio: "Je viens d'acheter ma première basse et je veux apprendre en jouant. Je cherche un groupe patient et sympa.",
    hue: 220,
  },
  {
    email: "chloe.vidal@meetune-club.invalid",
    name: "Chloé Vidal",
    city: "Béziers",
    level: Level.DEBUTANT,
    instruments: ["Guitare"],
    genres: ["Folk", "Pop"],
    goals: ["jam", "cours"],
    bio: "Guitariste débutante, j'aime jouer à plusieurs. Je cherche des jams amicales près de chez moi pour prendre confiance.",
    hue: 100,
  },
  {
    email: "paul.rousseau@meetune-club.invalid",
    name: "Paul Rousseau",
    city: "Marseille",
    level: Level.INTERMEDIAIRE,
    instruments: ["Piano / Clavier", "DJ / Machines"],
    genres: ["Électro", "Pop"],
    goals: ["projet"],
    bio: "Claviériste et sound designer, je compose des ambiances synthétiques. Je cherche un chanteur ou une chanteuse.",
    hue: 240,
  },
  {
    email: "sofia.navarro@meetune-club.invalid",
    name: "Sofia Navarro",
    city: "Perpignan",
    level: Level.CONFIRME,
    instruments: ["Percussions"],
    genres: ["Reggae", "Folk"],
    goals: ["groupe", "jam"],
    bio: "Percussionniste (congas, cajón, djembé). J'apporte du rythme et de la couleur aux groupes acoustiques et reggae.",
    hue: 30,
  },
  {
    email: "adrien.perrin@meetune-club.invalid",
    name: "Adrien Perrin",
    city: "Nantes",
    level: Level.PRO,
    instruments: ["Guitare", "Chant"],
    genres: ["Rock", "Blues"],
    goals: ["groupe", "studio"],
    bio: "Guitariste-chanteur, plusieurs albums enregistrés. Je monte un nouveau groupe rock blues et je cherche rythmique et clavier.",
    hue: 350,
  },
];
