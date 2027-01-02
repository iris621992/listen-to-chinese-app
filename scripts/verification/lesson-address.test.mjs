import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";
import { lessonPath, readAddress, withAddressQuery, wordPath } from "../../lib/lessonAddress.ts";

const ID = `vocab_${"a1".repeat(32)}`;
const OTHER = `vocab_${"b2".repeat(32)}`;
const word = (publicId, displayForm) => ({ publicId, displayForm });

test("a lesson's address is the word or character, and reads back the same", () => {
  assert.equal(lessonPath("characters", "念"), "/knowledge/characters/%E5%BF%B5");
  const path = wordPath(word(ID, "超市"), [word(ID, "超市"), word(OTHER, "超")]);
  assert.equal(path, `/knowledge/vocabulary/${encodeURIComponent("超市")}`);
  assert.equal(readAddress(path.split("/").at(-1)), "超市");
  assert.equal(readAddress("超市"), "超市");
  assert.equal(readAddress("%E5%BF"), "");
});

test("words written alike keep their own ids in a list", () => {
  const listed = [word(ID, "好学"), word(OTHER, "好学")];
  assert.deepEqual(listed.map((item) => wordPath(item, listed)), [ID, OTHER].map((id) => `/knowledge/vocabulary/${id}`));
});

test("an old address leads on with everything it asked for", () => {
  assert.equal(withAddressQuery("/x", { uiLang: "vi", family: ["a", "b"], q: undefined }), "/x?uiLang=vi&family=a&family=b");
  assert.equal(withAddressQuery("/x", {}), "/x");
});

test("an address names one published word, and says so when several or none are written that way", async () => {
  const compiled = ts.transpileModule(readFileSync(new URL("../../lib/vocabularyAddress.ts", import.meta.url), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const find = async (address, items, error = null) => {
    const module = { exports: {} };
    new Function("require", "exports", compiled)(() => ({
      createServerSupabaseClient: () => ({ rpc: async () => ({ data: items && { items }, error }) }),
    }), module.exports);
    return module.exports.findWordAtAddress(address);
  };
  const row = (public_id, display_form) => ({ public_id, display_form });
  assert.deepEqual(await find("不", [row(ID, "不"), row(OTHER, "不要")]), { status: "FOUND", publicId: ID });
  assert.deepEqual(await find("不", [row(ID, "不"), row(OTHER, "不")]), { status: "SEVERAL" });
  assert.deepEqual(await find("不", [row(OTHER, "不要")]), { status: "NOT_FOUND" });
  assert.deepEqual(await find("不", null, { message: "down" }), { status: "DATABASE_ERROR" });
  assert.deepEqual(await find(ID, null), { status: "FOUND", publicId: ID });
});
