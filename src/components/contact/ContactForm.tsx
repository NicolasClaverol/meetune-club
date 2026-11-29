"use client";
// Formulaire « Contacter » affiché sur le profil public d'un musicien.

import { useActionState } from "react";
import { sendContactRequest, type ContactFormState } from "@/lib/contact-actions";
import { CONTACT_MAX, CONTACT_MIN } from "@/lib/validation";

const initialState: ContactFormState = { message: "", sent: false };

interface ContactFormProps {
  /** Profil visé : seul identifiant envoyé au serveur (le destinataire est retrouvé en base). */
  profileId: string;
  /** Prénom et nom du musicien, pour les textes du formulaire. */
  name: string;
}

export default function ContactForm({ profileId, name }: ContactFormProps) {
  const [state, formAction, pending] = useActionState(sendContactRequest, initialState);

  if (state.sent) {
    return (
      <p role="status" className="font-semibold text-foreground">
        Demande envoyée à {name}. Sa réponse apparaîtra dans vos messages.
      </p>
    );
  }

  return (
    // <details> : bloc repliable natif, sans JavaScript (comme le panneau de
    // filtres). Le formulaire ne s'affiche qu'après un clic sur « Contacter ».
    // open : on le garde ouvert après une erreur, pour voir le message.
    <details open={Boolean(state.error || state.messageError)}>
      <summary className="inline-flex min-h-11 cursor-pointer list-none items-center [&::-webkit-details-marker]:hidden rounded-lg bg-accent px-6 font-semibold text-background transition-colors hover:bg-amber-400">
        Contacter
      </summary>

      <form action={formAction} className="mt-4 flex flex-col gap-3">
        {/* Champ caché : le profil visé. Il est public (dans l'adresse de la page) ;
            l'expéditeur, lui, vient de la session côté serveur. */}
        <input type="hidden" name="profileId" value={profileId} />

        <label htmlFor="contact-message" className="text-sm text-muted">
          Votre message à {name}
        </label>
        <textarea
          id="contact-message"
          name="message"
          rows={4}
          required
          minLength={CONTACT_MIN}
          maxLength={CONTACT_MAX}
          defaultValue={state.message}
          aria-invalid={state.messageError ? true : undefined}
          aria-describedby={
            state.messageError ? "contact-message-aide contact-message-erreur" : "contact-message-aide"
          }
          className={`w-full rounded-lg border bg-background px-3 py-2 text-foreground ${state.messageError ? "border-red-400" : "border-white/10"}`}
        />
        <p id="contact-message-aide" className="text-sm text-muted">
          {CONTACT_MIN} à {CONTACT_MAX} caractères. Si {name} accepte votre demande, vous verrez
          chacun l&apos;adresse e-mail de l&apos;autre dans vos messages.
        </p>
        {state.messageError && (
          <p id="contact-message-erreur" className="text-sm text-red-300">
            {state.messageError}
          </p>
        )}

        <p aria-live="polite" className="text-sm text-red-300 empty:hidden">
          {state.error}
        </p>

        <button
          type="submit"
          disabled={pending}
          className="min-h-11 rounded-lg bg-accent px-6 font-semibold text-background transition-colors hover:bg-amber-400 disabled:cursor-wait disabled:opacity-60 sm:self-start"
        >
          {pending ? "Envoi…" : "Envoyer la demande"}
        </button>
      </form>
    </details>
  );
}
