import { readCharacterOverview, type CharacterOverview } from "@/app/preview/character-detail-v1/characterOverview";
import { readPublishedCharacter } from "@/lib/publishedCharacters";
import { loadVocabularyDetail } from "@/lib/vocabularyDetail";
import { parseSearchItem, SEARCH_PROJECTION_CONTRACT, type VocabularySearchItem } from "@/lib/vocabularySearch";

export type LibraryLocale = "vi" | "en";

export type LibraryCharacter = {
  key: string;
  glyph: string;
  pinyin: string[];
  hanViet: string[];
  meanings: string[];
  radical: string | null;
  strokes: number | null;
};

/** One side of a "which one is it?" pair, in the words of the published lesson. */
export type ContrastSide = { form: string; reading: string; note: string; example: string; exampleMeaning?: string };
export type Contrast = { sides: [ContrastSide, ContrastSide] };

/** Null means that the published source could not be read, which is not the same as an empty library. */
type Listed<T> = Promise<T[] | null>;

type Row = Record<string, unknown>;
const object = (value: unknown): Row =>
  value && typeof value === "object" && !Array.isArray(value) ? value as Row : {};
const objects = (value: unknown): Row[] => Array.isArray(value) ? value.map(object) : [];
const text = (value: unknown) => typeof value === "string" ? value.trim() : "";
const localized = (value: unknown, locale: LibraryLocale) => text(object(object(value).localizations)[locale]);

// Only the short fields a list shows. Lessons also hold long articles and images,
// so the whole lesson is never requested here.
const MAX_READINGS = 4;
const CHARACTER_COLUMNS = [
  "character_key", "primary_glyph", "pinyin",
  "primary_form:lesson->character->identity->>primary_form_key",
  "form:lesson->character->form_profiles->0->>form_key",
  "radical:lesson->character->form_profiles->0->radical->data",
  "strokes:lesson->character->form_profiles->0->stroke_count->value",
  ...Array.from({ length: MAX_READINGS }, (_, index) => {
    const reading = `lesson->character->reading_contexts->${index}`;
    return [
      `pinyin_${index}:${reading}->>pinyin`,
      `status_${index}:${reading}->>reading_status`,
      `han_viet_${index}:${reading}->han_viet->items`,
      `meaning_${index}:${reading}->semantic_orientations->items->0->localizations`,
    ];
  }).flat(),
].join(",");

function parseCharacter(value: unknown, locale: LibraryLocale): LibraryCharacter | null {
  const row = object(value);
  const key = text(row.character_key);
  const glyph = text(row.primary_glyph);
  if (!key || !glyph) return null;
  const readings = Array.from({ length: MAX_READINGS }, (_, index) => ({
    pinyin: text(row[`pinyin_${index}`]),
    status: text(row[`status_${index}`]),
    hanViet: objects(row[`han_viet_${index}`]).map(item => text(item.value)).filter(Boolean),
    meaning: text(object(row[`meaning_${index}`])[locale]),
  })).filter(reading => reading.pinyin && (!reading.status || reading.status === "current"));
  const listed = Array.isArray(row.pinyin) ? row.pinyin.map(text).filter(Boolean) : [];
  const profiled = row.form === row.primary_form;
  return {
    key,
    glyph,
    pinyin: readings.length ? readings.map(reading => reading.pinyin) : listed,
    hanViet: [...new Set(readings.flatMap(reading => reading.hanViet).map(capitalized))],
    meanings: readings.map(reading => reading.meaning).filter(Boolean),
    radical: profiled ? text(object(row.radical).radical_character) || null : null,
    strokes: profiled && Number.isInteger(row.strokes) ? row.strokes as number : null,
  };
}

const capitalized = (value: string) => value.charAt(0).toLocaleUpperCase("vi") + value.slice(1);

const CHARACTER_BATCH = 1000;
const WORD_BATCH = 100;
const MAX_BATCHES = 100;

/** Every published character, newest first. */
export async function listCharacters(locale: LibraryLocale): Listed<LibraryCharacter> {
  try {
    const { createServerSupabaseClient } = await import("@/lib/supabase/server");
    const client = createServerSupabaseClient({ shared: true });
    const rows: unknown[] = [];
    for (let batch = 0; batch < MAX_BATCHES; batch += 1) {
      const start = batch * CHARACTER_BATCH;
      const { data, error } = await client.from("hanzi_character_current_publications_v2")
        .select(CHARACTER_COLUMNS)
        .order("published_at", { ascending: false }).order("character_key")
        .range(start, start + CHARACTER_BATCH - 1);
      if (error) return null;
      rows.push(...data);
      if (data.length < CHARACTER_BATCH) break;
    }
    return rows.flatMap(row => parseCharacter(row, locale) ?? []);
  } catch {
    return null;
  }
}

/** The published entries of the given characters, in the given order. Those without one are left out. */
export async function readCharacters(glyphs: readonly string[], locale: LibraryLocale): Promise<LibraryCharacter[]> {
  if (!glyphs.length) return [];
  try {
    const { createServerSupabaseClient } = await import("@/lib/supabase/server");
    const { data } = await createServerSupabaseClient({ shared: true }).from("hanzi_character_current_publications_v2")
      .select(CHARACTER_COLUMNS).in("primary_glyph", glyphs);
    const characters = (data ?? []).flatMap(row => parseCharacter(row, locale) ?? []);
    return glyphs.flatMap(glyph => characters.find(character => character.glyph === glyph) ?? []);
  } catch {
    return [];
  }
}

