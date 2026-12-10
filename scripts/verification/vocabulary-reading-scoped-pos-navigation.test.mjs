import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";

const read = (path) => readFile(path, "utf8");
const helperPath = "lib/vocabularyReadingPosNavigation.ts";
const viewPath = "app/knowledge/vocabulary/[publicId]/VocabularyDetailView.tsx";
const cssPath = "app/knowledge/vocabulary/[publicId]/VocabularyDetail.module.css";

async function loadNavigation() {
  const source = await read(helperPath);
  const transformed = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const module = { exports: {} };
  vm.runInNewContext(transformed, { module, exports: module.exports, Map });
  return module.exports;
}

const readings = [
  {
    publicId: "reading-ba",
    readingItems: [
      { partOfSpeechCode: "modal_particle" },
      { partOfSpeechCode: "modal_particle" },
    ],
  },
  {
    publicId: "reading-ba-third-tone",
    readingItems: [
      { partOfSpeechCode: "noun" },
      { partOfSpeechCode: "verb" },
      { partOfSpeechCode: "noun" },
      { partOfSpeechCode: "onomatopoeia" },
    ],
  },
];

test("multi-pronunciation POS targets preserve exact reading scope and authored RI counts", async () => {
  const { readingPosTargets } = await loadNavigation();
  const neutral = readingPosTargets(readings[0]);
  const third = readingPosTargets(readings[1]);
  assert.equal(neutral.map((item) => item.code).join(","), "modal_particle");
  assert.equal(neutral[0].href, "#pos-reading-ba-modal_particle");
  assert.equal(neutral[0].count, 2);
  assert.equal(third.map((item) => item.code).join(","), "noun,verb,onomatopoeia");
  assert.equal(third[0].href, "#pos-reading-ba-third-tone-noun");
  assert.equal(third[0].count, 2);
  assert.ok(third.every((item) => !item.href.includes("reading-ba-modal_particle")));
});

test("same POS in different readings resolves to different anchor identity", async () => {
  const { readingPosTargets, readingIdForVocabularyHash } = await loadNavigation();
  const both = [
    { publicId: "r1", readingItems: [{ partOfSpeechCode: "noun" }] },
    { publicId: "r2", readingItems: [{ partOfSpeechCode: "noun" }] },
  ];
  assert.equal(readingPosTargets(both[0])[0].href, "#pos-r1-noun");
  assert.equal(readingPosTargets(both[1])[0].href, "#pos-r2-noun");
  assert.equal(readingIdForVocabularyHash(both, "#pos-r1-noun"), "r1");
  assert.equal(readingIdForVocabularyHash(both, "#pos-r2-noun"), "r2");
});

test("reading tabs and deep POS links resolve exactly; unknown targets never select a fabricated category", async () => {
  const { readingPosTargets, readingIdForVocabularyHash } = await loadNavigation();
  assert.equal(readingIdForVocabularyHash(readings, "#reading-reading-ba"), "reading-ba");
  assert.equal(readingIdForVocabularyHash(readings, "#reading-reading-ba-third-tone"), "reading-ba-third-tone");
  assert.equal(readingIdForVocabularyHash(readings, "#pos-reading-ba-third-tone-verb"), "reading-ba-third-tone");
  assert.equal(readingIdForVocabularyHash(readings, "#pos-reading-ba-noun"), null);
  assert.equal(readingIdForVocabularyHash(readings, "#characters"), null);
  assert.equal(readingIdForVocabularyHash(readings, ""), null);
  assert.equal(readingPosTargets({ publicId: "empty", readingItems: [{ partOfSpeechCode: null }] }).length, 0);
});

