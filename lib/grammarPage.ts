// The content of one published Grammar page. The admin web owns the format and keeps its own copy of this file
// (lib/owner/grammarPage.ts); change both together.

export type Localized = { vi: string; en: string };
export type GrammarTile = { text: string; pinyin: string; role: Localized; note: Localized; tone: string };
export type GrammarSentence = { text: string; pinyin: string; translation: Localized };
export type GrammarChoice = { title: Localized; when: Localized; example: string };
export type GrammarPattern = {
  name: Localized; formula: Localized; note: Localized; common: boolean; examples: GrammarSentence[];
};
export type GrammarMistake = { rule: Localized; wrong: string; right: string };
export type GrammarComparisonRow = { aspect: Localized; left: Localized; right: Localized };

export type GrammarPage = {
  schema_version: string;
  grammar_key: string;
  kind: string;
  group: string;
  topic: Localized;
  /** The large character at the top. Without one the page shows its formula instead. */
  glyph: string;
  formula: string;
  title: Localized;
  pinyin: string;
  use: Localized;
  search: string;
  meaning: Localized;
  tiles: GrammarTile[];
  sentence: GrammarSentence;
  choices: GrammarChoice[];
  tip: Localized;
  patterns: GrammarPattern[];
  mistakes: GrammarMistake[];
  mistake_note: Localized;
  comparison: { shown: boolean; left: string; right: string; intro: Localized; rows: GrammarComparisonRow[] };
  characters: string;
  related: string[];
  /** Where the page stands in the whole list. */
  position: number;
};

export const GRAMMAR_SCHEMA = "yunchinese.grammar.page.v1";
export const GRAMMAR_KEY = /^grammar_[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

/** The groups learners browse by, in their order. */
export const GRAMMAR_GROUPS = [
  { key: "sentence_parts", vi: "Cấu tạo câu", en: "Building a sentence" },
  { key: "sentence_types", vi: "Các kiểu câu thường gặp", en: "Common sentence types" },
  { key: "asking_negating", vi: "Hỏi, phủ định, yêu cầu, cảm thán", en: "Asking, negating, requesting, exclaiming" },
  { key: "time", vi: "Thời gian và diễn biến", en: "Time and progress" },
  { key: "place_result", vi: "Nơi chốn, hướng và kết quả", en: "Place, direction, and result" },
  { key: "quantity", vi: "Số lượng và lượng từ", en: "Quantity and measure words" },
  { key: "degree", vi: "Mức độ và so sánh", en: "Degree and comparison" },
  { key: "possibility", vi: "Khả năng, ý muốn, cần thiết, suy đoán", en: "Ability, wish, need, and guesses" },
  { key: "people_basis", vi: "Người, đối tượng và căn cứ", en: "People, targets, and sources" },
  { key: "linking", vi: "Nối ý", en: "Linking ideas" },
  { key: "opinion", vi: "Nêu ý kiến và thái độ", en: "Opinions and attitude" },
  { key: "fixed", vi: "Mẫu nói cố định", en: "Set patterns" },
  { key: "paragraph", vi: "Viết đoạn văn", en: "Writing a paragraph" },
] as const;

const localized = (): Localized => ({ vi: "", en: "" });
const sentence = (): GrammarSentence => ({ text: "", pinyin: "", translation: localized() });

// One example item for each list, so the reader below knows what a list may hold.
const SHAPE: GrammarPage = {
  schema_version: "", grammar_key: "", kind: "", group: "", topic: localized(), glyph: "", formula: "", title: localized(),
  pinyin: "", use: localized(), search: "", meaning: localized(),
  tiles: [{ text: "", pinyin: "", role: localized(), note: localized(), tone: "" }],
  sentence: sentence(),
  choices: [{ title: localized(), when: localized(), example: "" }],
  tip: localized(),
  patterns: [{ name: localized(), formula: localized(), note: localized(), common: true, examples: [sentence()] }],
  mistakes: [{ rule: localized(), wrong: "", right: "" }],
  mistake_note: localized(),
  comparison: {
    shown: false, left: "", right: "", intro: localized(),
    rows: [{ aspect: localized(), left: localized(), right: localized() }],
  },
  characters: "", related: [""], position: 0,
};

/** Copies the known fields. A missing or mistyped one becomes empty, so a page never breaks on it. */
function read(shape: unknown, value: unknown): unknown {
  if (Array.isArray(shape)) return Array.isArray(value) ? value.map(item => read(shape[0], item)) : [];
  if (shape && typeof shape === "object") {
    const source = value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
    return Object.fromEntries(Object.entries(shape).map(([name, part]) => [name, read(part, source[name])]));
  }
  if (typeof value !== typeof shape) return shape;
  return typeof value === "string" ? value.trim() : value;
}

/** Null when the value is not a Grammar page this version of the site can show. */
export function readGrammarPage(value: unknown): GrammarPage | null {
  const page = read(SHAPE, value) as GrammarPage;
  return page.schema_version === GRAMMAR_SCHEMA && GRAMMAR_KEY.test(page.grammar_key) && page.title.vi ? page : null;
}
