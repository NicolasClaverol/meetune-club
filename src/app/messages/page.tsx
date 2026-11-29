import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import RequestList from "@/components/contact/RequestList";
import { getRequestsForUser } from "@/lib/contacts";
import { getProfileByUserId } from "@/lib/musicians";
import { requireUserId } from "@/lib/session";

export const metadata: Metadata = {
  title: "Messages · Meetune Club",
};

async function Requests() {
  // Page réservée (deuxième barrière, après proxy.ts) : sans compte connecté,
  // requireUserId redirige vers /connexion.
  const userId = await requireUserId();

  const [profile, { received, sent }] = await Promise.all([
    getProfileByUserId(userId),
    getRequestsForUser(userId),
  ]);

  // Comme pour l'envoi : la messagerie suppose d'avoir un profil.
  if (!profile) redirect("/onboarding");

  return (
    <div className="flex flex-col gap-10">
      <RequestList
        kind="received"
        title="Demandes reçues"
        emptyText="Aucune demande reçue pour l'instant."
        requests={received}
      />
      <RequestList
        kind="sent"
        title="Demandes envoyées"
        emptyText="Vous n'avez encore contacté personne. Explorez les profils pour trouver des musiciens."
        requests={sent}
      />
    </div>
  );
}

export default function MessagesPage() {
  return (
    <section className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-3xl font-bold sm:text-4xl">Messages</h1>
      <p className="mt-2 text-muted">Vos demandes de contact, reçues et envoyées.</p>

      <div className="mt-8">
        <Suspense
          fallback={
            <p role="status" className="text-muted">
              Chargement de vos messages…
            </p>
          }
        >
          <Requests />
        </Suspense>
      </div>
    </section>
  );
}
