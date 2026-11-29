// Validation des formulaires, côté serveur.
// Ces fonctions sont « pures » : elles reçoivent des valeurs et renvoient des
// erreurs, sans toucher à la base. Elles sont donc faciles à lire et à tester.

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
