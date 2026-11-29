import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import ProfileForm from "@/components/profile/ProfileForm";
import { FormSkeleton } from "@/components/ui/Skeleton";
import { getProfileByUserId, getReferenceLists } from "@/lib/musicians";
import { requireUserId } from "@/lib/session";
import { EMPTY_PROFILE } from "@/lib/validation";

export const metadata: Metadata = {
  title: "Créer mon profil",
  description: "Créez votre profil de musicien.",
  // Page privée : propre à chaque musicien connecté, sans intérêt pour un
  // moteur de recherche. robots index: false ajoute <meta name="robots" content="noindex">.
  robots: { index: false },
};

// Partie qui dépend du visiteur (session) et de la base (listes) : affichée
// dans un Suspense, pendant que le titre de la page s'affiche tout de suite.
async function OnboardingForm() {
  // Page réservée : sans compte connecté, requireUserId redirige vers /connexion.
  const userId = await requireUserId();

  // Profil déjà créé : on l'envoie le modifier sur /profil. Sans ça, envoyer
  // ce formulaire vide remplacerait son profil existant (saveProfile fait un upsert).
  if (await getProfileByUserId(userId)) redirect("/profil");

  const lists = await getReferenceLists();
  return <ProfileForm lists={lists} initialValues={EMPTY_PROFILE} submitLabel="Créer mon profil" />;
}

export default function OnboardingPage() {
  return (
    <section className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="text-3xl font-bold sm:text-4xl">Créez votre profil</h1>
      <p className="mt-2 text-muted">
        Ces informations seront visibles par les autres musiciens. Vous pourrez les modifier plus tard.
      </p>

      <div className="mt-8">
        <Suspense fallback={<FormSkeleton label="Chargement du formulaire…" />}>
          <OnboardingForm />
        </Suspense>
      </div>
    </section>
  );
}
