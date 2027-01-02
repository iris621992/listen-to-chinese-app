import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";
import * as lessonAddress from "../../lib/lessonAddress.ts";

const compiled = ts.transpileModule(readFileSync("lib/characterVocabularyLinks.ts", "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
const id = digit => `vocab_${String(digit).repeat(64)}`;
const entry = (digit, display_form, pronunciation) => ({ public_id: id(digit), display_form, pronunciation });
const word = (lookup_text, pinyin, family = "vocabulary") =>
  ({ target_ref: { target_descriptor: { family, lookup_text, pinyin } } });

// `respond` plays the public search: (text, offset) => items, or throws.
async function links(relations, respond, options = {}) {
  const calls = [];
  const module = { exports: {} };
  new Function("require", "exports", compiled)((name) => name === "@/lib/lessonAddress" ? lessonAddress : ({
    createServerSupabaseClient: () => ({ rpc: (name, args) => {
      assert.equal(name, "get_public_vocabulary_entries");
      assert.equal(args.p_search_scope, "written");
      calls.push([args.p_query, args.p_offset]);
      return { abortSignal: async () => respond(args.p_query, args.p_offset) };
    } }),
  }), module.exports);
  return { calls, links: await module.exports.loadCharacterVocabularyLinks({ glyphs: ["清"], relations, locale: "vi", ...options }) };
}
const found = items => ({ data: { items }, error: null });

test("published words link, unpublished words stay plain, and one search covers the character", async () => {
  const result = await links([word("清水"), word("清楚"), word("清水"), word("感情"), word("请", "qǐng", "character")],
    text => found(text === "清" ? [entry(1, "清楚", "qīngchu"), entry(2, "清楚明白", "x")] : [entry(3, "感情", "gǎnqíng")]),
    { query: { uiLang: "vi" } });
  assert.deepEqual(result.links, {
    清楚: `/knowledge/vocabulary/${encodeURIComponent("清楚")}?uiLang=vi`, 感情: `/knowledge/vocabulary/${encodeURIComponent("感情")}?uiLang=vi`,
  });
  assert.deepEqual(result.calls, [["清", 0], ["感情", 0]]);
});

test("same-form entries link only when the pinyin singles one out", async () => {
  const twins = () => found([entry(1, "清楚", "qīng chu"), entry(2, "清楚", "qīngchǔ")]);
  assert.deepEqual((await links([word("清楚", "qīngchu")], twins)).links, { 清楚: `/knowledge/vocabulary/${id(1)}` });
  assert.deepEqual((await links([word("清楚")], twins)).links, {});
});

test("a failed search or malformed identity never breaks the lesson", async () => {
  assert.deepEqual((await links([word("清楚")], () => ({ data: null, error: { message: "down" } }))).links, {});
  assert.deepEqual((await links([word("清楚")], () => { throw new Error("timeout"); })).links, {});
  assert.deepEqual((await links([word("清楚")], () => found([{ public_id: "../x", display_form: "清楚" }]))).links, {});
  assert.deepEqual((await links([], () => { throw new Error("unused"); })).calls, []);
});

test("further pages are read while a page is full, up to a limit", async () => {
  const full = Array.from({ length: 100 }, () => entry(9, "清茶", "qīngchá"));
  const result = await links([word("清楚")], (_, offset) => found(offset === 100 ? [entry(1, "清楚", "qīngchu")] : full));
  assert.deepEqual(result.calls, [["清", 0], ["清", 100]]);
  assert.ok(result.links.清楚);
  assert.equal((await links([word("清楚")], () => found(full))).calls.length, 3);
});

test("a word authored with two readings links each reading to its own entry", async () => {
  const both = [word("好学", "hǎo xué"), word("好学", "hàoxué")];
  const options = { glyphs: ["好"] };
  assert.deepEqual((await links(both, () => found([entry(1, "好学", "hǎoxué"), entry(2, "好学", "hàoxué")]), options)).links, {
    "好学 hǎo xué": `/knowledge/vocabulary/${id(1)}`, "好学 hàoxué": `/knowledge/vocabulary/${id(2)}`,
  });
  // Only one of the two is published: the other stays plain text instead of borrowing the link.
  assert.deepEqual((await links(both, () => found([entry(2, "好学", "hàoxué")]), options)).links, {
    "好学 hàoxué": `/knowledge/vocabulary/${encodeURIComponent("好学")}`,
  });
});
