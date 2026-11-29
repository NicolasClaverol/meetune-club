"use client";
// Champ « commune » avec suggestions (autocomplétion), sans paquet.
// Il suit le modèle « combobox » des recommandations d'accessibilité WAI-ARIA :
// - le champ annonce qu'il ouvre une liste (role="combobox", aria-expanded…) ;
// - ↑ / ↓ parcourent les suggestions, Entrée choisit, Échap ferme ;
// - une zone aria-live annonce le nombre de suggestions aux lecteurs d'écran.
//
// Les suggestions sont demandées DIRECTEMENT par le navigateur à
// geo.api.gouv.fr (service public, sans clé). Elles ne servent qu'à aider la
// saisie : le serveur revérifie toujours la commune choisie (saveProfile).
//
// Sans JavaScript, il reste un simple champ texte : le serveur cherche alors
// la commune par son nom.

import { useId, useRef, useState } from "react";
import { GEO_API_URL } from "@/lib/communes";

const MIN_LETTERS = 2; // en dessous, trop de résultats pour être utiles
const DEBOUNCE_MS = 300; // attente après la dernière frappe avant d'interroger l'API
const MAX_SUGGESTIONS = 8;

interface Suggestion {
  code: string;
  name: string;
  department: string;
}

type Status = "idle" | "loading" | "done" | "error";

interface CommuneComboboxProps {
  id: string;
  label: string;
  /** name du champ texte (nom de la commune), envoyé avec le formulaire. */
  nameField: string;
  /** name du champ caché (code INSEE), rempli quand une suggestion est choisie. */
  codeField: string;
  defaultName?: string;
  defaultCode?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  placeholder?: string;
}

