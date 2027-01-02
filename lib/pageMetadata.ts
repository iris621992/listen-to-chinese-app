import type { Metadata } from "next";
import type { CharacterOverview } from "@/app/preview/character-detail-v1/characterOverview";
import type { GrammarPage } from "@/lib/grammarPage";
import type { VocabularyDetail } from "@/lib/vocabularyDetail";

/**
 * The browser tab, and what a search engine may show of a page. Everything is made from the published lesson,
 * so a new lesson has its own title as soon as it is published.
 */
export const SITE = "https://yunchinese.com";
/** The languages whose pages search engines are told about. English is what the site shows when none is chosen. */
export const LISTED_LOCALES = ["en", "vi"] as const;
const DEFAULT_LOCALE = "en";

type Words = { title: string; description: string };

/** The one address of a page in a language, without the settings that only carry a learner's choices along. */
export const publicAddress = (path: string, locale: string) =>
  `${SITE}${path === "/" ? "/" : path}${locale === DEFAULT_LOCALE ? "" : `?uiLang=${locale}`}`;

export const otherLanguages = (path: string) => ({
  ...Object.fromEntries(LISTED_LOCALES.map((locale) => [locale, publicAddress(path, locale)])),
  "x-default": publicAddress(path, DEFAULT_LOCALE),
});

/** `path` is left out for pages search engines need not list, such as search results and filtered lists. */
export function pageMetadata({ title, description }: Words, locale: string, path?: string): Metadata {
  return {
    title: title.startsWith("YunChinese") ? title : `${title} | YunChinese`,
    description,
    ...(path ? { alternates: { canonical: publicAddress(path, locale), languages: otherLanguages(path) } } : {}),
  };
}

