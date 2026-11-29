import Link from "next/link";
import ContactForm from "@/components/contact/ContactForm";
import { getContactStatus } from "@/lib/contacts";
import { REQUEST_STATUS_LABELS } from "@/lib/labels";
import { getProfileByUserId } from "@/lib/musicians";
import { getUserId } from "@/lib/session";

interface ContactSectionProps {
  /** Profil affiché sur la page. */
  profileId: string;
  /** Compte propriétaire de ce profil (reste côté serveur, jamais envoyé au navigateur). */
  ownerId: string;
  name: string;
}

const linkClasses =
  "inline-flex min-h-11 items-center font-semibold text-violet-200 underline-offset-4 hover:underline";

// Bloc « Contact » du profil public. Il dépend du visiteur (connecté ou non,
// avec ou sans profil, déjà en contact ou non) : il est affiché dans un
// Suspense, pendant que le reste du profil, identique pour tous, s'affiche.
// Une seule situation est affichée, testée dans cet ordre.
export default async function ContactSection({ profileId, ownerId, name }: ContactSectionProps) {
  const viewerId = await getUserId();

  // 1. Visiteur non connecté.
  if (!viewerId) {
    return (
      <Link href="/connexion" className={linkClasses}>
        Se connecter pour contacter {name}
      </Link>
    );
  }

  // 2. Son propre profil.
  if (viewerId === ownerId) {
    return (
      <p className="text-muted">
        C&apos;est votre profil.{" "}
        <Link href="/profil" className={linkClasses}>
          Le modifier
        </Link>
      </p>
    );
  }

  const [viewerProfile, status] = await Promise.all([
    getProfileByUserId(viewerId),
    getContactStatus(viewerId, ownerId),
  ]);

  // 3. Connecté, mais sans profil : le destinataire ne saurait pas qui lui écrit.
  if (!viewerProfile) {
    return (
      <Link href="/onboarding" className={linkClasses}>
        Créez votre profil pour contacter {name}
      </Link>
    );
  }

  // 4. Demande déjà envoyée : une seule par paire (@@unique dans le schéma).
  if (status.sentStatus) {
    return (
      <p className="text-muted">
        Demande envoyée. Statut :{" "}
        <span className="font-semibold text-foreground">
          {REQUEST_STATUS_LABELS[status.sentStatus]}
        </span>
      </p>
    );
  }

  // 5. L'autre musicien a déjà écrit : on lui répond plutôt que de créer une
  //    deuxième demande en sens inverse (règle revérifiée dans sendContactRequest).
  if (status.hasReceived) {
    return (
      <p className="text-muted">
        Cette personne vous a déjà écrit.{" "}
        <Link href="/messages" className={linkClasses}>
          Voir vos messages
        </Link>
      </p>
    );
  }

  // 6. Tous les cas précédents écartés : le formulaire.
  return <ContactForm profileId={profileId} name={name} />;
}
