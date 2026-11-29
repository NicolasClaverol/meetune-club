// Configuration de l'authentification (Auth.js / NextAuth v5).
// NextAuth() renvoie les quatre outils utilisés dans tout le site :
// - handlers : la route API /api/auth/* (voir app/api/auth/[...nextauth]/route.ts) ;
// - auth()   : « qui est connecté ? », utilisable dans les composants serveur ;
// - signIn() et signOut() : connexion et déconnexion, depuis une Server Action.

import { compare } from "bcryptjs";
import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { prisma } from "@/lib/db";
import { normalizeEmail } from "@/lib/validation";

// Hash bcrypt (coût 12) d'une chaîne aléatoire que personne ne connaît.
// Si l'e-mail n'existe pas, on compare quand même le mot de passe avec ce hash :
// la réponse prend alors le même temps (environ 250 ms) qu'avec un vrai compte.
// Sans ça, une réponse plus rapide révélerait « cet e-mail n'est pas inscrit ».
const DUMMY_HASH = "$2b$12$T0qNdDV.1WNQkffDANbN6.BXh/qCgsyZ3xa8sYEdwtGagLPjFXqUG";

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    // « Credentials » : connexion par identifiants (e-mail + mot de passe)
    // vérifiés par notre propre code, plutôt que par Google, GitHub, etc.
    Credentials({
      // Noms des champs attendus ; notre formulaire est fait à la main
      // (LoginForm.tsx), cette liste sert seulement à les déclarer.
      credentials: { email: {}, password: {} },

      // Appelée par signIn("credentials", …). Renvoie l'utilisateur si les
      // identifiants sont bons, ou null : Auth.js lève alors une erreur
      // « CredentialsSignin », que l'action de connexion transforme en message.
      async authorize(credentials) {
        // Les valeurs arrivent du navigateur : on vérifie que ce sont des textes.
        const email =
          typeof credentials.email === "string" ? normalizeEmail(credentials.email) : "";
        const password = typeof credentials.password === "string" ? credentials.password : "";
        if (!email || !password) return null;

        const user = await prisma.user.findUnique({
          where: { email },
          select: { id: true, email: true, password: true },
        });

        // compare() hache le mot de passe saisi avec le sel contenu dans le hash
        // stocké, puis compare les deux résultats. Les comptes de démonstration
        // ont le mot de passe "!" (voir prisma/seed.ts) : compare() renvoie
        // toujours false pour eux, ils ne peuvent donc pas être utilisés.
        const passwordMatches = await compare(password, user?.password ?? DUMMY_HASH);
        if (!user || !passwordMatches) return null;

        // Ce qui est renvoyé ici est rangé dans le jeton de session.
        // Jamais le hash du mot de passe.
        return { id: user.id, email: user.email };
      },
    }),
  ],

  // Session « JWT » : un cookie chiffré avec AUTH_SECRET qui contient l'identité
  // du musicien. Aucune table Session en base, et aucune requête pour savoir qui
  // est connecté. C'est d'ailleurs le seul mode accepté avec Credentials.
  // Limite : on ne peut pas fermer une session à distance avant son expiration
  // (30 jours par défaut).
  session: { strategy: "jwt" },

  callbacks: {
    // Par défaut, la session ne contient que le nom, l'e-mail et l'image.
    // L'identifiant du compte est pourtant déjà dans le jeton : Auth.js l'y
    // range sous le nom « sub » (subject, le « sujet » du jeton) à la connexion.
    // On le recopie dans session.user.id pour savoir à qui appartient un profil.
    session({ session, token }) {
      if (token.sub) session.user.id = token.sub;
      return session;
    },
  },

  // Nos propres pages à la place des pages par défaut d'Auth.js.
  pages: { signIn: "/connexion" },

  // Par défaut, Auth.js écrit chaque mauvais mot de passe comme une erreur,
  // avec toute la pile d'appels, dans les journaux du serveur. Un mot de passe
  // faux est un cas normal, déjà géré par un message : on ne garde que les
  // vraies erreurs.
  logger: {
    error(error) {
      if (error instanceof CredentialsSignin) return;
      console.error(error);
    },
  },
});
