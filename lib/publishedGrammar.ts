import { GRAMMAR_GROUPS, GRAMMAR_KEY, readGrammarPage, type GrammarPage, type Localized } from "@/lib/grammarPage";
import { inLanguage } from "@/lib/grammarText";
import type { Contrast, LibraryLocale } from "@/lib/knowledgeLibrary";

/** What lists and search results show of a page. */
export type GrammarEntry = Pick<GrammarPage, "group" | "topic" | "glyph" | "formula" | "title" | "pinyin" | "use" | "search" | "sentence"> & {
  key: string;
  foundation: boolean;
  position: number;
  publishedAt: string;
  compared: boolean;
};

const TABLE = "grammar_current_publications_v1";
// Only the short fields a list shows, never the whole lesson.
const TEXT_FIELDS = ["schema_version", "kind", "group", "glyph", "formula", "pinyin", "search"];
const DATA_FIELDS = ["topic", "title", "use", "sentence", "position"];
const COLUMNS = [
  "key:grammar_key", "published_at",
  ...TEXT_FIELDS.map(name => `${name}:lesson->>${name}`),
  ...DATA_FIELDS.map(name => `${name}:lesson->${name}`),
  "compared:lesson->comparison->shown",
].join(",");

const client = async () => (await import("@/lib/supabase/server")).createServerSupabaseClient({ shared: true });

function parseEntry(value: unknown): GrammarEntry | null {
  const row = value as Record<string, unknown>;
  const page = readGrammarPage({ ...row, grammar_key: row.key });
  if (!page) return null;
  const { group, topic, glyph, formula, title, pinyin, use, search, sentence, position } = page;
  return {
    key: page.grammar_key, foundation: page.kind === "foundation", publishedAt: String(row.published_at), compared: row.compared === true,
    group, topic, glyph, formula, title, pinyin, use, search, sentence, position,
  };
}

// A database that has not received Grammar yet has nothing published.
const isMissingTable = (code: string) => code === "PGRST205" || code === "42P01";

const BATCH = 1000;

/** Every published page in the order of the whole list, or null when it could not be read. */
export async function listGrammar(): Promise<GrammarEntry[] | null> {
  try {
    const supabase = await client();
    const rows: unknown[] = [];
    for (;;) {
      const { data, error } = await supabase.from(TABLE).select(COLUMNS).order("grammar_key")
        .range(rows.length, rows.length + BATCH - 1);
      if (error) return isMissingTable(error.code) ? [] : null;
      rows.push(...data);
      if (data.length < BATCH) break;
    }
    return rows.flatMap(row => parseEntry(row) ?? []).sort((left, right) => left.position - right.position);
  } catch {
    return null;
  }
}

export async function readPublishedGrammar(key: string): Promise<GrammarPage | null> {
  if (!GRAMMAR_KEY.test(key)) return null;
  const { data, error } = await (await client()).from(TABLE).select("lesson").eq("grammar_key", key).maybeSingle();
  if (error && !isMissingTable(error.code)) throw new Error("Could not load the published grammar page.");
  return readGrammarPage(data?.lesson);
}

/** The published ones among the given pages, in the given order. */
export async function readRelatedGrammar(keys: readonly string[]): Promise<GrammarEntry[]> {
  const wanted = keys.filter(key => GRAMMAR_KEY.test(key));
  if (!wanted.length) return [];
  try {
    const { data } = await (await client()).from(TABLE).select(COLUMNS).in("grammar_key", wanted);
    const entries = (data ?? []).flatMap(row => parseEntry(row) ?? []);
    return wanted.flatMap(key => entries.find(entry => entry.key === key) ?? []);
  } catch {
    return [];
  }
}

const OPEN_CHECK_MS = 60_000;
let lastCheck: { open: boolean; at: number } | null = null;

/**
 * Whether learners can enter Grammar, which is once a page is published.
 * Every Knowledge page asks this for its menu, so the answer is kept for a minute.
 */
