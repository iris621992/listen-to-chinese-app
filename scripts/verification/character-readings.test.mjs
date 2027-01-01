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
let query = "uiLang=vi";
const modules = new Map();
const styles = new Proxy({}, { get: (_, name) => String(name) });
const stubs = {
  "@/components/usePageAddress": { usePageQuery: () => new URLSearchParams(query) },
  "./CharacterGlyphArt": { default: () => null },
  "./CharacterLessonLayout": { default: ({ sections, cue, summary }) => [
    cue && createElement("p", { key: "cue" }, cue), summary && createElement("p", { key: "summary" }, summary),
    ...sections.map(section => createElement("section", { key: section.id, id: section.id }, section.content))] },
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

const hao = () => JSON.parse(readFileSync(resolve(folder, "hao-demo.character-v2.fixture.json"), "utf8"));
const render = (draft, vocabularyLinks) => renderToStaticMarkup(createElement(CharacterDraftLesson,
  { draft, overview: readCharacterOverview(draft.character), vocabularyLinks }));
const plain = html => html.replace(/<[^>]+>/gu, "");
// The tables that start with the given column heading.
const tables = (html, heading) => html.match(/<table[^>]*>.*?<\/table>/gsu).map(plain).filter(item => item.startsWith(heading));
// One tab and one panel per reading, in each tab list on the page.
const tabLists = html => html.split('role="tablist"').slice(1).map(part => {
  const names = [...part.matchAll(/<button[^>]*role="tab"[^>]*>(.*?)<\/button>/gsu)].map(match => match[1]);
  return names.map((reading, index) => {
    const panel = part.split('role="tabpanel"')[index + 1];
    const end = index === names.length - 1 ? panel.indexOf("</table>") : panel.length;
    return { reading, hidden: panel.slice(0, panel.indexOf(">")).includes("hidden"), text: plain(panel.slice(panel.indexOf(">") + 1, end)) };
  });
});
const meaningTabs = html => tabLists(html)[0];
const wordTabs = html => tabLists(html)[1];

test("every meaning and word of 好 stands under its own reading", () => {
  const html = render(hao());
  for (const [heading, groups] of [["Ý nghĩa", meaningTabs(html)], ["Từ tiêu biểu", wordTabs(html)]]) {
    assert.deepEqual(groups.map(group => group.hidden), [false, true], heading);
    assert.deepEqual(groups.map(group => group.reading), ["hǎo", "hào"], heading);
    assert.ok(groups[0].text.includes("好吃") && !groups[0].text.includes("好客"), heading);
    assert.ok(groups[1].text.includes("好客") && !groups[1].text.includes("好吃"), heading);
    // Written alike, so it belongs to both.
    assert.ok(groups.every(group => group.text.includes("好学")), heading);
  }
});

test("a card keeps only the opening paragraph; longer notes and tables go to that reading's panel", () => {
  const summary = "Tốt đẹp, dễ làm.";
  const table = "| Phương ngữ | Phổ thông |\n| --- | --- |\n| 我好进来吗？ | 我可以进来吗？ |";
  const cards = html => html.slice(html.indexOf('class="cards"'), html.indexOf('role="tablist"'));
  // The notes may be one text or several.
  for (const notes of [[`${summary}\n\nCòn dùng với ý “để tiện”.\n\n${table}`], [summary, "Còn dùng với ý “để tiện”.", table]]) {
    const draft = hao();
    const { items } = draft.character.reading_contexts[0].semantic_orientations;
    items.splice(0, 1, ...notes.map((vi, index) => ({ orientation_key: `ori.note.${index}`, canonical_zh: vi, localizations: { vi } })));
    const html = render(draft);
    assert.match(plain(cards(html)), /Tốt đẹp, dễ làm\./u);
    assert.doesNotMatch(cards(html), /để tiện|<table/u);
    const [three, four] = meaningTabs(html);
    assert.match(three.text, /để tiện.*我可以进来吗/su);
    assert.doesNotMatch(four.text, /để tiện|进来/u);
  }
});

test("the tip and the 好学 comparison follow the content language, and are optional", () => {
  assert.match(plain(render(hao())), /Mẹo chọn âm.*Cùng viết là 好学, đọc thế nào\?.*这门课很好学。hǎo xué — Môn này dễ học\..*hàoxué — Từ nhỏ/su);
  query = "uiLang=en";
  assert.match(plain(render(hao())), /Both are written 好学.*This course is easy to learn/su);
  query = "uiLang=vi";
  const draft = hao();
  delete draft.character.reading_comparison;
  const html = render(draft);
  assert.doesNotMatch(plain(html), /Mẹo chọn âm|Cùng viết/u);
  assert.equal(tables(html, "Ý nghĩa").length, 2);
});

test("the two 好学 link to different entries", () => {
  const html = render(hao(), { "好学 hǎo xué": "/easy", "好学 hàoxué": "/fond" });
  const [easy, fond] = [...html.matchAll(/<tbody>(.*?)<\/tbody>/gsu)].map(([, body]) => body).filter(body => body.includes("好学"));
  assert.ok(easy.includes('href="/easy"') && !easy.includes("/fond"));
  assert.ok(fond.includes('href="/fond"') && !fond.includes("/easy"));
});

test("a word no reading claims stays visible below the tabs", () => {
  const draft = hao();
  const [three] = draft.character.reading_contexts;
  three.representative_vocabulary.items = three.representative_vocabulary.items.filter(key => key !== "rel.hao.zhihao");
  const html = render(draft);
  assert.ok(wordTabs(html).every(tab => !tab.text.includes("只好")));
  const last = wordTabs(html).at(-1).reading;
  assert.equal(last, "hào");
  assert.ok(plain(html.split('role="tabpanel"').at(-1).split("</table>").slice(1).join("")).includes("只好"));
});

test("a character with one reading keeps its ungrouped page", () => {
  const draft = hao();
  draft.character.reading_contexts.pop();
  const html = render(draft);
  assert.doesNotMatch(html, /data-reading|role="tab"/u);
  assert.equal(tables(html, "Ý nghĩa").length, 1);
});

test("a surname reading is named in the facts and gets no group", () => {
  const draft = hao();
  draft.character.reading_contexts[1].reading_status = "surname";
  const html = render(draft);
  assert.match(plain(html), /Âm đọc kháchào \(dùng làm họ\)/u);
  assert.doesNotMatch(html, /role="tab"/u);
  // A published lesson carries that reading apart from the current ones.
  const [three, four] = draft.character.reading_contexts;
  draft.character.reading_contexts = [three];
  draft.character.other_readings = [{ pinyin: four.pinyin, reading_status: "surname" }];
  assert.match(plain(render(draft)), /Âm đọc kháchào \(dùng làm họ\)/u);
});

test("the structure fact is a diagram with the parts, not the name in words", () => {
  const { default: CharacterStructure } = load(resolve(folder, "CharacterStructure.tsx"));
  const render = (code, name, formula) => renderToStaticMarkup(createElement(CharacterStructure, { code, name, formula }));
  const visible = html => html.replace(/<title>.*?<\/title>/gu, "").replace(/<[^>]+>/gu, "");
  const count = html => html.match(/<rect/gu)?.length ?? 0;

  const single = render("single", "Độc thể", "不");
  assert.equal(visible(single), "不");
  assert.equal(count(single), 1);
  assert.match(single, /aria-label="Độc thể"/u);

  // The sign already written in the formula is drawn, not repeated.
  const written = render("left_right", "Trái–phải", "⿰女子");
  assert.equal(visible(written), "女子");
  assert.equal(count(written), 2);
  assert.equal(visible(render("left_right", "Trái–phải", "清 = 氵 + 青")), "清 = 氵 + 青");

  // The open side of a partial enclosure is only known from the formula; without it the name stays.
  assert.equal(visible(render("semi_enclosure", "Bao quanh một phần", "⿺辶文")), "辶文");
  assert.equal(visible(render("semi_enclosure", "Bao quanh một phần", "辶 + 文")), "Bao quanh một phần · 辶 + 文");
});

const relation = (key, type, word, pinyin, zh, vi, family = "vocabulary") => ({
  relation_key: key, relation_type: type, relation_note: { canonical_zh: zh, localizations: { vi, en: `en ${vi}` } },
  target_ref: { resolution_state: "pending", target_descriptor: { family, lookup_text: word, pinyin } },
});

test("phrases with a note stand in their reading's tab, and one note on several phrases makes one row", () => {
  const draft = hao();
  draft.relations.push(
    relation("p.1", "lexical_participation", "甲好", "jiǎ hǎo", "甲好、乙好：说明一", "甲好、乙好: Lời giải thích một"),
    relation("p.2", "lexical_participation", "乙好", "yǐ hǎo", "甲好、乙好：说明一", "甲好、乙好: Lời giải thích một"),
    relation("p.3", "lexical_participation", "好丙", "hào bǐng", "说明二：其余", "Lời giải thích hai: phần còn lại"),
    relation("p.4", "lexical_participation", "丁好", "", "说明三", "Lời giải thích ba"),
  );
  const [three, four] = draft.character.reading_contexts;
  for (const [reading, keys] of [[three, ["p.1", "p.2"]], [four, ["p.3"]]]) {
    reading.representative_vocabulary = { state: "present", items: [...reading.representative_vocabulary?.items ?? [], ...keys] };
  }
  const html = render(draft);
  const phrases = tables(html, "Cụm từ hoặc ví dụ");
  assert.equal(phrases.length, 3);
  assert.match(phrases[0], /甲好 jiǎ hǎo乙好 yǐ hǎoLời giải thích một$/u);
  assert.match(phrases[1], /好丙 hào bǐngLời giải thích hai: phần còn lại$/u);
  assert.match(phrases[2], /丁好Lời giải thích ba$/u);
  assert.equal(plain(html).split("Lời giải thích một").length, 2);
});

test("a character without representative words still shows its phrases", () => {
  const draft = hao();
  draft.relations = [relation("p.1", "lexical_participation", "甲好", "jiǎ hǎo", "说明一", "Lời giải thích một")];
  assert.match(plain(render(draft)), /Từ tiêu biểu.*甲好 jiǎ hǎo.*Lời giải thích một/su);
});

test("related characters are shown before their own page exists, unless a related text was written", () => {
  const draft = hao();
  delete draft.draft_presentation;
  draft.relations.push(
    relation("f.1", "character_family_membership", "孖", "mā", "说明甲", "Chữ cùng họ", "character"),
    relation("f.2", "phonetic_series_membership", "孜", "zī", "说明乙", "Chữ cùng thanh phù", "character"),
    relation("f.3", "form_correspondence", "孑", "jié", "说明丙", "Ghi chú kỹ thuật", "character"),
  );
  const html = plain(render(draft));
  assert.match(html, /Các chữ Hán liên quan.*孖 mā.*Chữ cùng họ.*孜 zī.*Chữ cùng thanh phù/su);
  assert.doesNotMatch(html, /Ghi chú kỹ thuật/u);
  draft.draft_presentation = { related_markdown: { vi: "Bảng chữ liên quan đã soạn." } };
  const authored = plain(render(draft));
  assert.match(authored, /Bảng chữ liên quan đã soạn/u);
  assert.doesNotMatch(authored, /Chữ cùng họ/u);
});

// Every authored text of a lesson has to be on the page, in each language.
test("no authored text of the example lessons is missing from the page", () => {
  const bare = value => value.replace(/<[^>]+>/gu, "").replace(/&#x27;/gu, "'").replace(/&quot;/gu, "\"").replace(/&lt;/gu, "<").replace(/&gt;/gu, ">")
    .replace(/&amp;/gu, "&").replace(/\[([^\]]*)\]\([^)]*\)/gu, "$1").replace(/[*`#|>\s]/gu, "");
  for (const name of ["hao-demo", "qing-demo", "dong-v6"]) {
    const draft = JSON.parse(readFileSync(resolve(folder, `${name}.character-v2.fixture.json`), "utf8"));
    for (const [locale, address] of [["zh", "uiLang=vi&knowledgeLang=zh"], ["vi", "uiLang=vi"], ["en", "uiLang=en"]]) {
      query = address;
      const page = bare(render(draft));
      const missing = [];
      const visit = (value, path) => {
        if (Array.isArray(value)) return value.forEach((item, index) => visit(item, `${path}/${index}`));
        if (!value || typeof value !== "object") return;
        for (const [key, entry] of Object.entries(value)) {
          if (typeof entry !== "string") { visit(entry, `${path}/${key}`); continue; }
          if (key !== (locale === "zh" ? "canonical_zh" : locale)) continue;
          for (const line of entry.split("\n")) if (!/^[\s|:-]*$/u.test(line)) {
            for (const cell of line.split("|").map(item => bare(item.replace(/^\s*(?:[-*]|\d+\.)\s+/u, "")))) {
              if (cell && !page.includes(cell)) missing.push(`${path}: ${cell}`);
            }
          }
        }
      };
      visit(draft.character, "character");
      visit(draft.relations, "relations");
      assert.deepEqual(missing, [], `${name} ${locale}`);
    }
  }
  query = "uiLang=vi";
});
