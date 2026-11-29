// Liste de référence des instruments, partagée par le script de seed (qui
// remplit la table Instrument) et par le site (emojis, voir labels.ts).
// Ce fichier n'importe rien : il peut être utilisé partout, y compris dans un
// composant client, sans emporter d'autres données dans le navigateur.
export const INSTRUMENTS = [
  "Guitare",
  "Basse",
  "Batterie",
  "Chant",
  "Piano / Clavier",
  "Violon",
  "Saxophone",
  "Trompette",
  "Flûte",
  "Percussions",
  "DJ / Machines",
] as const;

/** Nom d'un instrument de la liste ("Guitare" | "Basse" | …). */
export type Instrument = (typeof INSTRUMENTS)[number];
