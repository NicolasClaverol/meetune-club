import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import ContactSection from "@/components/contact/ContactSection";
import Avatar from "@/components/ui/Avatar";
import Badge from "@/components/ui/Badge";
import InstrumentLabel from "@/components/ui/InstrumentLabel";
import { cityLabel, GOAL_LABELS, LEVEL_LABELS } from "@/lib/labels";
import { getMusicianById } from "@/lib/musicians";

// Pas de generateStaticParams : les profils sont lus dans la base à chaque
// visite. Un profil créé après la mise en ligne s'affiche donc tout de suite,
// et le build n'a pas besoin d'accéder à la base. Pendant la requête, Next
// affiche le squelette de loading.tsx.

// Titre d'onglet propre à chaque profil : « Léa Fontaine (Guitare, Chant) · Meetune Club »
// (la fin vient du modèle de titre défini dans layout.tsx).
export async function generateMetadata({
  params,
}: PageProps<"/musiciens/[id]">): Promise<Metadata> {
  const { id } = await params;
  const musician = await getMusicianById(id);
  if (!musician) return {};

  return {
    title: `${musician.name} (${musician.instruments.map(({ name }) => name).join(", ")})`,
    description: musician.bio,
  };
}

export default async function MusicianProfilePage({ params }: PageProps<"/musiciens/[id]">) {
  const { id } = await params;
  const musician = await getMusicianById(id);

  // Identifiant inconnu (findUnique renvoie null) : on arrête le rendu et Next
  // affiche sa page « introuvable », au lieu de planter plus bas sur
  // musician.name. C'est aussi le cas des anciennes adresses /musiciens/1.
  // Comme loading.tsx a déjà été envoyé au navigateur, le code HTTP reste 200 :
  // Next ajoute alors <meta name="robots" content="noindex"> pour que les
  // moteurs de recherche n'indexent pas cette page.
  if (!musician) notFound();

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <Link
        href="/musiciens"
        className="inline-flex min-h-11 items-center text-muted transition-colors hover:text-foreground"
      >
        ← Retour aux musiciens
      </Link>

      <article className="mt-4 rounded-2xl border border-white/10 bg-surface p-6 sm:p-8">
        {/* Mobile : avatar au-dessus du nom. Dès sm : avatar à côté. */}
        <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-6">
          <Avatar name={musician.name} hue={musician.hue} size="lg" />
          <div>
            <h1 className="text-3xl font-bold sm:text-4xl">{musician.name}</h1>
            <p className="mt-1 text-muted">
              {cityLabel(musician.city, musician.department)} · Niveau{" "}
              <span className="text-foreground">{LEVEL_LABELS[musician.level]}</span>
            </p>
          </div>
        </header>

        <section className="mt-8">
          <h2 className="text-lg font-bold">Instruments</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {musician.instruments.map(({ name }) => (
              <li key={name}>
                <Badge variant="primary">
                  <InstrumentLabel name={name} />
                </Badge>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-6">
          <h2 className="text-lg font-bold">Genres</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {musician.genres.map(({ name }) => (
              <li key={name}>
                <Badge>{name}</Badge>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-6">
          <h2 className="text-lg font-bold">Objectifs</h2>
          <ul className="mt-3 list-inside list-disc space-y-1 text-muted marker:text-primary">
            {musician.goals.map(({ name }) => (
              // Si un objectif de la base n'a pas encore de libellé dans labels.ts,
              // on affiche son nom brut plutôt qu'une ligne vide.
              <li key={name}>{GOAL_LABELS[name] ?? name}</li>
            ))}
          </ul>
        </section>

        <section className="mt-6">
          <h2 className="text-lg font-bold">Présentation</h2>
          <p className="mt-3 leading-relaxed text-muted">{musician.bio}</p>
        </section>

        {/* Affiché seulement si le profil a un lien YouTube (champ facultatif). */}
        {musician.youtubeUrl && (
          <div className="mt-8">
            <a
              href={musician.youtubeUrl}
              target="_blank"
              // noopener : la page YouTube ne peut pas contrôler notre onglet.
              rel="noopener noreferrer"
              className="flex min-h-11 items-center justify-center rounded-lg border border-primary px-6 font-semibold text-violet-200 transition-colors hover:bg-primary/20 sm:inline-flex"
            >
              Voir sur YouTube
              <span className="sr-only"> (s&apos;ouvre dans un nouvel onglet)</span>
            </a>
          </div>
        )}

        <section className="mt-8 border-t border-white/10 pt-6">
          <h2 className="text-lg font-bold">Contact</h2>
          <div className="mt-3">
            {/* Emplacement de même hauteur (44 px) pendant la lecture de la session. */}
            <Suspense fallback={<div aria-hidden="true" className="h-11" />}>
              <ContactSection
                profileId={musician.id}
                ownerId={musician.userId}
                name={musician.name}
              />
            </Suspense>
          </div>
        </section>
      </article>
    </div>
  );
}
