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

const { pageNumbers, pinyinLetter } = load("app/knowledge/_library/browse.ts");

test("a reading is filed under its letter, without the tone", () => {
  assert.deepEqual(["ài", "hǎo", "Ōu", "èr", "zǐ"].map(pinyinLetter), ["A", "H", "O", "E", "Z"]);
});

test("long lists keep a short row of page numbers", () => {
  assert.deepEqual(pageNumbers(1, 3), [1, 2, 3]);
  assert.deepEqual(pageNumbers(1, 94), [1, 2, null, 94]);
  assert.deepEqual(pageNumbers(40, 94), [1, null, 39, 40, 41, null, 94]);
});

const library = (client) => load("lib/knowledgeLibrary.ts", {
  "@/app/preview/character-detail-v1/characterOverview": load("app/preview/character-detail-v1/characterOverview.ts"),
  "@/lib/publishedCharacters": {},
  "@/lib/vocabularyDetail": {},
  "@/lib/vocabularySearch": load("lib/vocabularySearch.ts", { "@/lib/learnerLocaleRegistry": {} }),
  "@/lib/supabase/server": { createServerSupabaseClient: () => client },
});

const word = (index) => ({
  public_id: `vocab_${index.toString(16).padStart(64, "0")}`, display_form: "好", pronunciation: "hǎo",
  learner_summary: "Tốt", part_of_speech_code: "adjective", content_locale: "vi",
});
const wordClient = (total, calls = []) => ({
  rpc: async (name, args) => {
    calls.push([name, args.p_offset]);
    const items = Array.from({ length: total }, (_, index) => word(index)).slice(args.p_offset, args.p_offset + args.p_limit);
    return { data: { projection_contract: "K1B_VOCABULARY_PUBLIC_PROJECTION_V1", items } };
  },
});

test("the word list reads every batch and tells a failed read from an empty library", async () => {
  const calls = [];
  assert.equal((await library(wordClient(230, calls)).listWords("vi")).length, 230);
  assert.deepEqual(calls.map(([, offset]) => offset), [0, 100, 200]);
  assert.deepEqual(await library(wordClient(0)).listWords("vi"), []);
  assert.equal(await library({ rpc: async () => ({ data: null, error: { code: "500" } }) }).listWords("vi"), null);
});

test("the character list shows current readings and never guesses a radical from another form", async () => {
  const requested = [];
  const row = {
    character_key: "character_1", primary_glyph: "好", pinyin: ["hào", "hǎo"], primary_form: "form.hao", form: "form.hao",
    radical: { radical_character: "女" }, strokes: 6,
    pinyin_0: "hǎo", status_0: "current", han_viet_0: [{ value: "hảo" }], meaning_0: { vi: "Tốt đẹp", en: "Good" },
    pinyin_1: "hào", status_1: "rare", han_viet_1: [{ value: "hiếu" }], meaning_1: { vi: "Yêu thích", en: "To like" },
  };
  const client = { from: () => ({ select: (columns) => {
    requested.push(...columns.split(","));
    const query = { order: () => query, range: async () => ({ data: [row, { ...row, character_key: "character_2", form: "form.other" }] }) };
    return query;
  } }) };
  const [first, second] = await library(client).listCharacters("vi");
  assert.deepEqual(first, {
    key: "character_1", glyph: "好", pinyin: ["hǎo"], hanViet: ["Hảo"], meanings: ["Tốt đẹp"], radical: "女", strokes: 6,
  });
  assert.equal(second.radical, null);
  assert.equal(second.strokes, null);
  // Lessons are large: a list must not ask for a whole one.
  assert.ok(!requested.some((column) => /(^|:)lesson(->character)?$/u.test(column)));
});
