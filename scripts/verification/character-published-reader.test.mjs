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
  let row = { revision: 1, lesson: { character, draft_presentation: { ...presentation, learner_review_text: "Ghi chú cũ" },
    sources: [{ title: "Nguồn nội bộ" }], evidence: ["Chứng cứ nội bộ"], relations: [] } };
  const calls = [];
  const module = { exports: {} };
  new Function("require", "exports", compiled)(() => ({
    createServerSupabaseClient: () => ({ from: table => {
      calls.push(table);
      return { select: columns => {
        assert.equal(columns, "revision, lesson");
        return { eq: (column, value) => {
          assert.equal(column, "character_key");
          assert.equal(value, key);
          return { maybeSingle: async () => ({ data: row }) };
        } };
      } };
    } }),
  }), module.exports);

  assert.equal(await module.exports.readPublishedCharacter("invalid"), null);
  assert.deepEqual(calls, []);
  assert.deepEqual(await module.exports.readPublishedCharacter(key), {
    revision: 1, lesson: { character, relations: [], draft_presentation: presentation },
  });
  assert.deepEqual(calls, ["hanzi_character_current_publications_v2"]);
  row = null;
  assert.equal(await module.exports.readPublishedCharacter(key), null);
});
