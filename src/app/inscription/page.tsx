import type { Metadata } from "next";
import SignupForm from "@/components/auth/SignupForm";

export const metadata: Metadata = {
  title: "Inscription · Meetune Club",
  description: "Créez votre compte Meetune Club pour rencontrer d'autres musiciens.",
};

// La page reste un composant serveur (titre, texte) ; seul le formulaire,
// qui réagit aux envois, est un composant client.
export default function SignupPage() {
  return (
    <section className="mx-auto max-w-md px-4 py-10">
      <h1 className="text-3xl font-bold sm:text-4xl">Créer un compte</h1>
      <p className="mt-2 text-muted">
        Une adresse e-mail et un mot de passe suffisent. Vous compléterez votre profil de musicien
        juste après.
      </p>

      <div className="mt-8">
        <SignupForm />
      </div>
    </section>
  );
}
