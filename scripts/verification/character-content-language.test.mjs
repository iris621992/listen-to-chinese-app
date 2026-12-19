import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import ts from "typescript";

const require = createRequire(import.meta.url);
function load(path) {
  const { outputText } = ts.transpileModule(readFileSync(path, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  });
  const exports = {};
  new Function("require", "exports", outputText)(id => id.startsWith("@/config/") ? require(`../../${id.slice(2)}`)
    : load(`lib/${id.slice(2)}.ts`), exports);
  return exports;
}
const { resolveCharacterContentLanguage: resolve } = load("lib/characterContentLanguage.ts");

test("the site language decides the learner's side and knowledgeLang only adds Chinese", () => {
  assert.deepEqual(resolve({ uiLang: "vi" }), { user: "vi", active: "vi" });
  assert.deepEqual(resolve({ uiLang: "en" }), { user: "en", active: "en" });
  assert.deepEqual(resolve({ uiLang: "vi", knowledgeLang: "zh" }), { user: "vi", active: "zh" });
  assert.deepEqual(resolve({ uiLang: "en", knowledgeLang: "user" }), { user: "en", active: "en" });
  assert.deepEqual(resolve({ lang: "vi" }), { user: "vi", active: "vi" });
});

test("older contentLang links keep working but never override the site language or a later choice", () => {
  assert.deepEqual(resolve({ contentLang: "vi" }), { user: "vi", active: "vi" });
  assert.deepEqual(resolve({ uiLang: "vi", contentLang: "en" }), { user: "vi", active: "vi" });
  assert.deepEqual(resolve({ uiLang: "vi", contentLang: "zh" }), { user: "vi", active: "zh" });
  assert.deepEqual(resolve({ uiLang: "vi", contentLang: "zh", knowledgeLang: "user" }), { user: "vi", active: "vi" });
});

test("no fixed Vietnamese text is left around the lesson when the site is in English", () => {
  const vietnamese = /[ăâđơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]|Thanh /iu;
  const folder = "app/preview/character-detail-v1";
  const { characterFrameLabels } = load(`${folder}/characterFrameLabels.ts`);
  for (const [key, label] of Object.entries(characterFrameLabels("en"))) assert.doesNotMatch(label, vietnamese, key);
  for (const file of ["CharacterLessonLayout", "CharacterDraftLesson", "CharacterOverviewDraft"]) {
    const source = readFileSync(`${folder}/${file}.tsx`, "utf8")
      .replace(/^  vi: \{.*$/gmu, "").replace(/vi:"[^"]*"/gu, "").replace(/\/iu\.test.*$/gmu, "");
    assert.doesNotMatch(source, vietnamese, file);
  }
});
