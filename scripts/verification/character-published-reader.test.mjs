import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";

const compiled = ts.transpileModule(readFileSync("lib/publishedCharacters.ts", "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;

test("the public reader fetches only the current publication and discards legacy internal sections", async () => {
  const key = "character_90fa48d8-eab2-4739-ab96-b4cd4dc3cc54";
  const character = { identity: { primary_form_key: "form.qing" } };
  const presentation = { writing_groups: {}, related_markdown: { vi: "Nội dung đã duyệt" } };
  let row = { character_key: key, primary_glyph: "清", revision: 1, lesson: { character, draft_presentation: { ...presentation, learner_review_text: "Ghi chú cũ" },
    sources: [{ title: "Nguồn nội bộ" }], evidence: ["Chứng cứ nội bộ"], relations: [] } };
  let asked = ["character_key", key];
  const calls = [];
  const module = { exports: {} };
  new Function("require", "exports", compiled)(() => ({
    createServerSupabaseClient: () => ({ from: table => {
      calls.push(table);
      return { select: columns => {
        assert.equal(columns, "character_key, primary_glyph, revision, lesson");
        return { eq: (column, value) => {
          assert.deepEqual([column, value], asked);
          const rows = { order: () => rows, limit: () => rows, maybeSingle: async () => ({ data: row }) };
          return rows;
        } };
      } };
    } }),
  }), module.exports);

  assert.equal(await module.exports.readPublishedCharacter("invalid"), null);
  assert.deepEqual(calls, []);
  assert.deepEqual(await module.exports.readPublishedCharacter(key), {
    key, glyph: "清", revision: 1, lesson: { character, relations: [], draft_presentation: presentation },
  });
  assert.deepEqual(calls, ["hanzi_character_current_publications_v2"]);
  asked = ["primary_glyph", "清"];
  assert.equal((await module.exports.readPublishedCharacter("清")).key, key);
  asked = ["character_key", key];
  row = null;
  assert.equal(await module.exports.readPublishedCharacter(key), null);
});
