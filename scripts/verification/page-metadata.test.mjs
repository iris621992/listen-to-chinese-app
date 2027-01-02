import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import { characterWords, grammarWords, LIST_PAGES, pageMetadata, summary, wordWords } from "../../lib/pageMetadata.ts";

const read = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), "utf8");
const posLabel = (code, locale) => code && (locale === "vi" ? "Danh từ" : "Noun");
const word = {
  displayForm: "超市", hanViet: { text: "siêu thị" },
  pronunciations: [{ pronunciation: "chāoshì", readingItems: [
    { partOfSpeechCode: "noun", shortLabel: "Cửa hàng bán lẻ tự chọn", fullExplanation: "**超市** là cách gọi tắt của 超级市场." },
    { partOfSpeechCode: "noun", shortLabel: "Nghĩa khác", fullExplanation: null },
  ] }],
};

test("a word's title asks what it means, and its description comes from the lesson", () => {
  assert.deepEqual(wordWords(word, "vi", posLabel), {
    title: "超市 (chāoshì) nghĩa là gì?",
    description: "Danh từ, Hán Việt: siêu thị. Cửa hàng bán lẻ tự chọn. 超市 là cách gọi tắt của 超级市场.",
  });
  const english = wordWords(word, "en", posLabel);
  assert.equal(english.title, "What does 超市 (chāoshì) mean?");
  assert.doesNotMatch(english.description, /Hán Việt/u);
  assert.match(wordWords(word, "ar", posLabel).title, /^ما معنى 超市/u);
});

test("a description names at most three kinds of word, without notes on old codes", () => {
  const readingItems = ["Danh từ riêng (mã cũ)", "Động từ", "Tính từ", "Họ"].map((code) => ({ partOfSpeechCode: code, shortLabel: "Bìa", fullExplanation: null }));
  const made = wordWords({ displayForm: "本", hanViet: null, pronunciations: [{ pronunciation: "běn", readingItems }] }, "vi", (code) => code);
  assert.equal(made.description, "Danh từ riêng, Động từ, Tính từ. Bìa.");
});

test("characters and grammar have their own patterns", () => {
  const overview = { forms: [{ glyph: "年", strokeCount: 6 }], readings: [{ pinyin: "nián", hanViet: ["niên"], explanations: [{ vi: "年 có nghĩa là “năm”.", en: "年 means “year.”" }] }] };
  assert.deepEqual(characterWords(overview, "vi"), { title: "Chữ 年 (nián): nghĩa, cách viết, từ liên quan", description: "Hán Việt: Niên. 6 nét. 年 có nghĩa là “năm”." });
  assert.equal(characterWords(overview, "en").description, "6 strokes. 年 means “year.”");
  const general = { semantic_orientations: { state: "present", items: [{ localizations: { vi: "Một đơn vị đo thời gian." } }] } };
  assert.equal(characterWords(overview, "vi", general).description, "Hán Việt: Niên. 6 nét. Một đơn vị đo thời gian.");
  assert.equal(characterWords(overview, "en", general).description, "6 strokes. 年 means “year.”");
  const page = { kind: "structure", glyph: "把", formula: "S + 把 + O", title: { vi: "Câu chữ 把", en: "The 把 sentence" }, use: { vi: "Nói ai làm gì.", en: "" }, meaning: { vi: "", en: "" } };
  assert.deepEqual(grammarWords(page, "vi"), { title: "Câu chữ 把: cách dùng và ví dụ", description: "Nói ai làm gì." });
  assert.equal(grammarWords({ ...page, glyph: "", formula: "虽然…，但是…", title: { vi: "Tuy … nhưng …", en: "" } }, "vi").title, "虽然…，但是…: Tuy … nhưng …");
});

test("descriptions stay short and end between words", () => {
  const text = summary(["một hai ba ".repeat(40)]);
  assert.ok(text.length <= 161 && /(?:một|hai|ba)…$/u.test(text), text);
  assert.equal(summary([null, " ", "a"]), "a.");
});

test("each language of a page has one address, and partial pages have none", () => {
  const made = pageMetadata({ title: "x", description: "y" }, "vi", "/knowledge/characters/%E5%B9%B4");
  assert.equal(made.title, "x | YunChinese");
  assert.equal(made.alternates.canonical, "https://yunchinese.com/knowledge/characters/%E5%B9%B4?uiLang=vi");
  assert.equal(made.alternates.languages.en, "https://yunchinese.com/knowledge/characters/%E5%B9%B4");
  assert.equal(pageMetadata({ title: "x", description: "y" }, "vi").alternates, undefined);
  assert.equal(pageMetadata(LIST_PAGES.home.vi, "vi", "/").title, "YunChinese | Kiến thức và bài tập tiếng Trung");
});

test("every kept page takes its title from the ordinary page, and robots.txt names the sitemap", () => {
  const root = new URL("../../app/shared/[context]/", import.meta.url);
  const pages = readdirSync(root, { recursive: true }).filter((name) => name.endsWith("page.tsx"));
  assert.ok(pages.length >= 8);
  for (const page of pages) assert.match(read(`app/shared/[context]/${page}`), /sharedMetadata\(.*ordinaryMetadata\(/u, page);
  assert.match(read("public/robots.txt"), /^Sitemap: https:\/\/yunchinese\.com\/sitemap\.xml$/mu);
});
