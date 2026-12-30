import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import test from "node:test";
import ts from "typescript";

const require = createRequire(import.meta.url);
const { createElement } = require("react");
const { renderToStaticMarkup } = require("react-dom/server");

const modules = new Map();
const styles = new Proxy({}, { get: (_, name) => String(name) });
function load(path) {
  if (modules.has(path)) return modules.get(path).exports;
  const module = { exports: {} };
  modules.set(path, module);
  const { outputText } = ts.transpileModule(readFileSync(path, "utf8"), { fileName: path, compilerOptions: {
    module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true,
  } });
  new Function("require", "module", "exports", outputText)(id => {
    if (id === "./CharacterGlyphArt") return { __esModule: true, default: () => null };
    if (id.endsWith(".css")) return { __esModule: true, default: styles };
    if (!/^(\.|@\/)/u.test(id)) return require(id);
    const base = id.startsWith("@/") ? resolve(id.slice(2)) : resolve(dirname(path), id);
    if (/\.(mjs|json)$/u.test(base)) return require(base);
    return load([`${base}.ts`, `${base}.tsx`].find(existsSync));
  }, module, module.exports);
  return module.exports;
}
const folder = "app/preview/character-detail-v1";
const { historicalStages } = load(resolve(folder, "historicalStage.ts"));
const { HistoricalForms } = load(resolve(folder, "CharacterPresentation.tsx"));

const item = (canonical_zh, historical_form_role) => ({ canonical_zh, ...(historical_form_role ? { historical_form_role } : {}) });
const headed = (heading, role) => item(`**${heading}**\n\n说明。`, role);
// Above the row, the stages, below the row.
const layout = items => {
  const html = renderToStaticMarkup(createElement(HistoricalForms, { items, locale: "zh" }));
  const plain = part => part.replace(/<[^>]+>/gu, "");
  const [above, rest] = html.split(/<ol[^>]*>/u);
  if (rest === undefined) return { above: plain(above), stages: [], below: "" };
  const [row, below] = rest.split("</ol>");
  return { above: plain(above), stages: row.split("<li>").slice(1).map(part => plain(part)), below: plain(below) };
};

test("开: every script of the accepted table is a stage, in order, and the bronze remark follows the row", () => {
  const { above, stages, below } = layout([
    item("看“開”的早期字形，可以先找两扇门。"), headed("战国文字"), headed("古文（《说文解字》）"),
    item("金文中也能见到这个字。", "bronze"), headed("小篆", "seal"), headed("隶书（汉代）", "clerical"),
    headed("楷书（繁体 開）", "regular"), headed("楷书（简体 开）", "regular"),
  ]);
  assert.match(above, /^看“開”/u);
  assert.deepEqual(stages.map(stage => stage.replace("说明。", "")),
    ["战国文字", "古文（《说文解字》）", "小篆", "隶书（汉代）", "楷书（繁体 開）", "楷书（简体 开）"]);
  assert.match(below, /^金文中也能见到/u);
});

test("a script with no registered role is a stage by its name, whichever script it is", () => {
  for (const name of ["籀文", "大篆", "石鼓文", "陶文", "楚简", "楚简文字", "帛书", "侯马盟书", "货币文字", "玺印文字", "鸟虫书", "草书", "行书",
    "魏碑", "西周金文", "战国", "春秋时期", "《说文解字》古文", "《说文》籀文（大篆）", "戰國文字", "汉代写法", "明代", "六国文字", "竹书", "异体字", "俗字"]) {
    assert.deepEqual(historicalStages([headed(name), headed("楷书", "regular")]), [true, true], name);
  }
});

test("机: a headed note about the word, or a heading on its own, is not a stage", () => {
  const items = [item("**“機”的字形变化**"), headed("小篆", "seal"), headed("楷书", "regular"), headed("古书中的“机”")];
  assert.deepEqual(historicalStages(items), [false, true, true, false]);
  assert.match(layout(items).below, /^古书中的/u);
  for (const name of ["从學到学", "字形演变", "补充说明", "为什么不同？", "参考书", "古书", "原文"]) assert.deepEqual(historicalStages([headed(name)]), [false], name);
});

test("a script entered as role other is a stage, with or without text below its name", () => {
  assert.deepEqual(historicalStages([headed("女书", "other"), item("**楷书**", "regular"), item("女书的说明。", "other")]), [true, true, false]);
});

test("roles still decide when no stage has a heading, and a lone stage stays a paragraph", () => {
  assert.deepEqual(historicalStages([item("水与青", "seal"), item("笔画化", "clerical")]), [true, true]);
  assert.deepEqual(layout([item("明代《字汇》收录了懂。", "variant")]).stages, []);
});
