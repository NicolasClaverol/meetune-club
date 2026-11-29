// Validation des formulaires, côté serveur.
// Ces fonctions sont « pures » : elles reçoivent des valeurs et renvoient des
// erreurs, sans toucher à la base. Elles sont donc faciles à lire et à tester.

import { Level } from "@/generated/prisma/enums";
import type { ReferenceLists } from "@/lib/musicians";

// Limites du mot de passe.
// - 8 caractères minimum : en dessous, un mot de passe se devine trop vite.
// - 72 maximum : bcrypt ne prend en compte que les 72 premiers octets. Au-delà,
//   deux mots de passe qui ne diffèrent qu'après le 72e octet donneraient le
//   même hash. On refuse plutôt que de tronquer en silence.
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 72;

// Format volontairement simple : « quelque chose @ quelque chose . quelque chose »,
// sans espace. Une regex « complète » des e-mails est illisible et ne garantit
// pas que l'adresse existe ; seul un e-mail de confirmation le pourrait.
const EMAIL_FORMAT = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Message d'erreur par champ ; un champ absent n'a pas d'erreur. */
export interface SignupErrors {
  email?: string;
  password?: string;
  confirm?: string;
}

/** E-mail « nettoyé » : sans espaces autour et en minuscules. */
export function normalizeEmail(email: string): string {
  // Sans ça, « Lea@Mail.fr » et « lea@mail.fr » créeraient deux comptes
  // différents pour la même personne.
  return email.trim().toLowerCase();
}

export function validateSignup(email: string, password: string, confirm: string): SignupErrors {
  const errors: SignupErrors = {};

  if (!email) errors.email = "Indiquez votre adresse e-mail.";
  else if (!EMAIL_FORMAT.test(email)) errors.email = "Cette adresse e-mail n'est pas valide.";

  // TextEncoder compte les octets (ce que voit bcrypt) et non les caractères :
  // « é » compte pour 2 octets, un emoji pour 4.
  const passwordBytes = new TextEncoder().encode(password).length;
  if (password.length < PASSWORD_MIN) {
    errors.password = `Le mot de passe doit contenir au moins ${PASSWORD_MIN} caractères.`;
  } else if (passwordBytes > PASSWORD_MAX) {
    errors.password = "Le mot de passe est trop long.";
  }

  // La confirmation n'est vérifiée que si le mot de passe lui-même est correct :
  // inutile d'afficher deux erreurs pour le même problème.
  if (!errors.password && confirm !== password) {
    errors.confirm = "Les deux mots de passe ne sont pas identiques.";
  }

  return errors;
}

// ---------------------------------------------------------------------------
// Profil de musicien (création et modification)
// ---------------------------------------------------------------------------

export const NAME_MAX = 60;
export const CITY_MAX = 60;
export const BIO_MIN = 20;
export const BIO_MAX = 1000;

/** Valeurs du formulaire de profil, telles que saisies (textes et listes de noms). */
export interface ProfileValues {
  name: string;
  city: string;
  /** Code INSEE de la suggestion choisie, vide si aucune (voir CommuneCombobox). */
  cityCode: string;
  level: string;
  bio: string;
  youtubeUrl: string;
  instruments: string[];
  genres: string[];
  goals: string[];
}

/** Formulaire vide, pour la création du profil. */
export const EMPTY_PROFILE: ProfileValues = {
  name: "",
  city: "",
  cityCode: "",
  level: "",
  bio: "",
  youtubeUrl: "",
  instruments: [],
  genres: [],
  goals: [],
};

export type ProfileErrors = Partial<Record<keyof ProfileValues, string>>;

/**
 * Lien YouTube accepté seulement s'il commence par https://www.youtube.com/
 * ou https://youtu.be/.
 *
 * Pourquoi c'est important : ce lien est affiché sur le profil public dans un
 * <a href>. Un lien « javascript:alert(document.cookie) » ne mène nulle part :
 * il EXÉCUTE du code dans notre site quand un visiteur clique dessus (attaque
 * XSS). Ce code pourrait agir au nom du visiteur connecté. React bloque déjà
 * ce type de lien, mais on ne laisse pas entrer en base une donnée dangereuse
 * en comptant sur une seule protection.
 *
 * Pourquoi new URL() plutôt qu'une comparaison de texte : value.startsWith(
 * "https://www.youtube.com") accepterait « https://www.youtube.com.pirate.fr ».
 * new URL() découpe l'adresse comme le ferait le navigateur : on vérifie
 * séparément le protocole (https:) et le nom exact du site (hostname).
 * « https://www.youtube.com@pirate.fr » est aussi refusé : son hostname est pirate.fr.
 */
export function isYoutubeUrl(value: string): boolean {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return false; // pas une adresse du tout (ex. : « ma chaîne »)
  }
  return url.protocol === "https:" && (url.hostname === "www.youtube.com" || url.hostname === "youtu.be");
}

// Texte obligatoire, entre min et max caractères (espaces autour déjà retirés).
function checkText(value: string, min: number, max: number, what: string): string | undefined {
  if (!value) return `Indiquez ${what}.`;
  if (value.length < min) return `${capitalize(what)} doit contenir au moins ${min} caractères.`;
  if (value.length > max) return `${capitalize(what)} ne doit pas dépasser ${max} caractères.`;
  return undefined;
}

// Liste de cases à cocher : au moins une, et seulement des valeurs connues.
// Le formulaire n'affiche que des cases de la base, mais on peut envoyer
// n'importe quel nom en le trafiquant : on vérifie donc chaque valeur.
function checkChoices(chosen: string[], allowed: string[], what: string): string | undefined {
  if (chosen.length === 0) return `Choisissez au moins ${what}.`;
  if (chosen.some((value) => !allowed.includes(value))) return "Ce choix n'existe pas.";
  return undefined;
}

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

export function validateProfile(values: ProfileValues, lists: ReferenceLists): ProfileErrors {
  const errors: ProfileErrors = {
    name: checkText(values.name, 2, NAME_MAX, "votre nom"),
    // Le texte tapé doit être présent ; la commune elle-même est ensuite
    // vérifiée auprès de l'API par saveProfile.
    city: checkText(values.city, 1, CITY_MAX, "votre commune"),
    bio: checkText(values.bio, BIO_MIN, BIO_MAX, "votre présentation"),
    instruments: checkChoices(values.instruments, lists.instruments, "un instrument"),
    genres: checkChoices(values.genres, lists.genres, "un genre"),
    goals: checkChoices(values.goals, lists.goals, "un objectif"),
  };

  // Le niveau doit être une des valeurs de l'enum Prisma (DEBUTANT, CONFIRME…).
  if (!Object.values<string>(Level).includes(values.level)) {
    errors.level = "Choisissez votre niveau.";
  }

  // Champ facultatif : vérifié seulement s'il est rempli.
  if (values.youtubeUrl && !isYoutubeUrl(values.youtubeUrl)) {
    errors.youtubeUrl =
      "Le lien doit commencer par https://www.youtube.com/ ou https://youtu.be/.";
  }

  // On retire les champs sans erreur (undefined) : un objet vide = formulaire valide.
  return Object.fromEntries(
    Object.entries(errors).filter(([, message]) => message !== undefined),
  ) as ProfileErrors;
}

// ---------------------------------------------------------------------------
// Demande de contact
// ---------------------------------------------------------------------------

export const CONTACT_MIN = 10;
export const CONTACT_MAX = 500;

/** Message d'erreur, ou undefined si le message (déjà sans espaces autour) est valide. */
export function validateContactMessage(message: string): string | undefined {
  return checkText(message, CONTACT_MIN, CONTACT_MAX, "votre message");
}
