import { wordPath } from "@/lib/lessonAddress";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const PUBLIC_ID = /^vocab_[a-f0-9]{64}$/u;
const PAGE_SIZE = 100;
const MAX_PAGES = 3;
const MAX_SINGLE_LOOKUPS = 20;
const LOOKUP_TIMEOUT_MS = 2500;

type Row = Record<string, unknown>;
type Entry = { publicId: string; form: string; pinyin: string };

const object = (value: unknown): Row =>
  value && typeof value === "object" && !Array.isArray(value) ? value as Row : {};
const string = (value: unknown) => typeof value === "string" ? value.normalize("NFC").trim() : "";
const pinyinKey = (value: string) => value.toLowerCase().replace(/[\s'’-]/gu, "");

// Every word on the lesson that could have a Vocabulary page, with each pinyin authored for it.
function lessonWords(relations: unknown) {
  const words = new Map<string, Set<string>>();
  for (const relation of Array.isArray(relations) ? relations.map(object) : []) {
    const target = object(object(relation.target_ref).target_descriptor);
    const word = string(target.lookup_text);
    if (target.family !== "vocabulary" || !word) continue;
    const pinyin = string(target.pinyin);
    words.set(word, new Set([...words.get(word) ?? [], ...pinyin ? [pinyin] : []]));
  }
  return words;
}

// A link is added only when exactly one published entry is that word. With several
// entries the authored pinyin must single one out; otherwise the word stays plain text.
function matchEntry(word: string, pinyin: string, entries: Map<string, Entry>) {
  const same = [...entries.values()].filter(entry => entry.form === word);
  if (same.length <= 1) return same[0];
  const exact = pinyin ? same.filter(entry => pinyinKey(entry.pinyin) === pinyinKey(pinyin)) : [];
  return exact.length === 1 ? exact[0] : undefined;
}

// Word → Vocabulary page. Links are an extra: any lookup problem leaves plain text.
export async function loadCharacterVocabularyLinks({ glyphs, relations, locale, query = {} }: {
  glyphs: string[]; relations: unknown; locale: string; query?: Record<string, string>;
}): Promise<Record<string, string>> {
  const words = lessonWords(relations);
  if (!words.size) return {};
  const entries = new Map<string, Entry>();
  const signal = AbortSignal.timeout(LOOKUP_TIMEOUT_MS);

  const readPage = async (text: string, offset: number) => {
    const { data, error } = await createServerSupabaseClient({ shared: true }).rpc("get_public_vocabulary_entries", {
      p_query: text,
      p_locale_code: locale === "en" ? "en" : "vi",
      p_fallback_locale_code: "en",
      p_limit: PAGE_SIZE,
      p_offset: offset,
      p_search_scope: "written",
      p_search_locale_codes: ["en", "vi"],
    }).abortSignal(signal);
    const items = object(data).items;
    if (error || !Array.isArray(items)) return 0;
    for (const item of items.map(object)) {
      const publicId = string(item.public_id);
      if (PUBLIC_ID.test(publicId)) {
        entries.set(publicId, { publicId, form: string(item.display_form), pinyin: string(item.pronunciation) });
      }
    }
    return items.length;
  };
  // The written search also returns longer words that contain the text, so one
  // search for the character covers all words built with it.
  const readAll = async (text: string) => {
    for (let page = 0; page < MAX_PAGES; page += 1) {
      if (await readPage(text, page * PAGE_SIZE) < PAGE_SIZE) return;
    }
  };

  const shared = [...new Set(glyphs.map(string))].filter(glyph => glyph && [...words.keys()].some(word => word.includes(glyph)));
  const others = [...words.keys()].filter(word => !shared.some(glyph => word.includes(glyph))).slice(0, MAX_SINGLE_LOOKUPS);
  await Promise.allSettled([...shared.map(readAll), ...others.map(word => readPage(word, 0))]);

  const listed = [...entries.values()].map(({ form }) => ({ displayForm: form }));
  const suffix = new URLSearchParams(query).toString();
  return Object.fromEntries([...words].flatMap(([word, readings]) => {
    const link = (key: string, entry?: Entry) =>
      entry ? [[key, `${wordPath({ publicId: entry.publicId, displayForm: entry.form }, listed)}${suffix ? `?${suffix}` : ""}`]] : [];
    if (readings.size < 2) return link(word, matchEntry(word, [...readings][0] ?? "", entries));
    // Written alike, read differently: each reading links only to the entry with that same pinyin.
    return [...readings].flatMap(pinyin => link(`${word} ${pinyin}`, [...entries.values()].find(entry =>
      entry.form === word && pinyinKey(entry.pinyin) === pinyinKey(pinyin))));
  }));
}
