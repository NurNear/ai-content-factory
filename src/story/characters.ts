import { z } from "zod";
import { fail } from "../errors.js";
import {
  nonEmptyText,
  safeRelativePathSchema,
  safeSlugSchema,
  sha256Schema,
} from "./schema.js";

export const characterReferenceImageSchema = z.strictObject({
  id: safeSlugSchema,
  relativePath: safeRelativePathSchema,
  sha256: sha256Schema,
  notes: nonEmptyText.optional(),
  humanApproved: z.boolean(),
});
export type CharacterReferenceImage = z.infer<
  typeof characterReferenceImageSchema
>;

export const characterProfileSchema = z.strictObject({
  id: safeSlugSchema,
  name: nonEmptyText,
  appearance: nonEmptyText,
  clothing: nonEmptyText,
  palette: z.array(nonEmptyText).min(1),
  personality: nonEmptyText,
  referenceImages: z.array(characterReferenceImageSchema).min(1),
  humanConsistencyReviewRequired: z.literal(true),
});
export type CharacterProfile = z.infer<typeof characterProfileSchema>;

// Separates invariant character design from per-scene staging.
export const sceneVisualDirectionSchema = z.strictObject({
  action: nonEmptyText,
  camera: nonEmptyText,
  location: nonEmptyText,
  lighting: nonEmptyText,
  mood: nonEmptyText,
});
export type SceneVisualDirection = z.infer<typeof sceneVisualDirectionSchema>;

export function validateCharacters(
  characters: readonly CharacterProfile[],
  sceneCharacterIds: readonly string[],
) {
  const known = new Set<string>();
  for (const character of characters) {
    if (known.has(character.id)) {
      fail("DUPLICATE_CHARACTER_ID " + character.id, 1);
    }
    known.add(character.id);
    const refIds = new Set<string>();
    for (const ref of character.referenceImages) {
      if (refIds.has(ref.id)) {
        fail("DUPLICATE_CHARACTER_REFERENCE " + ref.id, 1);
      }
      refIds.add(ref.id);
    }
  }
  for (const refId of sceneCharacterIds) {
    if (!known.has(refId)) {
      fail("UNKNOWN_CHARACTER_ID " + refId, 1);
    }
  }
}
