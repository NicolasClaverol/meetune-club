"use client"; // Next exige un composant client pour error.tsx (il réagit à un clic).

import ErrorState from "@/components/ui/ErrorState";

// Affiché à la place de la page si le rendu échoue (base de données injoignable…).
export default function ProfileError({ retry }: { retry: () => void }) {
  return (
    <ErrorState
      title="Impossible de charger votre profil"
      message="Un problème temporaire nous empêche d'afficher votre profil. Réessayez dans un instant."
      retry={retry}
    />
  );
}
