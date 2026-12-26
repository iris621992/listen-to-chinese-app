import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";

const load = async (path, requires = {}) => {
  const { outputText } = ts.transpileModule(await readFile(path, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  const exports = {};
  vm.runInNewContext(outputText, { exports, require: id => requires[id] });
  return exports;
};
const overviewModule = await load("app/preview/character-detail-v1/characterOverview.ts");
const { withPublishedCharacterFacts } = await load("lib/vocabularyCharacterFacts.ts", {
  "@/app/preview/character-detail-v1/characterOverview": overviewModule,
});

const present = data => ({ state: "present", data });
const lesson = (glyph, { radical, code, formula, strokes, readings }) => overviewModule.readCharacterOverview({
  identity: { primary_form_key: "form" },
  forms: [{ form_key: "form", glyph, script_roles: ["simplified", "traditional"] }],
  form_profiles: [{
    form_key: "form",
    radical: present({ radical_character: radical, display_form: radical }),
    structure: present({ structure_code: code, structure_formula: formula }),
    stroke_count: { state: "present", value: strokes },
  }],
  reading_contexts: readings.map(([pinyin, ...values]) => ({
    pinyin, reading_status: "current", han_viet: { state: "present", items: values.map(value => ({ value })) },
  })),
});
const bu = lesson("不", { radical: "一", code: "single", formula: "不", strokes: 4, readings: [["bù", "Bất"]] });
const hao = lesson("好", { radical: "女", code: "left_right", formula: "女 + 子", strokes: 6, readings: [["hǎo", "Hảo"], ["hào", "Hiếu"]] });

const word = (text, facts = {}) => Array.from(text).map((glyph, index) => ({
  writtenForm: text, position: index + 1,
  character: { glyph, hanViet: null, radical: null, strokeCount: null, structureCode: null, structureFormula: null, ...facts },
}));

test("a word reuses structure, radical and stroke count from the published Character lesson", () => {
  const [row] = withPublishedCharacterFacts(word("不", { hanViet: "bất" }), [hao, bu], "bất");
  const { hanViet, radical, strokeCount, structureCode, structureFormula } = row.character;
  assert.deepEqual([hanViet, radical, strokeCount, structureCode, structureFormula], ["bất", "一", 4, "single", "不"]);
});

test("facts the word already carries win, and glyphs without a lesson stay untouched", () => {
  const own = word("不", { radical: "own", strokeCount: 9, structureFormula: "own formula" });
  const [row] = withPublishedCharacterFacts(own, [bu], null);
  assert.deepEqual([row.character.radical, row.character.strokeCount], ["own", 9]);
  assert.deepEqual([row.character.structureCode, row.character.structureFormula], [null, "own formula"]);
  const missing = word("去");
  assert.equal(withPublishedCharacterFacts(missing, [bu], null)[0], missing[0]);
});

test("the word's own Hán Việt picks among several readings, and an uncertain one stays empty", () => {
  const read = (text, hanViet) => withPublishedCharacterFacts(word(text), [bu, hao], hanViet).map(row => row.character.hanViet);
  assert.deepEqual([...read("爱好", "ái hiếu")], [null, "hiếu"]);
  assert.deepEqual([...read("好人", "hảo nhân")], ["hảo", null]);
  assert.deepEqual([...read("不好", null)], ["Bất", null]);
  assert.deepEqual([...read("好", "khác")], [null]);
});
