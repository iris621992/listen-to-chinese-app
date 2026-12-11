import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";

const read = (path) => readFile(path, "utf8");

test("Vocabulary Detail keeps lexical identity above dedicated POS/read navigation without stacked reconciliation CSS", async () => {
  const [pageRoute, view, sticky, styles] = await Promise.all([
    read("app/knowledge/vocabulary/[publicId]/page.tsx"),
    read("app/knowledge/vocabulary/[publicId]/VocabularyDetailView.tsx"),
    read("app/knowledge/vocabulary/[publicId]/VocabularyStickyNav.tsx"),
    read("app/knowledge/vocabulary/[publicId]/VocabularyDetail.module.css"),
  ]);
  const page = `${pageRoute}\n${view}`;

  assert.match(page, /<header id="vocabulary-entry-header"/);
  assert.match(page, /<nav className=\{styles\.sectionNav\}/);
  assert.ok(
    page.indexOf("<header id=\"vocabulary-entry-header\"") < page.indexOf("<nav className={styles.sectionNav}"),
    "POS / reading navigation must follow the lexical header instead of sharing its top row",
  );

  assert.match(sticky, /data-sticky-top-row/);
  assert.match(sticky, /data-sticky-action-slot/);
  assert.match(sticky, /data-sticky-nav/);
  assert.ok(
    sticky.indexOf("data-sticky-top-row") < sticky.indexOf("data-sticky-nav"),
    "sticky identity/action row must precede the dedicated navigation row",
  );

  assert.match(styles, /\.posSummary\s*\{[\s\S]*display:\s*none/);
  assert.match(styles, /\.sectionNav\s*\{[\s\S]*position:\s*static/);
  assert.match(styles, /data-vocabulary-sticky="true"/);
  assert.match(styles, /data-sticky-top-row/);
  assert.match(styles, /data-sticky-action-slot/);
  assert.match(styles, /\.compactNav/);

  assert.doesNotMatch(sticky, /VocabularyDemoFidelity|VocabularyTypographyRuntime|VocabularyVisualReconciliation|VocabularyHeaderNavAuthority/);
  assert.doesNotMatch(sticky, /Tiếng Việt|中文|Lưu|Save/);
  assert.doesNotMatch(page, /saveButton|saved-item|content-toggle/i);
});


test("Demo v8.3.7 preserves in-page POS anchors and authored example content", async () => {
  const [view, styles, rich, richStyles] = await Promise.all([
    read("app/knowledge/vocabulary/[publicId]/VocabularyDetailView.tsx"),
    read("app/knowledge/vocabulary/[publicId]/VocabularyDetail.module.css"),
    read("app/knowledge/vocabulary/[publicId]/VocabularyRichSupport.tsx"),
    read("app/knowledge/vocabulary/[publicId]/VocabularyRichSupport.module.css"),
  ]);
  assert.match(view, /data-demo-v837="true"/u);
  assert.match(view, /className=\{styles\.identityRow\}/u);
  assert.match(view, /className=\{styles\.inlinePinyin\}/u);
  assert.match(view, /className=\{styles\.headerHskChip\}/u);
  assert.match(view, /className=\{styles\.headerSubmeta\}/u);
  assert.match(styles, /\.page\[data-demo-v837="true"\] \.identityRow/u);
  assert.match(styles, /\.page\[data-demo-v837="true"\]:has\(\.compactSticky\[data-active="true"\]\) \.sectionNav/u);
  assert.doesNotMatch(view, /item\.examples\[0\]/u);
  assert.match(rich, /data-vocabulary-module="examples"/u);
  assert.match(rich, /visibleExamples\.map/u);
  assert.match(rich, /aria-expanded=\{examplesExpanded\}/u);
  assert.match(view, /id=\{\x60pos-\$\{pronunciation\.publicId\}-\$\{group\.key\}\x60\}/u);
  assert.match(styles, /data-demo-v837="true"\] \.sectionNav \{[\s\S]*?position: sticky/u);
  assert.match(styles, /\.page\[data-demo-v837="true"\] \.senseIntro \{[\s\S]*?display: block/u);
  assert.match(styles, /\.senseIntro \.meaningExplanation \{[\s\S]*?max-width: none/u);
  assert.doesNotMatch(styles, /\.representativeExample|data-has-representative-example/u);
  assert.match(rich, /data-vocabulary-module="related-words"/u);
  assert.match(rich, /relationType="near_synonym"/u);
  assert.match(rich, /<section className=\{styles\.translationDetails\}/u);
  assert.match(rich, /className=\{styles\.distinctionSummary\}/u);
  assert.match(richStyles, /\.collocationList \{ grid-template-columns: repeat\(3/u);
  assert.doesNotMatch(view, /Wǒ dǒng|不懂就问|hiểu; rành/u);
  assert.match(view, /<LearnerInline text=\{item\.fullExplanation\} \/>/u);
  assert.match(rich, /export function LearnerInline/u);
  const renderer = await read("app/knowledge/vocabulary/[publicId]/VocabularyRichText.tsx");
  assert.match(renderer, /text\.matchAll\(regex\)/u);
  assert.match(rich, /VocabularyRichInline/);
  assert.match(rich, /<LearnerInline text=\{distinction\.sourceUseWhen!\} \/>/u);
  assert.match(rich, /<LearnerInline text=\{collocation\.learnerMeaning\} \/>/u);
});


test("POS groups are visible headings with unchanged canonical RI keys and per-POS display numbering", async () => {
  const [view, css] = await Promise.all([
    read("app/knowledge/vocabulary/[publicId]/VocabularyDetailView.tsx"),
    read("app/knowledge/vocabulary/[publicId]/VocabularyDetail.module.css"),
  ]);
  assert.match(view, /const posGroups = groupByPartOfSpeech\(pronunciation\.readingItems\)/u);
  assert.match(view, /id=\{\x60pos-\$\{pronunciation\.publicId\}-\$\{group\.key\}\x60\}/u);
  assert.match(view, /aria-labelledby=\{learnerPosLabel \? \x60pos-label-\$\{pronunciation\.publicId\}-\$\{group\.key\}\x60 : undefined\}/u);
  assert.match(view, /<h2[\s\S]*?className=\{styles\.posLabel\}[\s\S]*?\{learnerPosLabel\}[\s\S]*?<\/h2>/u);
  assert.match(view, /group\.items\.map\(\(item, itemIndex\) =>/u);
  assert.match(view, /className=\{styles\.senseNum\}>\{itemIndex \+ 1\}/u);
  assert.match(view, /key=\{item\.publicId\}/u);
  assert.match(css, /\.page\[data-demo-v837="true"\] \.posSectionHead \{[\s\S]*?display: flex;[\s\S]*?background:/u);
  assert.match(css, /\.page\[data-demo-v837="true"\] \.posLabel \{[\s\S]*?font-weight:/u);
  assert.doesNotMatch(css, /\.page\[data-demo-v837="true"\] \.sectionTitle,\s*\.page\[data-demo-v837="true"\] \.posSectionHead/u);
});

test("POS anchors clear fixed navigation across desktop, phone, and short landscape", async () => {
  const [view, css, nav] = await Promise.all([
    read("app/knowledge/vocabulary/[publicId]/VocabularyDetailView.tsx"),
    read("app/knowledge/vocabulary/[publicId]/VocabularyDetail.module.css"),
    read("app/knowledge/vocabulary/[publicId]/VocabularyStickyNav.tsx"),
  ]);
  assert.match(view, /anchors\.set\(group\.posCode, \x60#pos-\$\{pronunciationPublicId\}-\$\{group\.key\}\x60\)/u);
  assert.match(view, /href=\{primaryPosAnchors\.get\(code\)\}/u);
  assert.match(css, /\.page\[data-demo-v837="true"\] \.readingSection,\s*\.page\[data-demo-v837="true"\] \.posSection \{[\s\S]*?scroll-margin-top: max\(13\.5rem, var\(--vocabulary-anchor-offset, 0px\)\);/u);
  assert.match(css, /@media \(max-width: 620px\)[\s\S]*?scroll-margin-top: max\(11\.5rem, var\(--vocabulary-anchor-offset, 0px\)\);/u);
  assert.match(css, /@media \(max-width: 900px\) and \(max-height: 520px\) and \(orientation: landscape\) \{[\s\S]*?scroll-margin-top: 5\.5rem;/u);
  assert.match(nav, /document\.getElementById\(item\.href\.slice\(1\)\)/u);
  assert.match(nav, /document\.querySelector\("body > header"\)\?\.getBoundingClientRect\(\)\.bottom/u);
  assert.match(nav, /Math\.ceil\(offset \+ compactHeight \+ 12\)/u);
  assert.match(nav, /card\.style\.setProperty\("--vocabulary-anchor-offset", anchorOffset\)/u);
  assert.match(nav, /Math\.max\(offset \+ 116, \(compact\?\.getBoundingClientRect\(\)\.bottom \?\? 0\) \+ 16\)/u);
});

test("Vocabulary POS/category label compatibility: approved codes render in both navigation modes without invisible links", async () => {
  const [moduleSource, viewSource, stickySource] = await Promise.all([
    read("lib/vocabularyPosLabels.ts"),
    read("app/knowledge/vocabulary/[publicId]/VocabularyDetailView.tsx"),
    read("app/knowledge/vocabulary/[publicId]/VocabularyStickyNav.tsx"),
  ]);
  const transformed = ts.transpileModule(moduleSource, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const module = { exports: {} };
  vm.runInNewContext(transformed, { module, exports: module.exports, Object });
  const { posLabel, VOCABULARY_V5_APPROVED_POS_CODES } = module.exports;
  // Exact display projection of Knowledge Registry PR #130, merged at
  // 9fd44e60b69e3db1bd988461ab1479b5b247a48c.
  const required = [
    ["noun", "名词", "Danh từ", "Noun"],
    ["verb", "动词", "Động từ", "Verb"],
    ["adjective", "形容词", "Tính từ", "Adjective"],
    ["numeral", "数词", "Số từ", "Numeral"],
    ["surname", "姓氏用法", "Họ", "Surname"],
    ["adverb", "副词", "Phó từ", "Adverb"],
    ["pronoun", "代词", "Đại từ", "Pronoun"],
    ["measure_word", "量词", "Lượng từ", "Measure word"],
    ["preposition", "介词", "Giới từ", "Preposition"],
    ["conjunction", "连词", "Liên từ", "Conjunction"],
    ["particle", "助词", "Trợ từ", "Particle"],
    ["modal_particle", "语气词", "Trợ từ ngữ khí", "Modal particle"],
    ["interjection", "叹词", "Thán từ", "Interjection"],
    ["onomatopoeia", "拟声词", "Từ tượng thanh", "Onomatopoeia"],
    ["distinguishing_word", "区别词", "Từ phân biệt", "Distinguishing word"],
    ["affix", "词缀（词的前缀、后缀）", "Phụ tố", "Affix"],
  ];
  assert.deepEqual(Array.from(VOCABULARY_V5_APPROVED_POS_CODES), required.map(([code]) => code),
    "The entire 16-code Knowledge registry is the only authoring authority");
  for (const [code, zh, vi, en] of required) {
    assert.equal(posLabel(code, "zh"), zh);
    assert.equal(posLabel(code, "vi"), vi);
    assert.equal(posLabel(code, "en"), en);
    assert.ok(posLabel(code, "ar"), "untranslated locale must use approved English fallback");
  }
  assert.notEqual(posLabel("particle", "vi"), posLabel("modal_particle", "vi"));
  assert.notEqual(posLabel("adjective", "en"), posLabel("distinguishing_word", "en"));
  assert.equal(posLabel("classifier", "vi"), "Lượng từ (mã cũ)");
  assert.equal(posLabel("proper_noun", "en"), "Proper noun (legacy)");
  assert.equal(posLabel("predicative", "en"), "Predicative (legacy)");
  assert.equal(posLabel("surname", "ar"), "اسم عائلة", "existing Arabic label must remain");
  assert.equal(posLabel("numeral", "ar"), "Numeral", "no fabricated Arabic semantic translation");
  assert.equal(posLabel("unregistered_category", "vi"), "unregistered_category",
    "unknown category remains visibly identifiable; never invent or coerce a POS");
  assert.equal(posLabel("__proto__", "vi"), "__proto__",
    "prototype properties must never masquerade as an approved code");
  assert.equal(posLabel(null, "vi"), null);

  assert.match(viewSource, /import \{ posLabel \} from "@\/lib\/vocabularyPosLabels"/u);
  assert.doesNotMatch(viewSource, /const POS_LABELS\s*:/u);
  assert.doesNotMatch(viewSource, /const posLabel\s*=/u);
  // In-page anchors, sticky nav labels and headings use the identical function.
  assert.match(viewSource, /label: posLabel\(code, interfaceLocaleCode\)/u);
  assert.match(viewSource, /\{posLabel\(code, interfaceLocaleCode\)\}/u);
  assert.match(viewSource, /const learnerPosLabel = posLabel\(/u);
  assert.match(stickySource, /\{item\.label\}/u);
});
