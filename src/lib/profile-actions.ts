"use server";
// Server Action partagée par /onboarding (création) et /profil (modification).

import { redirect } from "next/navigation";
import type { Level } from "@/generated/prisma/enums";
import {
  CommuneServiceError,
  findCommuneByName,
  getCommuneByCode,
  type Commune,
} from "@/lib/communes";
import { prisma } from "@/lib/db";
import { getReferenceLists } from "@/lib/musicians";
import { requireUserId } from "@/lib/session";
import { validateProfile, type ProfileErrors, type ProfileValues } from "@/lib/validation";

/** Ce que l'action renvoie au formulaire en cas d'erreur. */
export interface ProfileFormState {
  errors: ProfileErrors;
  /** Erreur générale (ex. : base injoignable). */
  message?: string;
  /** Toutes les valeurs saisies, cases cochées comprises : React vide le
   *  formulaire après chaque envoi, on les renvoie pour le remplir à nouveau. */
  values: ProfileValues;
}

// Champ texte : toujours une chaîne, sans espaces autour.
function readText(formData: FormData, name: string): string {
  return String(formData.get(name) ?? "").trim();
}

// Cases à cocher : le navigateur envoie un champ par case cochée, sous le même
// nom (instruments=Guitare&instruments=Chant). getAll les récupère toutes ;
// new Set retire les doublons qu'un formulaire trafiqué pourrait envoyer.
function readList(formData: FormData, name: string): string[] {
  return [...new Set(formData.getAll(name).map(String))];
}

// ["Rock", "Jazz"] devient [{ name: "Rock" }, { name: "Jazz" }] : le format
// attendu par Prisma pour relier des lignes par leur nom unique.
const byName = (names: string[]) => names.map((name) => ({ name }));

export async function saveProfile(
  _previous: ProfileFormState,
  formData: FormData,
): Promise<ProfileFormState> {
  // 1. Qui envoie le formulaire ? L'identifiant vient de la session (cookie
  //    chiffré), JAMAIS d'un champ du formulaire : sinon n'importe qui pourrait
  //    modifier le profil d'un autre en changeant ce champ.
  const userId = await requireUserId();

  const values: ProfileValues = {
    name: readText(formData, "name"),
    city: readText(formData, "city"),
    cityCode: readText(formData, "cityCode"),
    level: readText(formData, "level"),
    bio: readText(formData, "bio"),
    youtubeUrl: readText(formData, "youtubeUrl"),
    instruments: readList(formData, "instruments"),
    genres: readList(formData, "genres"),
    goals: readList(formData, "goals"),
  };

  // 2. Validation, avec les listes de la base pour refuser un choix inventé.
  const errors = validateProfile(values, await getReferenceLists());
  if (Object.keys(errors).length > 0) {
    return { errors, values };
  }

  // 3. La commune, VÉRIFIÉE auprès de l'API. Le formulaire n'envoie que le
  //    texte tapé et, si une suggestion a été choisie, son code INSEE. Nom
  //    officiel, département et coordonnées viennent toujours de l'API : une
  //    valeur trafiquée dans le navigateur n'entre jamais en base.
  let commune: Commune | null;
  try {
    commune = await resolveCommune(userId, values);
  } catch (error) {
    if (!(error instanceof CommuneServiceError)) throw error;
    // L'API ne répond pas : on n'enregistre pas une commune non vérifiée.
    // Le formulaire garde toutes les saisies, il suffit de renvoyer plus tard.
    console.error("API des communes indisponible :", error);
    return {
      errors: {},
      message:
        "Le service des communes est momentanément indisponible. Réessayez dans un instant : vos informations sont conservées.",
      values,
    };
  }
  if (!commune) {
    return {
      errors: { city: "Commune introuvable. Choisissez votre commune dans la liste des suggestions." },
      values,
    };
  }

  const fields = {
    name: values.name,
    city: commune.name,
    cityCode: commune.code,
    department: commune.department,
    latitude: commune.latitude,
    longitude: commune.longitude,
    // validateProfile a vérifié que le niveau fait partie de l'enum : on peut
    // l'annoncer à TypeScript (as Level).
    level: values.level as Level,
    bio: values.bio,
    // Champ facultatif : vide en base = null, pas une chaîne vide.
    youtubeUrl: values.youtubeUrl || null,
  };

  // 4. Enregistrement. upsert = « crée le profil de ce compte s'il n'existe
  //    pas, sinon mets-le à jour ». Une seule action sert donc aux deux pages.
  //    userId est @unique dans le schéma : un compte ne peut avoir qu'un profil.
  let profileId: string;
  try {
    const profile = await prisma.profile.upsert({
      where: { userId },
      create: {
        ...fields,
        // Couleur de l'avatar tirée au hasard (0 à 359 sur la roue des
        // couleurs). Seulement à la création : elle ne change plus ensuite.
        hue: Math.floor(Math.random() * 360),
        user: { connect: { id: userId } },
        // connect : relie le nouveau profil aux lignes existantes.
        instruments: { connect: byName(values.instruments) },
        genres: { connect: byName(values.genres) },
        goals: { connect: byName(values.goals) },
      },
      update: {
        ...fields,
        // set : REMPLACE les anciens liens par les nouveaux. Une case décochée
        // disparaît bien du profil (connect ne ferait qu'en ajouter).
        instruments: { set: byName(values.instruments) },
        genres: { set: byName(values.genres) },
        goals: { set: byName(values.goals) },
      },
      select: { id: true },
    });
    profileId = profile.id;
  } catch (error) {
    console.error("Erreur pendant l'enregistrement du profil :", error);
    return {
      errors: {},
      message: "Un problème technique empêche l'enregistrement. Réessayez dans un instant.",
      values,
    };
  }

  // 5. On montre le résultat : la page publique du profil. Le redirect est hors
  //    du try, car il fonctionne en lançant une erreur que le catch avalerait.
  redirect(`/musiciens/${profileId}`);
}

/**
 * Commune à enregistrer pour ce profil, ou null si elle est introuvable.
 * Lève CommuneServiceError si l'API ne répond pas.
 */
async function resolveCommune(userId: string, values: ProfileValues): Promise<Commune | null> {
  if (values.cityCode) {
    // Même code qu'à l'enregistrement précédent : la commune a déjà été
    // vérifiée, on reprend ce qui est en base sans interroger l'API.
    const saved = await prisma.profile.findUnique({
      where: { userId },
      select: { city: true, cityCode: true, department: true, latitude: true, longitude: true },
    });
    if (
      saved?.cityCode === values.cityCode &&
      saved.department !== null &&
      saved.latitude !== null &&
      saved.longitude !== null
    ) {
      return {
        code: saved.cityCode,
        name: saved.city,
        department: saved.department,
        latitude: saved.latitude,
        longitude: saved.longitude,
      };
    }
    // Nouveau code : l'API dit s'il existe et renvoie ses vraies données.
    return getCommuneByCode(values.cityCode);
  }

  // Aucune suggestion choisie (navigateur sans JavaScript, ou nom tapé sans
  // cliquer) : on cherche le nom, et la commune la plus peuplée de ce nom
  // est retenue. Le profil public affiche ensuite « Saint-Denis (974) » :
  // le choix fait est visible.
  return findCommuneByName(values.city);
}
