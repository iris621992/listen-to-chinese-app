"use server";

import { loadPublishedCharacterOverviews } from "@/lib/vocabularyCharacterFacts";

const MAX_GLYPHS = 40;

/** Published Character lessons for the characters of the word being previewed. The browser cannot read them itself. */
export async function readCharacterOverviews(glyphs: string[]) {
  if (!Array.isArray(glyphs)) return [];
  return loadPublishedCharacterOverviews(glyphs.slice(0, MAX_GLYPHS));
}
