"use client";
// Formulaire de profil, utilisé tel quel pour la création (/onboarding) et,
// plus tard, pour la modification (/profil) : seules les valeurs de départ
// et le texte du bouton changent.

import { useActionState } from "react";
import CommuneCombobox from "@/components/ui/CommuneCombobox";
import FormField from "@/components/ui/FormField";
import InstrumentLabel from "@/components/ui/InstrumentLabel";
import { GOAL_LABELS, LEVEL_LABELS } from "@/lib/labels";
import { saveProfile, type ProfileFormState } from "@/lib/profile-actions";
import type { ReferenceLists } from "@/lib/musicians";
import {
  BIO_MAX,
  BIO_MIN,
  NAME_MAX,
  type ProfileValues,
} from "@/lib/validation";

interface Choice {
  value: string;
  /** Texte de l'étiquette : du texte simple, ou un élément (ex. emoji + nom). */
  label: React.ReactNode;
}

interface ChoiceGroupProps {
  name: string;
  legend: string;
  /** checkbox : plusieurs choix possibles ; radio : un seul. */
  type: "checkbox" | "radio";
  choices: Choice[];
  /** Valeurs cochées au départ. */
  checked: string[];
  error?: string;
}

// Groupe de cases à cocher ou de boutons radio. <fieldset> et <legend> donnent
// un titre commun au groupe : un lecteur d'écran annonce « Instruments, Guitare,
// case à cocher » au lieu de « Guitare » seul.
function ChoiceGroup({ name, legend, type, choices, checked, error }: ChoiceGroupProps) {
  const errorId = `profil-${name}-erreur`;
  return (
    <fieldset aria-describedby={error ? errorId : undefined}>
      <legend className="text-sm text-muted">{legend}</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {choices.map((choice) => (
          // Toute l'étiquette est cliquable (min-h-11 : facile à toucher).
          // has-checked: colore l'étiquette quand la case qu'elle contient est cochée.
          <label
            key={choice.value}
            className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-field px-3 transition-colors has-checked:border-primary has-checked:bg-primary/15"
          >
            <input
              type={type}
              name={name}
              value={choice.value}
              defaultChecked={checked.includes(choice.value)}
              className="size-4 accent-primary"
            />
            {choice.label}
          </label>
        ))}
      </div>
      {error && (
        <p id={errorId} className="mt-1 text-sm text-red-300">
          {error}
        </p>
      )}
    </fieldset>
  );
}

// Genres : valeur = libellé. Objectifs : libellé lu dans labels.ts.
const sameLabel = (names: string[]) => names.map((name) => ({ value: name, label: name }));
const levelChoices = Object.entries(LEVEL_LABELS).map(([value, label]) => ({ value, label }));

interface ProfileFormProps {
  lists: ReferenceLists;
  initialValues: ProfileValues;
  submitLabel: string;
}

export default function ProfileForm({ lists, initialValues, submitLabel }: ProfileFormProps) {
  const initialState: ProfileFormState = { errors: {}, values: initialValues };
  const [state, formAction, pending] = useActionState(saveProfile, initialState);
  // Après un envoi refusé, on réaffiche ce que la personne avait saisi.
  const { values, errors } = state;
  const hasErrors = Object.keys(errors).length > 0;

  return (
    <form
      action={formAction}
      className="flex flex-col gap-6 rounded-2xl border border-white/10 bg-surface p-6 sm:p-8"
    >
      <FormField
        id="profil-name"
        name="name"
        label="Nom affiché"
        type="text"
        autoComplete="name"
        maxLength={NAME_MAX}
        defaultValue={values.name}
        error={errors.name}
      />
      <CommuneCombobox
        id="profil-city"
        label="Commune"
        nameField="city"
        codeField="cityCode"
        defaultName={values.city}
        defaultCode={values.cityCode}
        required
        placeholder="Ex. : Lyon"
        hint="Tapez au moins 2 lettres, puis choisissez votre commune dans la liste."
        error={errors.city}
      />

      <ChoiceGroup
        name="level"
        legend="Niveau"
        type="radio"
        choices={levelChoices}
        checked={[values.level]}
        error={errors.level}
      />
      <ChoiceGroup
        name="instruments"
        legend="Instruments"
        type="checkbox"
        // Instruments : emoji décoratif + nom (voir InstrumentLabel).
        choices={lists.instruments.map((name) => ({
          value: name,
          label: <InstrumentLabel name={name} />,
        }))}
        checked={values.instruments}
        error={errors.instruments}
      />
      <ChoiceGroup
        name="genres"
        legend="Genres"
        type="checkbox"
        choices={sameLabel(lists.genres)}
        checked={values.genres}
        error={errors.genres}
      />
      <ChoiceGroup
        name="goals"
        legend="Ce que vous cherchez"
        type="checkbox"
        choices={lists.goals.map((name) => ({ value: name, label: GOAL_LABELS[name] ?? name }))}
        checked={values.goals}
        error={errors.goals}
      />

      <div className="flex flex-col gap-1">
        <label htmlFor="profil-bio" className="text-sm text-muted">
          Présentation
        </label>
        <textarea
          id="profil-bio"
          name="bio"
          rows={5}
          required
          minLength={BIO_MIN}
          maxLength={BIO_MAX}
          defaultValue={values.bio}
          aria-invalid={errors.bio ? true : undefined}
          aria-describedby={errors.bio ? "profil-bio-aide profil-bio-erreur" : "profil-bio-aide"}
          className={`w-full rounded-lg border bg-background px-3 py-2 text-foreground ${errors.bio ? "border-red-400" : "border-field"}`}
        />
        <p id="profil-bio-aide" className="text-sm text-muted">
          Votre parcours, vos influences, vos disponibilités ({BIO_MIN} à {BIO_MAX} caractères).
        </p>
        {errors.bio && (
          <p id="profil-bio-erreur" className="text-sm text-red-300">
            {errors.bio}
          </p>
        )}
      </div>

      <FormField
        id="profil-youtubeUrl"
        name="youtubeUrl"
        label="Lien YouTube (facultatif)"
        type="url"
        autoComplete="url"
        required={false}
        hint="Une vidéo ou votre chaîne : https://www.youtube.com/… ou https://youtu.be/…"
        defaultValue={values.youtubeUrl}
        error={errors.youtubeUrl}
      />

      {/* Sur mobile, une erreur peut être tout en haut du formulaire, hors de
          l'écran : ce rappel près du bouton évite de croire que rien ne s'est passé. */}
      <p aria-live="polite" className="text-sm text-red-300 empty:hidden">
        {state.message ?? (hasErrors ? "Certains champs sont à corriger (voir plus haut)." : "")}
      </p>

      <button
        type="submit"
        disabled={pending}
        className="min-h-11 rounded-lg bg-accent font-semibold text-background transition-colors hover:bg-amber-400 disabled:cursor-wait disabled:opacity-60"
      >
        {pending ? "Enregistrement…" : submitLabel}
      </button>
    </form>
  );
}