/** Every published word. The search function lists them all when it is given no query. */
export async function listWords(locale: LibraryLocale): Listed<VocabularySearchItem> {
  try {
    const { createServerSupabaseClient } = await import("@/lib/supabase/server");
    const client = createServerSupabaseClient({ shared: true });
    const words = new Map<string, VocabularySearchItem>();
    for (let batch = 0; batch < MAX_BATCHES; batch += 1) {
      const { data, error } = await client.rpc("get_public_vocabulary_entries", {
        p_query: null,
        p_locale_code: locale,
        p_fallback_locale_code: "en",
        p_limit: WORD_BATCH,
        p_offset: batch * WORD_BATCH,
      });
      const payload = object(data);
      if (error || payload.projection_contract !== SEARCH_PROJECTION_CONTRACT) return null;
      const items = Array.isArray(payload.items) ? payload.items : [];
      for (const item of items) {
        const word = parseSearchItem(item);
        if (word) words.set(word.publicId, word);
      }
      if (items.length < WORD_BATCH) break;
    }
    return [...words.values()];
  } catch {
    return null;
  }
}

// Pairs are extras drawn from one published lesson. When the lesson lacks a part, the pair is not shown.

const vocabularyIn = (relations: unknown) => objects(relations).flatMap(relation => {
  const target = object(object(relation.target_ref).target_descriptor);
  const form = text(target.lookup_text);
  return target.family === "vocabulary" && form ? [{ form, pinyin: text(target.pinyin) }] : [];
});

const joinedMeaning = (reading: CharacterOverview["readings"][number], locale: LibraryLocale) =>
  reading.explanations[0]?.[locale]?.trim() ?? "";

/** Two readings of one character that differ in meaning. */
export async function readReadingContrast(key: string, locale: LibraryLocale): Promise<Contrast | null> {
  try {
    const lesson = (await readPublishedCharacter(key))?.lesson;
    const overview = lesson && readCharacterOverview(lesson.character);
    if (!overview) return null;
    const glyph = overview.forms[0].glyph;
    const words = vocabularyIn(lesson.relations).filter(word => word.form.includes(glyph));
    const sides = overview.readings.slice(0, 2).map(reading => ({
      form: reading.pinyin,
      reading: locale === "vi" && reading.hanViet.length
        ? `Hán Việt: ${reading.hanViet.map(capitalized).join(", ")}` : "",
      note: joinedMeaning(reading, locale),
      example: [...new Set(words.filter(word => word.pinyin.toLowerCase().includes(reading.pinyin.toLowerCase()))
        .map(word => word.form))].slice(0, 3).join(" · "),
    }));
    return sides.length === 2 && sides.every(side => side.note && side.example)
      ? { sides: [sides[0], sides[1]] } : null;
  } catch {
    return null;
  }
}

/** A character beside the first one its lesson says it is mistaken for. */
export async function readLookalikeContrast(key: string, locale: LibraryLocale): Promise<Contrast | null> {
  try {
    const lesson = (await readPublishedCharacter(key))?.lesson;
    const overview = lesson && readCharacterOverview(lesson.character);
    if (!overview) return null;
    const own = objects(object(object(lesson.character).recognition_guidance).items)
      .find(item => item.guidance_type === "visual_distinction");
    const other = objects(lesson.relations).find(relation => relation.relation_type === "visual_confusable");
    const target = object(object(other?.target_ref).target_descriptor);
    const contrast = object(other?.contrast);
    const sides: [ContrastSide, ContrastSide] = [{
      form: overview.forms[0].glyph,
      reading: overview.readings[0]?.pinyin ?? "",
      note: localized(own, locale),
      example: vocabularyIn(lesson.relations)[0]?.form ?? "",
    }, {
      form: text(target.lookup_text),
      reading: text(target.pinyin),
      note: localized(contrast.distinguishing_feature, locale),
      example: text(objects(contrast.example_words)[0]?.text),
    }];
    return sides.every(side => side.form && side.note && side.example) ? { sides } : null;
  } catch {
    return null;
  }
}

/** A word beside the first one its lesson tells it apart from. */
export async function readWordContrast(word: VocabularySearchItem, locale: LibraryLocale): Promise<Contrast | null> {
  const result = await loadVocabularyDetail(word.publicId, locale);
  if (result.status !== "FOUND") return null;
  for (const item of result.detail.pronunciations.flatMap(pronunciation => pronunciation.readingItems)) {
    for (const distinction of item.quickDistinctions) {
      const row = distinction.comparisonRows[0];
      const example = distinction.contrastExamples[0];
      if (distinction.contentLocale !== locale || !row || !example) continue;
      return { sides: [{
        form: word.displayForm, reading: word.pronunciation, note: row.sourceText,
        example: example.sourceExpression, exampleMeaning: example.sourceTranslation ?? undefined,
      }, {
        form: distinction.targetExpression, reading: distinction.participant?.pronunciation ?? "", note: row.targetText,
        example: example.targetExpression, exampleMeaning: example.targetTranslation ?? undefined,
      }] };
    }
  }
  return null;
}
