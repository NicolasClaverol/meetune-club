import Link from "next/link";
import CommuneCombobox from "@/components/ui/CommuneCombobox";
import { parseRadius, RADII_KM } from "@/lib/geo";
import { GOAL_LABELS, LEVEL_LABELS } from "@/lib/labels";
import { getReferenceLists } from "@/lib/musicians";
import { first, type SearchParams } from "@/lib/search-params";

interface FilterPanelProps {
  searchParams: Promise<SearchParams>;
}

interface Option {
  value: string; // ce qui part dans l'URL
  label: string; // ce qui s'affiche à l'écran
}

// Instruments et genres : la valeur et le libellé sont identiques.
const toOptions = (names: string[]) => names.map((name) => ({ value: name, label: name }));
// Objectifs : le nom en base (ex. "jam") va dans l'URL, le libellé (« Jam sessions »)
// à l'écran. Sans libellé dans labels.ts, on affiche le nom brut.
const toGoalOptions = (names: string[]) =>
  names.map((name) => ({ value: name, label: GOAL_LABELS[name] ?? name }));
// Niveaux : la clé va dans l'URL, le libellé (« Confirmé ») à l'écran.
// Le niveau passe en minuscules (CONFIRME devient "confirme") pour une URL plus lisible ;
// MusicianResults fait la conversion inverse.
// Rayons de la recherche par proximité (10, 30, 50, 100 km).
const radiusOptions = RADII_KM.map((km) => ({ value: String(km), label: `${km} km` }));
const levelOptions = Object.entries(LEVEL_LABELS).map(([value, label]) => ({
  value: value.toLowerCase(),
  label,
}));

const fieldClasses =
  "min-h-11 w-full rounded-lg border border-field bg-background px-3 text-foreground";

interface SelectFieldProps {
  name: string;
  label: string;
  /** Texte de la première option, vide = pas de filtre (ex. « Tous les genres »).
   *  null : pas de première option (le rayon a toujours une valeur). */
  allLabel: string | null;
  options: Option[];
  defaultValue: string;
}

function SelectField({ name, label, allLabel, options, defaultValue }: SelectFieldProps) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={`filtre-${name}`} className="text-sm text-muted">
        {label}
      </label>
      <select
        id={`filtre-${name}`}
        name={name}
        defaultValue={defaultValue}
        className={fieldClasses}
      >
        {allLabel !== null && <option value="">{allLabel}</option>}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}

export default async function FilterPanel({ searchParams }: FilterPanelProps) {
  // Les listes d'instruments, de genres et d'objectifs viennent de la base : un instrument
  // ajouté dans la table Instrument apparaît ici sans toucher au code.
  // Les deux attentes sont lancées ensemble pour ne pas les faire l'une après l'autre.
  const [params, { instruments, genres, goals }] = await Promise.all([
    searchParams,
    getReferenceLists(),
  ]);
  // Valeurs actuelles de l'URL, pour pré-remplir le formulaire ("" = aucun filtre).
  const instrument = first(params.instrument) ?? "";
  const genre = first(params.genre) ?? "";
  const ville = first(params.ville) ?? "";
  const commune = first(params.commune) ?? "";
  const rayon = parseRadius(first(params.rayon));
  // En minuscules, comme les valeurs des options (?niveau=CONFIRME est aussi accepté).
  const niveau = first(params.niveau)?.toLowerCase() ?? "";
  const objectif = first(params.objectif) ?? "";

  return (
    // <details> est un bloc repliable natif : le navigateur l'ouvre et le ferme
    // quand on touche <summary>, sans JavaScript. Sur ordinateur (lg), le titre est
    // masqué et le contenu forcé visible, même si le bloc est « fermé ».
    <details className="rounded-2xl border border-white/10 bg-surface lg:details-content:[content-visibility:visible]">
      <summary className="flex min-h-11 cursor-pointer items-center px-4 font-semibold lg:hidden">
        Filtres
      </summary>

      {/*
        Formulaire GET : au clic sur « Filtrer », le navigateur construit lui-même
        l'URL à partir du name de chaque champ (/musiciens?genre=Rock&ville=Lyon…).
        Le filtrage est ensuite fait par MusicianResults.
        La key change avec l'URL : React recrée alors le formulaire, sinon il
        garderait les anciennes valeurs après un clic sur « Réinitialiser ».
      */}
      <form
        key={[instrument, genre, ville, commune, rayon, niveau, objectif].join("|")}
        method="get"
        action="/musiciens"
        className="flex flex-col gap-4 px-4 pb-4 lg:pt-4"
      >
        <SelectField
          name="instrument"
          label="Instrument"
          allLabel="Tous les instruments"
          options={toOptions(instruments)}
          defaultValue={instrument}
        />
        <SelectField
          name="genre"
          label="Genre"
          allLabel="Tous les genres"
          options={toOptions(genres)}
          defaultValue={genre}
        />

        {/* Commune avec suggestions : le nom part dans ?ville=, le code de la
            suggestion choisie dans ?commune= (recherche par distance). Sans
            suggestion choisie, ?ville= filtre les noms de ville comme avant. */}
        <CommuneCombobox
          id="filtre-ville"
          label="Ville"
          nameField="ville"
          codeField="commune"
          defaultName={ville}
          defaultCode={commune}
          placeholder="Ex. : Lyon"
        />
        <SelectField
          name="rayon"
          label="Rayon autour de la ville"
          allLabel={null}
          options={radiusOptions}
          defaultValue={String(rayon)}
        />

        <SelectField
          name="niveau"
          label="Niveau"
          allLabel="Tous les niveaux"
          options={levelOptions}
          defaultValue={niveau}
        />
        <SelectField
          name="objectif"
          label="Objectif"
          allLabel="Tous les objectifs"
          options={toGoalOptions(goals)}
          defaultValue={objectif}
        />

        <button
          type="submit"
          className="min-h-11 rounded-lg bg-accent font-semibold text-background transition-colors hover:bg-amber-400"
        >
          Filtrer
        </button>
        <Link
          href="/musiciens"
          className="flex min-h-11 items-center justify-center rounded-lg text-muted transition-colors hover:text-foreground"
        >
          Réinitialiser
        </Link>
      </form>
    </details>
  );
}
