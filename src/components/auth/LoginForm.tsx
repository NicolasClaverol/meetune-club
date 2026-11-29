"use client";
// Même principe que SignupForm : useActionState affiche la réponse du serveur.

import { useActionState } from "react";
import { login, type LoginState } from "@/app/connexion/actions";
import FormField from "@/components/ui/FormField";

const initialState: LoginState = { email: "" };

export default function LoginForm() {
  const [state, formAction, pending] = useActionState(login, initialState);

  return (
    <form
      action={formAction}
      className="flex flex-col gap-4 rounded-2xl border border-white/10 bg-surface p-6 sm:p-8"
    >
      <FormField
        id="connexion-email"
        name="email"
        label="Adresse e-mail"
        type="email"
        autoComplete="email"
        defaultValue={state.email}
      />
      <FormField
        id="connexion-password"
        name="password"
        label="Mot de passe"
        type="password"
        // "current-password" : le navigateur propose le mot de passe enregistré.
        autoComplete="current-password"
      />

      {/* Erreur générale et non sous un champ : on ne dit pas lequel des deux est faux.
          aria-live : annoncée par les lecteurs d'écran dès qu'elle apparaît. */}
      <p aria-live="polite" className="text-sm text-red-300 empty:hidden">
        {state.error}
      </p>

      <button
        type="submit"
        disabled={pending}
        className="min-h-11 rounded-lg bg-accent font-semibold text-background transition-colors hover:bg-amber-400 disabled:cursor-wait disabled:opacity-60"
      >
        {pending ? "Connexion…" : "Se connecter"}
      </button>
    </form>
  );
}
