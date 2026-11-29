"use client";
// Composant client : useActionState a besoin de tourner dans le navigateur pour
// afficher les erreurs renvoyées par le serveur sans recharger la page.

import Link from "next/link";
import { useActionState } from "react";
import { signup, type SignupState } from "@/app/inscription/actions";
import { PASSWORD_MIN } from "@/lib/validation";

const initialState: SignupState = { errors: {}, email: "", success: false };

const inputClasses =
  "min-h-11 w-full rounded-lg border bg-background px-3 text-foreground placeholder:text-muted";

interface FieldProps {
  name: string;
  label: string;
  type: "email" | "password";
  autoComplete: string;
  error?: string;
  /** Indication affichée sous le champ (ex. : longueur minimale). */
  hint?: string;
  defaultValue?: string;
  minLength?: number;
}

function Field({ name, label, type, autoComplete, error, hint, defaultValue, minLength }: FieldProps) {
  const id = `inscription-${name}`;
  // aria-describedby relie le champ à son indication et à son erreur : un
  // lecteur d'écran les lit quand on arrive sur le champ.
  const describedBy = [hint && `${id}-aide`, error && `${id}-erreur`].filter(Boolean).join(" ");

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm text-muted">
        {label}
      </label>
      <input
        id={id}
        name={name}
        type={type}
        autoComplete={autoComplete}
        required
        minLength={minLength}
        defaultValue={defaultValue}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy || undefined}
        // Bordure rouge en cas d'erreur, en plus du texte : la couleur seule ne suffit pas.
        className={`${inputClasses} ${error ? "border-red-400" : "border-white/10"}`}
      />
      {hint && (
        <p id={`${id}-aide`} className="text-sm text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-erreur`} className="text-sm text-red-300">
          {error}
        </p>
      )}
    </div>
  );
}

export default function SignupForm() {
  // useActionState relie le formulaire à la Server Action :
  // - state : ce que signup a renvoyé au dernier envoi (erreurs, e-mail, succès) ;
  // - formAction : à donner au <form>, il appelle signup sur le serveur ;
  // - pending : vrai pendant l'envoi, pour désactiver le bouton.
  const [state, formAction, pending] = useActionState(signup, initialState);

  if (state.success) {
    return (
      <div role="status" className="rounded-2xl border border-white/10 bg-surface p-6 text-center sm:p-8">
        <h2 className="text-xl font-bold">Compte créé !</h2>
        <p className="mt-2 text-muted">
          Bienvenue sur Meetune Club. Votre compte <span className="text-foreground">{state.email}</span>{" "}
          est prêt ; la connexion arrive très bientôt.
        </p>
        <Link
          href="/musiciens"
          className="mt-6 inline-flex min-h-11 items-center rounded-lg border border-primary/60 px-4 font-semibold text-violet-200 transition-colors hover:bg-primary/20"
        >
          Explorer les musiciens
        </Link>
      </div>
    );
  }

  return (
    // noValidate n'est PAS mis : la validation du navigateur (required, type,
    // minLength) donne un retour immédiat. La vraie vérification reste celle du serveur.
    <form
      action={formAction}
      className="flex flex-col gap-4 rounded-2xl border border-white/10 bg-surface p-6 sm:p-8"
    >
      <Field
        name="email"
        label="Adresse e-mail"
        type="email"
        autoComplete="email"
        error={state.errors.email}
        defaultValue={state.email}
      />
      <Field
        name="password"
        label="Mot de passe"
        type="password"
        // "new-password" : le navigateur propose de générer un mot de passe solide.
        autoComplete="new-password"
        minLength={PASSWORD_MIN}
        hint={`${PASSWORD_MIN} caractères minimum.`}
        error={state.errors.password}
      />
      <Field
        name="confirm"
        label="Confirmer le mot de passe"
        type="password"
        autoComplete="new-password"
        minLength={PASSWORD_MIN}
        error={state.errors.confirm}
      />

      {/* aria-live : le message est annoncé par les lecteurs d'écran dès qu'il apparaît. */}
      <p aria-live="polite" className="text-sm text-red-300 empty:hidden">
        {state.message}
      </p>

      <button
        type="submit"
        disabled={pending}
        className="min-h-11 rounded-lg bg-accent font-semibold text-background transition-colors hover:bg-amber-400 disabled:cursor-wait disabled:opacity-60"
      >
        {pending ? "Création du compte…" : "Créer mon compte"}
      </button>
    </form>
  );
}
