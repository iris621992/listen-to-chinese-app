// Remarks printed between the examples of a comparison, and the note before the common mistakes.
// From the public answer or the Admin preview, through the real parsers, to the rendered page. Every text is made up.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

const require = createRequire(import.meta.url);
const ID = `vocab_${"a".repeat(64)}`;
const page = "app/knowledge/vocabulary/[publicId]";
const css = { default: new Proxy({}, { get: (_, key) => String(key) }) };

async function compile(path, modules = {}) {
  const code = ts.transpileModule(await readFile(path, "utf8"), { compilerOptions: {
    module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true, target: ts.ScriptTarget.ES2022,
  } }).outputText;
  const loaded = { exports: {} };
  vm.runInNewContext(code, { module: loaded, exports: loaded.exports, require: name => modules[name] ?? require(name) });
  return loaded.exports;
}
const richText = { ...await compile(`${page}/VocabularyRichText.tsx`, {
  "@/lib/vocabularyRichTextBlocks": await compile("lib/vocabularyRichTextBlocks.ts"), "./VocabularyRichSupport.module.css": css,
}), __esModule: true };
const RichSupport = (await compile(`${page}/VocabularyRichSupport.tsx`, {
  "next/link": { __esModule: true, default: ({ href, children }) => createElement("a", { href }, children) },
  "./VocabularyRichText": richText, "./VocabularyRichSupport.module.css": { __esModule: true, ...css },
  "@/lib/vocabularyMistakeMark": await compile("lib/vocabularyMistakeMark.ts"),
  "@/lib/classifierNote": await compile("lib/classifierNote.ts"), "@/lib/exampleTurns": await compile("lib/exampleTurns.ts"),
})).default;
let answer = null;
const detail = await compile("lib/vocabularyDetail.ts", {
  "@/lib/learnerLocaleRegistry": { getLearnerLocale: code => ({ code: code || "en", fallbackLocaleCode: "en" }) },
  "@/lib/supabase/server": { createServerSupabaseClient: () => ({ rpc: async () => ({ data: answer, error: null }) }) },
});
const preview = await compile("lib/vocabularyDraftPreview.ts", { "@/lib/vocabularyDetail": detail });

