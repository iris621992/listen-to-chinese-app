import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import test from "node:test";
import ts from "typescript";

const require = createRequire(import.meta.url);
const { createElement } = require("react");
const { renderToStaticMarkup } = require("react-dom/server");

// Renders the real lesson component. Only the page frame, the glyph picture and the address bar are replaced.
let query = "";
const modules = new Map();
const styles = new Proxy({}, { get: (_, name) => String(name) });
const stubs = {
  "next/navigation": { useSearchParams: () => new URLSearchParams(query) },
  "./CharacterGlyphArt": { default: () => null },
  "./CharacterLessonLayout": { default: ({ sections }) =>
    sections.map(section => createElement("section", { key: section.id, id: section.id }, section.content)) },
};
function load(path) {
  if (modules.has(path)) return modules.get(path).exports;
  const module = { exports: {} };
  modules.set(path, module);
  const { outputText } = ts.transpileModule(readFileSync(path, "utf8"), { fileName: path, compilerOptions: {
    module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true,
  } });
  new Function("require", "module", "exports", outputText)(id => {
    if (stubs[id]) return { __esModule: true, ...stubs[id] };
    if (id.endsWith(".css")) return { __esModule: true, default: styles };
    if (!/^(\.|@\/)/u.test(id)) return require(id);
    const base = id.startsWith("@/") ? resolve(id.slice(2)) : resolve(dirname(path), id);
    if (/\.(mjs|json)$/u.test(base)) return require(base);
    return load([`${base}.ts`, `${base}.tsx`].find(existsSync));
  }, module, module.exports);
  return module.exports;
}
const folder = "app/preview/character-detail-v1";
const { default: CharacterDraftLesson } = load(resolve(folder, "CharacterDraftLesson.tsx"));
const { readCharacterOverview } = load(resolve(folder, "characterOverview.ts"));

const LOCALES = { vi: "uiLang=vi", en: "uiLang=en", zh: "uiLang=vi&knowledgeLang=zh" };
function render(draft, locale) {
  query = LOCALES[locale];
  const html = renderToStaticMarkup(createElement(CharacterDraftLesson, { draft, overview: readCharacterOverview(draft.character) }));
  const plain = value => value.replace(/<[^>]+>/gu, "");
  const section = html.split(/(?=<section id=)/u).find(part => part.startsWith('<section id="construction"')) ?? "";
  const table = section.match(/<table>.*?<\/table>/su)?.[0] ?? "";
  return {
    html, text: plain(html), beforeTable: plain(section.slice(0, section.indexOf("<table>"))),
    rows: [...table.matchAll(/<tr>(.*?)<\/tr>/gsu)].slice(1)
      .map(([, row]) => [...row.matchAll(/<t[hd][^>]*>(.*?)<\/t[hd]>/gsu)].map(([, cell]) => plain(cell))),
  };
}

