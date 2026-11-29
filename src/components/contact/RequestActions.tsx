"use client";
// Boutons « Accepter » et « Refuser » d'une demande reçue en attente.

import { useActionState } from "react";
import { respondToRequest, type RespondState } from "@/lib/contact-actions";

const initialState: RespondState = {};

export default function RequestActions({ requestId }: { requestId: string }) {
  const [state, formAction, pending] = useActionState(respondToRequest, initialState);

  return (
    // Un seul formulaire, deux boutons d'envoi : le navigateur n'envoie que le
    // name/value du bouton cliqué (decision=ACCEPTED ou decision=DECLINED).
    // L'identifiant de la demande est dans un champ caché : sans danger, car
    // le serveur vérifie que le compte connecté en est bien le destinataire.
    <form action={formAction} className="mt-4 flex flex-col gap-2">
      <input type="hidden" name="requestId" value={requestId} />
      <div className="flex flex-wrap gap-3">
        <button
          type="submit"
          name="decision"
          value="ACCEPTED"
          disabled={pending}
          className="min-h-11 rounded-lg bg-accent px-5 font-semibold text-background transition-colors hover:bg-amber-400 disabled:cursor-wait disabled:opacity-60"
        >
          Accepter
        </button>
        <button
          type="submit"
          name="decision"
          value="DECLINED"
          disabled={pending}
          className="min-h-11 rounded-lg border border-white/15 px-5 font-semibold text-foreground transition-colors hover:bg-white/5 disabled:cursor-wait disabled:opacity-60"
        >
          Refuser
        </button>
      </div>
      <p aria-live="polite" className="text-sm text-red-300 empty:hidden">
        {state.error}
      </p>
    </form>
  );
}
