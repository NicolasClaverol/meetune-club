import type { Metadata } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import "./globals.css";

// next/font télécharge les polices au moment du build et les sert depuis notre site :
// pas de requête vers Google côté visiteur, et pas de « saut » du texte au chargement.
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  // Modèle de titre : une page qui déclare title: "Connexion" obtient
  // « Connexion · Meetune Club » dans l'onglet. « default » sert aux pages
  // sans titre (l'accueil, la page introuvable).
  title: { default: "Meetune Club", template: "%s · Meetune Club" },
  description:
    "Trouvez des musiciens près de chez vous selon l'instrument, le style, le niveau et vos objectifs.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="fr"
      className={`${inter.variable} ${spaceGrotesk.variable} h-full antialiased`}
    >
      {/* flex-col + flex-1 sur <main> : le footer reste en bas même si la page est courte. */}
      <body className="flex min-h-full flex-col">
        {/* Lien d'évitement : premier élément atteint avec Tab. Il permet aux
            personnes qui naviguent au clavier ou avec un lecteur d'écran de
            sauter l'en-tête. Invisible (sr-only) jusqu'à ce qu'il reçoive le focus. */}
        <a
          href="#contenu"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-lg focus:bg-accent focus:px-4 focus:py-3 focus:font-semibold focus:text-background"
        >
          Aller au contenu
        </a>
        <Header />
        {/* tabIndex={-1} : le focus peut être placé sur <main> par le lien
            d'évitement (sans en faire une étape de la navigation au clavier). */}
        <main id="contenu" tabIndex={-1} className="flex-1 focus:outline-none">
          {children}
        </main>
        <Footer />
      </body>
    </html>
  );
}
