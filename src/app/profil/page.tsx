import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import ProfileForm from "@/components/profile/ProfileForm";
import { FormSkeleton } from "@/components/ui/Skeleton";
import { getProfileByUserId, getReferenceLists, type Musician } from "@/lib/musicians";
import { requireUserId } from "@/lib/session";
import type { ProfileValues } from "@/lib/validation";

export const metadata: Metadata = {
  title: "Mon profil",
  description: "Modifiez votre profil de musicien.",
  // Page privée : propre à chaque musicien connecté, sans intérêt pour un
  // moteur de recherche. robots index: false ajoute <meta name="robots" content="noindex">.
  robots: { index: false },
};

// Le profil lu en base devient les valeurs de départ du formulaire : le même
// format que celui que le formulaire renvoie (textes et listes de noms).
function toFormValues(profile: Musician): ProfileValues {
  return {
    name: profile.name,
    city: profile.city,
    cityCode: profile.cityCode ?? "", // null en base (ancien profil) = aucun code
    level: profile.level,
    bio: profile.bio,
    youtubeUrl: profile.youtubeUrl ?? "", // null en base = champ vide
    instruments: profile.instruments.map(({ name }) => name),
    genres: profile.genres.map(({ name }) => name),
    goals: profile.goals.map(({ name }) => name),
  };
}

async function EditProfileForm() {
  // Page réservée : sans compte connecté, requireUserId redirige vers /connexion.
  const userId = await requireUserId();

  // Les deux lectures sont indépendantes : on les lance en même temps.
  const [profile, lists] = await Promise.all([getProfileByUserId(userId), getReferenceLists()]);

  // Pas encore de profil : rien à modifier, on l'envoie le créer.
  if (!profile) redirect("/onboarding");

  return (
    <>
      <p className="mb-6 text-muted">
        <Link
          href={`/musiciens/${profile.id}`}
          className="inline-flex min-h-11 items-center font-semibold text-violet-200 underline-offset-4 hover:underline"
        >
          Voir mon profil public
        </Link>
      </p>
      {/* Profil créé avant la recherche par proximité : pas encore de commune
          vérifiée, donc absent des recherches par distance. */}
      {!profile.cityCode && (
        <p className="mb-6 rounded-lg bg-primary/10 px-4 py-3">
          Choisissez votre commune dans la liste des suggestions pour apparaître dans les
          recherches par distance.
        </p>
      )}
      <ProfileForm
        lists={lists}
        initialValues={toFormValues(profile)}
        submitLabel="Enregistrer les modifications"
      />
    </>
  );
}

export default function EditProfilePage() {
  return (
    <section className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="text-3xl font-bold sm:text-4xl">Mon profil</h1>
      <p className="mt-2 text-muted">Modifiez les informations visibles par les autres musiciens.</p>

      <div className="mt-6">
        <Suspense fallback={<FormSkeleton label="Chargement de votre profil…" />}>
          <EditProfileForm />
        </Suspense>
      </div>
    </section>
  );
}
