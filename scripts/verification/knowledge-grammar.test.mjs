import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";

function load(path, imports = {}) {
  const { outputText } = ts.transpileModule(readFileSync(path, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  const module = { exports: {} };
  new Function("require", "exports", outputText)((name) => {
    assert.ok(name in imports, `unexpected import ${name}`);
    return imports[name];
  }, module.exports);
  return module.exports;
}

const model = load("lib/grammarPage.ts");
const grammar = (client) => load("lib/publishedGrammar.ts", {
  "@/lib/grammarPage": model, "@/lib/grammarText": load("lib/grammarText.ts"),
  "@/lib/supabase/server": { createServerSupabaseClient: () => client },
});

const key = (index) => `grammar_00000000-0000-4000-8000-${String(index).padStart(12, "0")}`;
const both = (vi, en = "") => ({ vi, en });
const row = (index, fields = {}) => ({
  key: key(index), published_at: "2026-12-26T00:00:00Z", schema_version: model.GRAMMAR_SCHEMA, kind: "structure",
  group: "linking", topic: both("Tuy … nhưng"), formula: "虽然…，但是…", title: both("Tuy … nhưng …"), glyph: "",
  pinyin: "suīrán…, dànshì…", use: both("Nói hai điều trái nhau."), search: "mac du", sentence: null, position: index, compared: false, ...fields,
});
const BA = {
  group: "sentence_types", topic: both("Câu chữ 把"), formula: "S + 把 + O + V", title: both("Câu chữ 把", "The 把 sentence"),
  glyph: "把", pinyin: "bǎ zì jù", use: both("Làm gì với một vật"), search: "",
};

/** Answers every query of the client with the same result and remembers what was asked. */
function client(result, asked = []) {
  const query = new Proxy({}, { get: (_, name) => name === "then"
    ? (resolve) => resolve(typeof result === "function" ? result() : result)
    : (...args) => { asked.push([name, ...args]); return query; } });
  return { from: () => query };
}

test("the list stands in its own order, asks only for short fields, and tells a failed read from an empty one", async () => {
  const asked = [];
  const pages = await grammar(client({ data: [row(2), row(1, BA), { key: "other" }] }, asked)).listGrammar();
  assert.deepEqual(pages.map((page) => page.position), [1, 2]);
  assert.deepEqual(pages[1].sentence, { text: "", pinyin: "", translation: both("") });
  assert.ok(!asked.find(([name]) => name === "select")[1].split(",").includes("lesson"));
  assert.deepEqual(await grammar(client({ data: [] })).listGrammar(), []);
  assert.deepEqual(await grammar(client({ data: null, error: { code: "PGRST205" } })).listGrammar(), []);
  assert.equal(await grammar(client({ data: null, error: { code: "500" } })).listGrammar(), null);
});

test("Grammar opens with its first published page and one failed read does not close it", async () => {
  let result = { data: null, error: { code: "PGRST205" } };
  const { isGrammarOpen } = grammar(client(() => result));
  assert.equal(await isGrammarOpen(0), false);
  result = { data: [{ grammar_key: key(1) }] };
  assert.equal(await isGrammarOpen(1000), false, "the answer is kept for a minute");
  assert.equal(await isGrammarOpen(61_000), true);
  result = { data: null, error: { code: "500" } };
  assert.equal(await isGrammarOpen(130_000), true);
  result = { data: [] };
  assert.equal(await isGrammarOpen(131_000), false);
});

test("search finds a page by character, pinyin, or meaning, within the chosen scope", async () => {
  const { listGrammar, searchGrammar } = grammar(client({ data: [row(1, BA), row(2)] }));
  const pages = await listGrammar();
  const found = (query, scope) => searchGrammar(pages, query, scope).map((page) => page.position);
  assert.deepEqual(found("把"), [1]);
  assert.deepEqual(found("但是", "written"), [2]);
  for (const query of ["suiran", "suīrán", "SUIRAN DANSHI"]) assert.deepEqual(found(query, "pinyin"), [2], query);
  assert.deepEqual(found("nhung"), [2]);
  assert.deepEqual(found("nhưng", "vi"), [2]);
  assert.deepEqual(found("sentence", "en"), [1]);
  for (const [query, scope] of [["nhúng"], ["把", "pinyin"], ["sentence", "vi"], ["suiran", "vi"], ["但是", "en"], ["???"]]) {
    assert.deepEqual(found(query, scope), [], `${query} ${scope}`);
  }
});

test("a page with missing or mistyped fields still reads, and anything else is refused", () => {
  const page = model.readGrammarPage({ schema_version: model.GRAMMAR_SCHEMA, grammar_key: key(1), title: both("Tên"), tiles: "x", patterns: [{ common: 1 }], sources: ["note"] });
  assert.deepEqual(page.tiles, []);
  assert.deepEqual(page.patterns, [{ name: both(""), formula: both(""), note: both(""), common: true, examples: [] }]);
  assert.ok(!("sources" in page));
  for (const value of [null, [], {}, { schema_version: "v2", grammar_key: key(1), title: both("Tên") }]) assert.equal(model.readGrammarPage(value), null);
});

test("a comparison is offered only with both a difference and an example", () => {
  const { grammarContrast } = grammar();
  const example = { aspect: both("Ví dụ"), left: both("他把杯子打碎了。\nAnh ấy làm vỡ cái cốc."), right: both("杯子被他打碎了。") };
  const difference = { aspect: both("Đứng đầu câu"), left: both("Người làm"), right: both("Vật") };
  const page = (rows, shown = true) => ({ comparison: { shown, left: "把", right: "被", rows } });
  assert.deepEqual(grammarContrast(page([difference, example]), "vi").sides[0], {
    form: "把", reading: "", note: "Đứng đầu câu: Người làm", example: "他把杯子打碎了。", exampleMeaning: "Anh ấy làm vỡ cái cốc.",
  });
  for (const value of [page([difference]), page([example]), page([difference, example], false)]) assert.equal(grammarContrast(value, "vi"), null);
});

test("only the Admin sites may hand a draft to the preview", () => {
  const { trustedAdminOrigin } = load("app/preview/trustedAdminOrigin.ts");
  assert.ok(trustedAdminOrigin("https://admin.yunchinese.com"));
  for (const origin of ["https://admin.yunchinese.com.evil.test", "http://admin.yunchinese.com", ""]) assert.ok(!trustedAdminOrigin(origin), origin);
});