const words = (zh, vi, en) => ({ canonical_zh: zh, localizations: { vi, en } });
const lookAlike = (key, glyph, pinyin, feature, text, gloss) => ({
  relation_key: key, relation_type: "visual_confusable",
  target_ref: { resolution_state: "pending", target_descriptor: { family: "character", lookup_text: glyph, pinyin } },
  contrast: { distinguishing_feature: feature, example_words: [{ text, gloss }] },
});
// Test wording only, in the shape a learner entry has.
const intro = words("先看顶部和竖画。", "Trước hết nhìn phần trên và nét sổ.", "Look at the top and the vertical stroke first.");
const self = words("左上有撇，共三横。", "Có nét phẩy ở trên bên trái và ba nét ngang.", "A left-falling stroke at the upper left and three horizontals.");
const sheng = () => ({
  character: {
    identity: { primary_form_key: "form.sheng" },
    forms: [{ form_key: "form.sheng", glyph: "生", script_roles: ["simplified", "traditional"] }],
    form_profiles: [{ form_key: "form.sheng", stroke_count: { state: "present", value: 5 },
      structure: { state: "present", data: { structure_code: "single", canonical_zh_label: "独体字" } },
      components: { state: "n_a", items: [] } }],
    reading_contexts: [{ pinyin: "shēng", semantic_orientations: { state: "present", items: [] } }],
    recognition_guidance: { state: "present", items: [
      { guidance_type: "visual_confusable", ...intro }, { guidance_type: "visual_distinction", ...self },
    ] },
    relationship_modules: { confusables: { target_example_relation_refs: ["rel.shengzhang"] } },
  },
  relations: [
    { relation_key: "rel.shengming", relation_type: "representative_vocabulary", relation_note: words("生命", "sự sống", "life"),
      target_ref: { target_descriptor: { lookup_text: "生命", pinyin: "shēngmìng" } } },
    { relation_key: "rel.shengzhang", relation_type: "representative_vocabulary", relation_note: words("发育长大", "sinh trưởng", "to grow"),
      target_ref: { target_descriptor: { lookup_text: "生长", pinyin: "shēngzhǎng" } } },
    lookAlike("rel.niu", "牛", "niú", words("两横", "Hai nét ngang", "Two horizontals"), "水牛", words("牛的一种", "trâu", "water buffalo")),
    lookAlike("rel.wang", "王", "wáng", words("没有撇", "Không có nét phẩy", "No left-falling stroke"), "国王", words("君主", "nhà vua", "king")),
  ],
  sources: [],
});
const own = (text, locale) => locale === "zh" ? text.canonical_zh : text.localizations[locale];

test("生 heads its own confusable table with pinyin, the authored feature and 生长 in ZH, VI and EN", () => {
  for (const locale of Object.keys(LOCALES)) {
    const { rows, text, beforeTable } = render(sheng(), locale);
    assert.deepEqual(rows.map(row => row[0]), ["生", "牛", "王"], locale);
    assert.deepEqual(rows[0], ["生", "shēng", own(self, locale),
      `生长 — ${own(words("发育长大", "sinh trưởng", "to grow"), locale)}`], locale);
    assert.equal(text.split(own(self, locale)).length, 2, `${locale}: the feature is shown once`);
    assert.ok(beforeTable.includes(own(intro, locale)), `${locale}: the introduction stays above the table`);
  }
});

test("without an authored feature the row is still shown and nothing is made up", () => {
  const draft = sheng();
  draft.character.recognition_guidance.items.pop();
  assert.deepEqual(render(draft, "vi").rows[0], ["生", "shēng", "—", "生长 — sinh trưởng"]);
});

test("a note that ends with the row's own example word does not show the word twice", () => {
  const draft = sheng();
  draft.character.recognition_guidance.items[1].localizations.vi = "Ba nét ngang. · 生长 (sinh trưởng)";
  assert.equal(render(draft, "vi").rows[0][2], "Ba nét ngang.");
  draft.character.recognition_guidance.items[1].localizations.vi = "Ba nét ngang · nét phẩy ở trên";
  assert.equal(render(draft, "vi").rows[0][2], "Ba nét ngang · nét phẩy ở trên");
});

test("the note stays a paragraph when there is no table, and later notes always stay", () => {
  const draft = sheng();
  draft.character.recognition_guidance.items.push({ guidance_type: "visual_distinction", ...words("另注", "Ghi chú thêm", "Another note") });
  assert.ok(render(draft, "vi").text.includes("Ghi chú thêm"));
  draft.relations = draft.relations.slice(0, 2);
  const { rows, text } = render(draft, "vi");
  assert.deepEqual(rows, []);
  assert.ok(text.includes(self.localizations.vi) && text.includes("Ghi chú thêm"));
});

test("a character with components keeps its formula in the row and its notes as paragraphs", () => {
  const draft = sheng();
  draft.character.form_profiles[0].components = { state: "present", items: [{ glyph: "忄" }, { glyph: "董" }] };
  const { rows, text } = render(draft, "vi");
  assert.equal(rows[0][2], "忄 + 董");
  assert.ok(text.includes(self.localizations.vi));
});