const remark = (locale, place) => `${{ vi: "Lời dẫn", en: "Remark", zh: "说明" }[locale]} ${place}.`;
/** The reading item as the public function answers it: contrast remarks and the note in one language, context remarks in all. */
function readingItem(locale, { remarks = true, rows = true } = {}) {
  const own = place => remarks ? { text_before: remark(locale, place) } : {};
  return {
    public_id: "ri_public_1", item_type: "sense", part_of_speech_code: "verb", content_locale: locale,
    learner_explanation: { short_label: "label", full_explanation: "Explanation." },
    quick_distinctions: [{
      public_id: "quick_public_1", reading_item_public_id: "ri_public_1", target_expression: "乙", content_locale: locale, closing_note: `Closing ${locale}.`,
      contrast_examples: [1, 2].map(number => ({ source_expression: `甲句${number}。`, source_pinyin: "jiǎ", target_expression: `乙句${number}。`, target_pinyin: "yǐ",
        source_translation: locale === "zh" ? null : `A${number}`, target_translation: locale === "zh" ? null : `B${number}`, content_locale: locale, ...(number === 2 ? own(2) : {}) })),
      comparison_rows: rows ? [{ row_key: "core", localizations: { [locale]: { label: "Label", source_text: "Left", target_text: "Right" } } }] : [],
      context_examples: [3, 4].map(number => ({ chinese: `丙句${number}。`, pinyin: "bǐng", localizations: {
        vi: { translation: `Dịch ${number}`, ...(remarks && number === 4 ? { text_before: remark("vi", 4) } : {}) },
        en: { translation: `Translation ${number}`, ...(remarks && number === 4 ? { text_before: remark("en", 4) } : {}) },
        ...(remarks && number === 4 ? { zh: { text_before: remark("zh", 4) } } : {}),
      } })),
    }],
    ...(remarks ? { common_mistakes_note: `**✓** Legend ${locale}.　**△** Other.` } : {}),
    common_mistakes: [{ public_id: "mistake_1", reading_item_public_id: "ri_public_1", incorrect_zh: "△ 错句。", correct_zh: "对句。", incorrect_text: "△ 错句。", correct_text: "对句。",
      incorrect_expression: "△ 错句。", correct_expression: "对句。", learner_explanation: "Why.", content_locale: locale }],
  };
}
const entry = (locale, items) => ({
  public_id: ID, display_form: "甲", entry_kind: "word",
  forms: [{ public_id: "form_1", text: "甲", form_type: "canonical", is_primary: true }],
  pronunciations: [{ public_id: "pron_1", pronunciation: "jiǎ", is_default: true, reading_items: items }],
});
async function publicItem(locale, options) {
  answer = {
    projection_contract: "K1L_VOCABULARY_REUSABLE_TARGET_PROJECTION_RUNTIME_RECONCILIATION_V2",
    requested_locale: locale, fallback_locale: locale, entry: entry(locale, [readingItem(locale, options)]),
  };
  const result = await detail.loadVocabularyDetail(ID, { requestedLocaleCode: locale, fallbackLocaleCode: locale, exactContentLocaleCode: locale });
  assert.equal(result.status, "FOUND", JSON.stringify(result));
  return result.detail.pronunciations[0].readingItems[0];
}
const labels = new Proxy({}, { get: (_, key) => String(key) });
const render = item => renderToStaticMarkup(createElement(RichSupport, { item, sourceExpression: "甲", labels }));
const inOrder = (html, texts) => texts.reduce((from, text) => {
  const at = html.indexOf(text, from);
  assert.ok(at >= 0, `“${text}” is missing or in the wrong place`);
  assert.equal(html.indexOf(text, at + text.length), -1, `“${text}” is shown twice`);
  return at + text.length;
}, 0);

for (const rows of [true, false]) {
  test(`every remark stands just before its own example, in its own language (${rows ? "with" : "without"} a table)`, async () => {
    for (const locale of ["zh", "vi", "en"]) {
      const html = render(await publicItem(locale, { rows }));
      inOrder(html, ["甲句1。", "乙句1。", remark(locale, 2), "甲句2。", "乙句2。", "丙句3。", remark(locale, 4), "丙句4。", `Closing ${locale}.`,
        `Legend ${locale}.`, "对句。", "错句。", "Why."]);
      for (const other of ["zh", "vi", "en"]) if (other !== locale) assert.ok(!html.includes(remark(other, 2)) && !html.includes(remark(other, 4)));
    }
  });
}

test("an entry saved before these fields existed keeps one row of single sentences and no empty box", async () => {
  const html = render(await publicItem("vi", { remarks: false }));
  assert.equal(html.match(/data-comparison-context-examples/gu).length, 1);
  assert.doesNotMatch(html, /data-comparison-text-before|data-common-mistakes-note|undefined/u);
  inOrder(html, ["甲句1。", "甲句2。", "丙句3。", "丙句4。", "Closing vi."]);
});

test("the Admin preview shows the same page as the published entry", async () => {
  for (const locale of ["zh", "vi", "en"]) {
    const { quick_distinctions, common_mistakes, common_mistakes_note, ...base } = readingItem(locale);
    const parsed = preview.parseVocabularyDraftPreviewPayload({
      entry: entry(locale, [base]), requested_locale: locale, fallback_locale: locale, preview_only: true,
      projection_contract: "K1F_VOCABULARY_LOCALIZED_DETAIL_PUBLIC_PROJECTION_V1",
      admin_review_extensions: { reading_items: [{ reading_item_id: "ri_public_1", quick_distinctions, common_mistakes, common_mistakes_note }] },
    });
    const found = parsed?.pronunciations[0].readingItems[0];
    assert.ok(found, JSON.stringify(parsed));
    assert.equal(render(found), render(await publicItem(locale)));
  }
});
