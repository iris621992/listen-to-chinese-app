import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";

const source = readFileSync("app/preview/character-detail-v1/regularStageGlyph.ts", "utf8");
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
});
const exports = {};
new Function("exports", outputText)(exports);
const { regularStageGlyph } = exports;

const forms = [{ glyph: "学", scripts: ["simplified"] }, { glyph: "學", scripts: ["traditional"] }];
const traditional = { canonical_zh: "**现代繁体楷书**\n\n學的上部笔画较多。" };
const simplified = { canonical_zh: "**现代简体楷书**\n\n上部简化为两点、一撇和冖。" };

test("the traditional and simplified regular stages each show their own form on either page form", () => {
  for (const current of ["学", "學"]) {
    assert.equal(regularStageGlyph(traditional, forms, current), "學");
    assert.equal(regularStageGlyph(simplified, forms, current), "学");
  }
});

test("an authored glyph wins, and only the heading decides the script", () => {
  assert.equal(regularStageGlyph({ ...traditional, glyph: "斈" }, forms, "学"), "斈");
  assert.equal(regularStageGlyph({ canonical_zh: "**楷书**\n\n繁体作學。" }, forms, "学"), "学");
  assert.equal(regularStageGlyph({ canonical_zh: "**楷书（繁体、简体同形）**\n\n子" }, forms, "学"), "学");
});

test("a character without a separate form keeps the glyph on the page", () => {
  assert.equal(regularStageGlyph(traditional, [{ glyph: "子", scripts: [] }], "子"), "子");
});
