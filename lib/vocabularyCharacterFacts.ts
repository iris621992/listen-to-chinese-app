import { readCharacterOverview, type CharacterOverview } from "@/app/preview/character-detail-v1/characterOverview";
import type { VocabularyCharacterOccurrence } from "@/lib/vocabularyCharacterDelivery";

const LOOKUP_TIMEOUT_MS = 2500;

/** Published Character lessons that contain any of these glyphs. Extra facts only: any problem returns none. */
export async function loadPublishedCharacterOverviews(glyphs: string[]): Promise<CharacterOverview[]> {
  const wanted = [...new Set(glyphs)];
  if (wanted.length === 0) return [];
  try {
    const { createServerSupabaseClient } = await import("@/lib/supabase/server");
    const { data, error } = await createServerSupabaseClient({ shared: true })
      .from("hanzi_character_current_publications_v2")
      .select("character:lesson->character")
      .overlaps("glyphs", wanted)
      .abortSignal(AbortSignal.timeout(LOOKUP_TIMEOUT_MS));
    if (error) return [];
    return (data ?? []).flatMap(row => readCharacterOverview(row.character) ?? []);
  } catch {
    return [];
  }
}

// A character can have several Hán Việt readings (好: Hảo, Hiếu). The word's own Hán Việt decides which one
// applies here; without it, only a character with a single reading is certain.
function hanVietInWord(overview: CharacterOverview, occurrence: VocabularyCharacterOccurrence, wordHanViet: string | null) {
  const values = [...new Set(overview.readings.flatMap(reading => reading.hanViet))];
  const syllables = wordHanViet?.trim().split(/\s+/u) ?? [];
  if (syllables.length > 0 && syllables.length === Array.from(occurrence.writtenForm).length) {
    const syllable = syllables[occurrence.position - 1].normalize("NFC").toLowerCase();
    return values.some(value => value.normalize("NFC").toLowerCase() === syllable) ? syllable : null;
  }
  return values.length === 1 && overview.readings.length === 1 ? values[0] : null;
}

/** Fills only the facts a word does not carry itself, from the Character lesson of exactly the same glyph. */
export function withPublishedCharacterFacts(
  occurrences: VocabularyCharacterOccurrence[],
  overviews: CharacterOverview[],
  wordHanViet: string | null,
): VocabularyCharacterOccurrence[] {
  return occurrences.map(occurrence => {
    const { character } = occurrence;
    const overview = overviews.find(item => item.forms.some(form => form.glyph === character.glyph));
    const form = overview?.forms.find(item => item.glyph === character.glyph);
    if (!overview || !form) return occurrence;
    // Code and formula describe one analysis together, so they are never mixed from two sources.
    const ownStructure = character.structureCode || character.structureFormula;
    return {
      ...occurrence,
      character: {
        ...character,
        hanViet: character.hanViet ?? hanVietInWord(overview, occurrence, wordHanViet),
        radical: character.radical ?? form.radical,
        strokeCount: character.strokeCount ?? form.strokeCount,
        structureCode: ownStructure ? character.structureCode : form.structureCode,
        structureFormula: ownStructure ? character.structureFormula : form.components,
      },
    };
  });
}