test("entry-wide fragments keep the selected reading; clearing a fragment restores the default", async () => {
  const { readingIdForVocabularyHash } = await loadNavigation();
  const previous = readings[1].publicId;
  assert.equal(readingIdForVocabularyHash(readings, "#characters", previous), previous);
  assert.equal(readingIdForVocabularyHash(readings, "#pos-reading-ba-noun", previous), previous);
  assert.equal(readingIdForVocabularyHash(readings, "#characters", "another-entry"), null);
  assert.equal(readingIdForVocabularyHash(readings, "", previous), null);
  assert.equal(readingIdForVocabularyHash(readings, "#reading-reading-ba", previous), readings[0].publicId);
});

test("Learner header, section navigation and sticky use active reading POS, not all-entry flattened POS", async () => {
  const [view, sticky, css, header, contentToggle] = await Promise.all([
    read(viewPath),
    read("app/knowledge/vocabulary/[publicId]/VocabularyStickyNav.tsx"),
    read(cssPath),
    read("components/Header.tsx"),
    read("app/knowledge/vocabulary/[publicId]/KnowledgeLanguageToggle.tsx"),
  ]);
  assert.match(view, /const activePosTargets = activeReading\s*\? readingPosTargets\(activeReading\)/);
  assert.match(view, /readingIdForVocabularyHash\(detail\.pronunciations, hash, previous\)/);
  assert.match(view, /activePosTargets\.map\(\(target\) => \(/);
  assert.match(view, /<bdi className=\{styles\.sectionReading\}>\{activeReading\.pronunciation\}<\/bdi>/);
  assert.ok(view.indexOf("styles.readingSelector") < view.indexOf("<nav className={styles.sectionNav}"));
  assert.match(view, /className=\{styles\.posReading\}[\s\S]*?<bdi>\{pronunciation\.pronunciation\}<\/bdi>/);
  assert.match(view, /href=\{target\.href\}/);
  assert.match(view, /pronunciation=\{activeReading\?\.pronunciation/);
  assert.match(view, /data-current=\{activeReading\?\.publicId === pronunciation\.publicId/);
  assert.match(css, /\.hasMultipleReadings:has\(\.posSection:target\) \.readingSection:has\(\.posSection:target\)/);
  assert.match(css, /\.readingButton\[data-current="true"\]/);
  assert.match(view, /data-reading-active=\{pronunciation\.publicId === activeReading\?\.publicId/);
  assert.match(css, /\.readingSection\[data-reading-active="true"\]/);
  assert.match(css, /:global\(html\):has\(\.hasMultipleReadings\)\s*\{\s*scrollbar-gutter: stable/);
  assert.match(sticky, /data-sticky-nav/);
  assert.match(sticky, /kind === "reading" \? activeReadingHref : activeHref/);
  assert.ok(sticky.indexOf('renderLinks(readingLinks, "reading", true)') < sticky.indexOf('renderLinks(sectionLinks, "section", true)'));
  assert.ok(sticky.indexOf('renderLinks(readingLinks, "reading", false)') < sticky.indexOf('renderLinks(sectionLinks, "section", false)'));
  assert.match(sticky, /href === hash[\s\S]*?top <= threshold \+ 16;[\s\S]*?top <= threshold \|\| nearSelectedPos/);
  assert.match(sticky, /<span>\{pronunciation\}<\/span>/);
  assert.match(header, /router\.push\(\x60\$\{destination\}\$\{window\.location\.hash\}\x60, \{ scroll: false \}\)/);
  assert.match(header, /window\.dispatchEvent\(new Event\(VOCABULARY_LOCALE_CHANGE_EVENT\)\)/);
  assert.match(contentToggle, /window\.dispatchEvent\(new Event\(VOCABULARY_LOCALE_CHANGE_EVENT\)\)/);
  assert.match(sticky, /window\.addEventListener\(VOCABULARY_LOCALE_CHANGE_EVENT, rememberPosition\)/);
  assert.match(sticky, /window\.getComputedStyle\(target\)\.scrollMarginTop/);
  assert.match(sticky, /requestAnimationFrame\(restorePosition\)/);
  assert.match(sticky, /window\.scrollBy\(\{ top: rect\.top - top, behavior: "instant" \}\)/);
});