export default function CommuneCombobox({
  id,
  label,
  nameField,
  codeField,
  defaultName = "",
  defaultCode = "",
  hint,
  error,
  required = false,
  placeholder,
}: CommuneComboboxProps) {
  const [text, setText] = useState(defaultName);
  const [code, setCode] = useState(defaultCode);
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1); // suggestion surlignée (-1 = aucune)
  const [status, setStatus] = useState<Status>("idle");

  // useRef garde une valeur entre deux affichages sans en provoquer un nouveau.
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const request = useRef<AbortController>(undefined);

  const listId = `${useId()}-suggestions`;
  const optionId = (index: number) => `${listId}-${index}`;

  async function fetchSuggestions(query: string) {
    // Une nouvelle recherche annule la précédente : une réponse lente ne peut
    // pas arriver après une plus récente et afficher de vieilles suggestions.
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setStatus("loading");

    try {
      const params = new URLSearchParams({
        nom: query,
        fields: "nom,code,codeDepartement",
        boost: "population", // les grandes villes d'abord
        limit: String(MAX_SUGGESTIONS),
      });
      const response = await fetch(`${GEO_API_URL}/communes?${params}`, {
        signal: controller.signal,
      });
      if (!response.ok) throw new Error(`Erreur ${response.status}`);
      const data: { nom: string; code: string; codeDepartement: string }[] = await response.json();
      setSuggestions(data.map((c) => ({ code: c.code, name: c.nom, department: c.codeDepartement })));
      setActive(-1);
      setOpen(true);
      setStatus("done");
    } catch (err) {
      // Requête annulée par une frappe plus récente : ce n'est pas une erreur.
      if (err instanceof DOMException && err.name === "AbortError") return;
      setSuggestions([]);
      setOpen(false);
      setStatus("error");
    }
  }

  function handleChange(value: string) {
    setText(value);
    // Le texte a changé : l'ancien code ne correspond plus forcément au nom
    // affiché. On le vide ; il sera rempli de nouveau au choix d'une suggestion.
    setCode("");
    clearTimeout(timer.current);

    if (value.trim().length < MIN_LETTERS) {
      request.current?.abort();
      setSuggestions([]);
      setOpen(false);
      setStatus("idle");
      return;
    }
    // Debounce : on attend que la personne arrête de taper avant d'interroger
    // l'API, au lieu d'envoyer une requête à chaque lettre.
    timer.current = setTimeout(() => fetchSuggestions(value.trim()), DEBOUNCE_MS);
  }

  function choose(suggestion: Suggestion) {
    setText(suggestion.name);
    setCode(suggestion.code);
    setOpen(false);
    setActive(-1);
    setStatus("idle");
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault(); // sinon le curseur saute en fin de texte
      if (!open && suggestions.length > 0) setOpen(true);
      setActive((index) => Math.min(index + 1, suggestions.length - 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((index) => Math.max(index - 1, 0));
    } else if (event.key === "Enter" && open && active >= 0) {
      // Entrée choisit la suggestion au lieu d'envoyer le formulaire.
      event.preventDefault();
      choose(suggestions[active]);
    } else if (event.key === "Escape" && open) {
      event.preventDefault();
      setOpen(false);
      setActive(-1);
    }
  }

  // Texte annoncé par les lecteurs d'écran (zone aria-live).
  const announcement =
    status === "error"
      ? "Suggestions indisponibles pour le moment. Vous pouvez taper le nom complet de votre commune."
      : status === "done"
        ? suggestions.length === 0
          ? "Aucune commune trouvée."
          : `${suggestions.length} ${suggestions.length === 1 ? "commune proposée" : "communes proposées"}. Utilisez les flèches haut et bas pour choisir.`
        : "";

  const describedBy = [hint && `${id}-aide`, error && `${id}-erreur`].filter(Boolean).join(" ");
  const showList = open && suggestions.length > 0;

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm text-muted">
        {label}
      </label>

      {/* relative : la liste de suggestions se place juste sous le champ. */}
      <div className="relative">
        <input
          id={id}
          name={nameField}
          type="text"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={showList}
          aria-controls={listId}
          aria-activedescendant={showList && active >= 0 ? optionId(active) : undefined}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy || undefined}
          // "off" : sinon le navigateur afficherait ses propres suggestions
          // par-dessus les nôtres.
          autoComplete="off"
          required={required}
          placeholder={placeholder}
          value={text}
          onChange={(event) => handleChange(event.target.value)}
          onKeyDown={handleKeyDown}
          // En quittant le champ (Tab, clic ailleurs), la liste se ferme.
          onBlur={() => setOpen(false)}
          className={`min-h-11 w-full rounded-lg border bg-background px-3 text-foreground placeholder:text-muted ${error ? "border-red-400" : "border-field"}`}
        />

        {/* Code INSEE de la suggestion choisie (vide si aucune). Le serveur
            s'en sert pour redemander la commune à l'API. */}
        <input type="hidden" name={codeField} value={code} />

        <ul
          id={listId}
          role="listbox"
          aria-label="Communes proposées"
          hidden={!showList}
          className="absolute z-20 mt-1 max-h-72 w-full overflow-y-auto rounded-lg border border-field bg-surface py-1 shadow-lg"
        >
          {suggestions.map((suggestion, index) => (
            <li
              key={suggestion.code}
              id={optionId(index)}
              role="option"
              aria-selected={index === active}
              // mousedown + preventDefault : le champ ne perd pas le focus au
              // clic, donc la liste ne se ferme pas avant que le choix soit pris.
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => choose(suggestion)}
              onMouseEnter={() => setActive(index)}
              className={`flex min-h-11 cursor-pointer items-center px-3 ${index === active ? "bg-primary/25 text-foreground" : "text-muted"}`}
            >
              {suggestion.name}
              {/* Département : indispensable pour distinguer les homonymes (Saint-Denis…). */}
              <span className="ml-1">({suggestion.department})</span>
            </li>
          ))}
        </ul>
      </div>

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
      <p role="status" aria-live="polite" className="sr-only">
        {announcement}
      </p>
      {status === "error" && (
        <p className="text-sm text-muted">
          Suggestions indisponibles pour le moment : tapez le nom complet de votre commune.
        </p>
      )}
    </div>
  );
}