const LONGEST = 160;
/** Plain text of the given parts, as sentences, cut between words. */
export function summary(parts: readonly (string | null | undefined)[]): string {
  const text = parts.flatMap((part) => {
    const plain = part?.replace(/\*\*|__|`/gu, "").replace(/\s+/gu, " ").trim();
    return plain ? [/[.!?。！？…]["”’)]?$/u.test(plain) ? plain : `${plain}.`] : [];
  }).join(" ");
  if (text.length <= LONGEST) return text;
  const cut = text.slice(0, LONGEST);
  const space = cut.lastIndexOf(" ");
  return `${(space > LONGEST / 2 ? cut.slice(0, space) : cut).replace(/[\s,;:.]+$/u, "")}…`;
}

const unique = (values: readonly string[]) => [...new Set(values.map((value) => value.trim()).filter(Boolean))];

export function wordWords(detail: VocabularyDetail, locale: string, posLabel: (code: string | null, locale: string) => string | null): Words {
  const reading = unique(detail.pronunciations.map(({ pronunciation }) => pronunciation)).join(", ");
  const name = reading ? `${detail.displayForm} (${reading})` : detail.displayForm;
  const senses = detail.pronunciations.flatMap(({ readingItems }) => readingItems);
  // The note on old codes, such as "(mã cũ)", is for the lesson page only. Three kinds leave room for the meaning.
  const kinds = unique(senses.map(({ partOfSpeechCode }) => (posLabel(partOfSpeechCode, locale) ?? "").replace(/\s*[（(].*$/u, ""))).slice(0, 3);
  const hanViet = locale === "vi" && detail.hanViet ? `Hán Việt: ${detail.hanViet.text}` : "";
  const first = senses.find(({ shortLabel }) => shortLabel?.trim());
  return {
    title: locale === "vi" ? `${name} nghĩa là gì?` : locale === "ar" ? `ما معنى ${name}؟` : `What does ${name} mean?`,
    description: summary([[...kinds, hanViet].filter(Boolean).join(", "), first?.shortLabel, first?.fullExplanation]),
  };
}

/** The lesson's own general explanation of a character, which opens its page. */
function generalMeaning(character: unknown, locale: "vi" | "en"): string | null {
  const field = (character as { semantic_orientations?: { state?: unknown; items?: unknown } } | null)?.semantic_orientations;
  if (field?.state !== "present" || !Array.isArray(field.items)) return null;
  const text: unknown = field.items[0]?.localizations?.[locale];
  return typeof text === "string" && text.trim() ? text : null;
}

export function characterWords(overview: CharacterOverview, locale: "vi" | "en", character?: unknown): Words {
  const [form] = overview.forms;
  const reading = unique(overview.readings.map(({ pinyin }) => pinyin)).join(", ");
  const name = reading ? `${form.glyph} (${reading})` : form.glyph;
  const hanViet = unique(overview.readings.flatMap((item) => item.hanViet))
    .map((value) => value.charAt(0).toLocaleUpperCase("vi") + value.slice(1)).join(", ");
  const strokes = form.strokeCount;
  const meaning = generalMeaning(character, locale)
    ?? overview.readings.map((item) => item.explanations[0]?.[locale]?.trim()).filter(Boolean).join("; ");
  return locale === "vi" ? {
    title: `Chữ ${name}: nghĩa, cách viết, từ liên quan`,
    description: summary([hanViet && `Hán Việt: ${hanViet}`, strokes ? `${strokes} nét` : null, meaning]),
  } : {
    title: `${name}: meaning, writing, related words`,
    description: summary([strokes ? `${strokes} ${strokes === 1 ? "stroke" : "strokes"}` : null, meaning]),
  };
}

export function grammarWords(page: GrammarPage, locale: "vi" | "en"): Words {
  const say = (value: { vi: string; en: string }) => value[locale] || value.vi;
  const named = Boolean(page.glyph) || page.kind === "foundation";
  const extra = locale === "vi" ? "cách dùng và ví dụ" : "usage and examples";
  return {
    title: named || !page.formula ? `${say(page.title)}: ${extra}` : `${page.formula}: ${say(page.title)}`,
    description: summary([say(page.use), say(page.meaning)]),
  };
}

type ListPage = "home" | "knowledge" | "vocabulary" | "allWords" | "characters" | "allCharacters" | "grammar" | "allGrammar" | "practice";
export const LIST_PAGES: Record<ListPage, { path: string; vi: Words; en: Words }> = {
  home: {
    path: "/",
    vi: { title: "YunChinese | Kiến thức và bài tập tiếng Trung", description: "Tra cứu kiến thức tiếng Trung với giải thích rõ ràng, ví dụ dễ hiểu và những điểm cần phân biệt khi sử dụng." },
    en: { title: "YunChinese | Chinese Knowledge & Practice", description: "A Chinese learning library with clear explanations, connected knowledge, and focused practice." },
  },
  knowledge: {
    path: "/knowledge",
    vi: { title: "Tra cứu kiến thức tiếng Trung", description: "Tìm từ vựng và chữ Hán bằng chữ Hán, pinyin hoặc ý nghĩa tiếng Việt." },
    en: { title: "Chinese knowledge library", description: "Look up Chinese words and characters by Hanzi, pinyin, or meaning." },
  },
  vocabulary: {
    path: "/knowledge/vocabulary",
    vi: { title: "Từ vựng tiếng Trung", description: "Nghĩa, cách đọc, cách dùng, từ thường đi cùng, ví dụ và những điểm dễ nhầm." },
    en: { title: "Chinese vocabulary", description: "Meaning, pronunciation, usage, common word partners, examples, and easy mix-ups." },
  },
  allWords: {
    path: "/knowledge/vocabulary/all",
    vi: { title: "Tất cả từ vựng tiếng Trung", description: "Danh sách từ vựng tiếng Trung kèm pinyin và nghĩa, xem theo chữ cái hoặc từ loại." },
    en: { title: "All Chinese vocabulary", description: "Chinese words with pinyin and meaning, by letter or part of speech." },
  },
  characters: {
    path: "/knowledge/characters",
    vi: { title: "Chữ Hán", description: "Cấu tạo chữ, bộ thủ, cách đọc, cách viết và mối liên hệ với từ vựng." },
    en: { title: "Chinese characters", description: "Structure, radicals, readings, writing, and the words each character builds." },
  },
  allCharacters: {
    path: "/knowledge/characters/all",
    vi: { title: "Tất cả chữ Hán", description: "Danh sách chữ Hán kèm pinyin và âm Hán Việt, tra theo pinyin, bộ thủ hoặc số nét." },
    en: { title: "All Chinese characters", description: "Chinese characters by pinyin, radical, or number of strokes." },
  },
  grammar: {
    path: "/knowledge/grammar",
    vi: { title: "Ngữ pháp tiếng Trung", description: "Cấu trúc, cách dùng, ví dụ và những lỗi người học thường gặp." },
    en: { title: "Chinese grammar", description: "Patterns, usage, examples, and the mistakes learners often make." },
  },
  allGrammar: {
    path: "/knowledge/grammar/all",
    vi: { title: "Tất cả ngữ pháp tiếng Trung", description: "Danh sách cấu trúc ngữ pháp tiếng Trung kèm cách dùng." },
    en: { title: "All Chinese grammar", description: "Chinese grammar patterns and how each is used." },
  },
  practice: {
    path: "/practice",
    vi: { title: "Bài tập tiếng Trung", description: "Chọn phần cần luyện rồi bắt đầu. Trả lời xong là có giải thích ngay, không cần đăng nhập." },
    en: { title: "Chinese practice", description: "Choose what to practise and start. You get an explanation right after each answer, no account needed." },
  },
};
