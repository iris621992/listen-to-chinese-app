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

const hao = () => JSON.parse(readFileSync(resolve(folder, "hao-demo.character-v2.fixture.json"), "utf8"));
const render = (draft, vocabularyLinks) => renderToStaticMarkup(createElement(CharacterDraftLesson,
  { draft, overview: readCharacterOverview(draft.character), vocabularyLinks }));
const plain = html => html.replace(/<[^>]+>/gu, "");
// The rows under each reading heading of the table that starts with the given column heading.
function grouped(html, heading) {
  const table = html.match(/<table[^>]*>.*?<\/table>/gsu).find(item => plain(item).startsWith(heading));
  return [...table.matchAll(/<tbody>(.*?)<\/tbody>/gsu)].map(([, body]) => ({
    reading: plain(body.match(/<th scope="rowgroup".*?<\/th>/su)?.[0] ?? ""), text: plain(body),
  }));
}

// The representative words: one tab and one panel per reading.
const wordTabs = html => [...html.matchAll(/<button[^>]*role="tab"[^>]*>(.*?)<\/button>/gsu)].map(([, name], index) => {
  const panel = html.split('role="tabpanel"')[index + 1];
  return { reading: name, hidden: panel.slice(0, panel.indexOf(">")).includes("hidden"), text: plain(panel.match(/<table>.*?<\/table>/su)[0]) };
});

test("every meaning and word of 好 stands under its own reading", () => {
  const html = render(hao());
  assert.deepEqual(wordTabs(html).map(tab => tab.hidden), [false, true]);
  for (const [heading, groups] of [["Ý nghĩa", grouped(html, "Ý nghĩa")], ["Từ tiêu biểu", wordTabs(html)]]) {
    assert.deepEqual(groups.map(group => group.reading), ["hǎo", "hào"], heading);
    assert.ok(groups[0].text.includes("好吃") && !groups[0].text.includes("好客"), heading);
    assert.ok(groups[1].text.includes("好客") && !groups[1].text.includes("好吃"), heading);
    // Written alike, so it belongs to both.
    assert.ok(groups.every(group => group.text.includes("好学")), heading);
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
  assert.equal(grouped(html, "Ý nghĩa").length, 2);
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
  assert.ok(plain(html.split('role="tabpanel"')[2].split("</table>")[1]).includes("只好"));
});

test("a character with one reading keeps its ungrouped page", () => {
  const draft = hao();
  draft.character.reading_contexts.pop();
  const html = render(draft);
  assert.doesNotMatch(html, /rowgroup|data-reading|role="tab"/u);
  assert.equal(grouped(html, "Ý nghĩa").length, 1);
});

test("a surname reading is named in the facts and gets no group", () => {
  const draft = hao();
  draft.character.reading_contexts[1].reading_status = "surname";
  const html = render(draft);
  assert.match(plain(html), /Âm đọc kháchào \(dùng làm họ\)/u);
  assert.doesNotMatch(html, /rowgroup/u);
  // A published lesson carries that reading apart from the current ones.
  const [three, four] = draft.character.reading_contexts;
  draft.character.reading_contexts = [three];
  draft.character.other_readings = [{ pinyin: four.pinyin, reading_status: "surname" }];
  assert.match(plain(render(draft)), /Âm đọc kháchào \(dùng làm họ\)/u);
});