export async function isGrammarOpen(now = Date.now()): Promise<boolean> {
  if (lastCheck && now - lastCheck.at < OPEN_CHECK_MS) return lastCheck.open;
  try {
    const { data, error } = await (await client()).from(TABLE).select("grammar_key").limit(1);
    // After a failed read the last known answer stands and the next page asks again.
    if (error && !isMissingTable(error.code)) return lastCheck?.open ?? false;
    lastCheck = { open: Boolean(data?.length), at: now };
    return lastCheck.open;
  } catch {
    return lastCheck?.open ?? false;
  }
}

const HAN = /\p{Script=Han}/u;
const plain = (value: string) => value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replaceAll("đ", "d");
const letters = (value: string) => value.replace(/[^\p{L}\p{N}]/gu, "");
const words = (value: string) => value.split(/[^\p{L}\p{N}]+/u);

/** Pages that match, best first. `scope` is the search page's "search in" choice. */
export function searchGrammar(entries: readonly GrammarEntry[], query: string, scope = "all"): GrammarEntry[] {
  const wanted = query.trim().normalize("NFC");
  if (!wanted) return [...entries];
  const allows = (...scopes: string[]) => scope === "all" || scopes.includes(scope);
  // Accents only count when they were typed.
  const accented = plain(wanted) !== wanted.toLowerCase();
  const form = (value: string) => accented ? value.normalize("NFC").toLowerCase() : plain(value);
  const wantedWords = words(form(wanted)).filter(Boolean);
  const wantedLetters = letters(form(wanted));
  const has = (value: string) => {
    const found = words(form(value));
    return wantedWords.length > 0 && wantedWords.every(word => found.includes(word));
  };
  const text = (value: Localized) => scope === "vi" || scope === "en" ? value[scope] : `${value.vi} ${value.en}`;

  const rank = (entry: GrammarEntry) => {
    if (HAN.test(wanted)) {
      if (!allows("written")) return null;
      if (entry.glyph === wanted) return 0;
      if (entry.formula.includes(wanted)) return 1;
      return [entry.title.vi, entry.search].some(value => value.includes(wanted)) ? 2 : null;
    }
    const pinyin = letters(form(entry.pinyin));
    if (allows("pinyin") && wantedLetters && pinyin.startsWith(wantedLetters)) return 0;
    if (allows("vi", "en")) {
      if (has(text(entry.title))) return 1;
      if (has(`${text(entry.use)} ${entry.search}`)) return 2;
      const group = GRAMMAR_GROUPS.find(({ key }) => key === entry.group);
      if (has(`${text(entry.topic)} ${group ? text(group) : ""}`)) return 3;
    }
    return allows("pinyin") && wantedLetters.length > 2 && pinyin.includes(wantedLetters) ? 4 : null;
  };
  return entries.flatMap(entry => {
    const place = rank(entry);
    return place === null ? [] : [{ entry, place }];
  }).sort((left, right) => left.place - right.place).map(({ entry }) => entry);
}

/** The two sides of a page's comparison, when it has both a difference and an example to show. */
export function grammarContrast(page: GrammarPage, locale: LibraryLocale): Contrast | null {
  const { shown, left, right, rows } = page.comparison;
  const read = (row: typeof rows[number], side: "left" | "right") => inLanguage(row[side], locale).split("\n");
  const example = rows.find(row => HAN.test(read(row, "left")[0]) && HAN.test(read(row, "right")[0]));
  const difference = rows.find(row => row !== example);
  if (!shown || !left || !right || !example || !difference) return null;
  const side = (form: string, name: "left" | "right") => ({
    form, reading: "", note: `${inLanguage(difference.aspect, locale)}: ${read(difference, name).join(" ")}`,
    example: read(example, name)[0], exampleMeaning: read(example, name).slice(1).join(" ") || undefined,
  });
  return { sides: [side(left, "left"), side(right, "right")] };
}
