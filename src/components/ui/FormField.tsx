// Champ de formulaire : libellé, saisie, indication et message d'erreur.
// Partagé par l'inscription, la connexion et le formulaire de profil.

interface FormFieldProps {
  /** Identifiant unique dans la page (relie le libellé et les messages au champ). */
  id: string;
  name: string;
  label: string;
  type: "email" | "password" | "text" | "url";
  autoComplete: string;
  error?: string;
  /** Indication affichée sous le champ (ex. : longueur minimale). */
  hint?: string;
  defaultValue?: string;
  minLength?: number;
  maxLength?: number;
  /** Champ obligatoire (oui par défaut). */
  required?: boolean;
}

export default function FormField({
  id,
  name,
  label,
  type,
  autoComplete,
  error,
  hint,
  defaultValue,
  minLength,
  maxLength,
  required = true,
}: FormFieldProps) {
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
        required={required}
        minLength={minLength}
        maxLength={maxLength}
        defaultValue={defaultValue}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy || undefined}
        // Bordure rouge en cas d'erreur, en plus du texte : la couleur seule ne suffit pas.
        className={`min-h-11 w-full rounded-lg border bg-background px-3 text-foreground placeholder:text-muted ${error ? "border-red-400" : "border-white/10"}`}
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
