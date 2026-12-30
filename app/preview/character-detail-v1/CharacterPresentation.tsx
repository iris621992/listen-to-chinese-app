import type { ReactNode } from "react";
import CharacterGlyphArt from "./CharacterGlyphArt";
import { historicalStages } from "./historicalStage";
import { regularStageGlyph } from "./regularStageGlyph";
import { CharacterMarkdown, CharacterMarkdownInline } from "./CharacterLearnerReview";
import type { OverviewLocale } from "./characterOverview";
import { ReadingCards, ReadingComparisonBlock, ReadingLabel, ReadingTabs } from "./CharacterReadings";
import type { ReadingComparison, ReadingGroup } from "./readingGroups";
import { buildMeaningTrees, leafCount, type MeaningNode } from "./meaningTree";
import styles from "./CharacterPresentation.module.css";

type Row = Record<string, unknown>;
const object = (value: unknown): Row =>
  value && typeof value === "object" && !Array.isArray(value) ? value as Row : {};
const rows = (value: unknown) => Array.isArray(value) ? value.map(object) : [];
const string = (value: unknown) => typeof value === "string" ? value.trim() : "";

// The five main stroke features of GF 0023-2020 (通用规范汉字笔顺规范), code system "gf0023".
// Codes are fixed by the Knowledge contract. Specific names (提, 横折钩...) come from stroke_name.
export const GF0023_STROKES: Record<string, { zh: string; vi: string; en: string }> = {
  "1": { zh: "横", vi: "Ngang", en: "Horizontal" },
  "2": { zh: "竖", vi: "Sổ", en: "Vertical" },
  "3": { zh: "撇", vi: "Phẩy", en: "Left-falling" },
  "4": { zh: "点", vi: "Chấm", en: "Dot" },
  "5": { zh: "折", vi: "Gập", en: "Turning" },
};
// Superseded eight-code table, still read so lessons published before the switch display correctly.
const YUN8_TO_GF0023: Record<string, string> = { "1": "1", "2": "2", "3": "4", "4": "1", "5": "3", "6": "4", "7": "2", "8": "5" };
const strokeSystem = (writing: Row) => string(writing.stroke_code_system);
const toGf0023 = (code: string, system: string) =>
  system === "gf0023" && /^[1-5]+$/u.test(code) ? code
    : system === "yun8" && /^[1-8]+$/u.test(code) ? [...code].map(stroke => YUN8_TO_GF0023[stroke]).join("") : "";
/** The form's stroke order as GF 0023-2020 codes, or "" when it is missing or not in a known code system. */
export const gf0023StrokeOrder = (writing: Row, code: string) => toGf0023(code, strokeSystem(writing));
/** Structured stroke rows with stroke_code expressed as GF 0023-2020 codes. */
export const gf0023StrokeRows = (writing: Row, strokeRows: Row[]) =>
  strokeRows.map(row => ({ ...row, stroke_code: toGf0023(string(row.stroke_code), strokeSystem(writing)) }));

const text = (value: unknown, locale: OverviewLocale) => {
  const row = object(value);
  return locale === "zh" ? string(row.canonical_zh) : string(object(row.localizations)[locale]);
};

const copy = {
  vi: { strokes: "nét", meaningHint: "Gợi nghĩa", soundHint: "Gợi âm", role: "Vai trò", example: "Ví dụ", order: "Thứ tự", shape: "Nét", name: "Tên nét", description: "Vị trí và hướng viết" },
  zh: { strokes: "画", meaningHint: "表意", soundHint: "表音", role: "作用", example: "例", order: "顺序", shape: "笔画", name: "笔画名称", description: "书写位置与方向" },
  en: { strokes: "strokes", meaningHint: "Meaning cue", soundHint: "Sound cue", role: "Role", example: "Example", order: "Order", shape: "Stroke", name: "Stroke name", description: "Position and direction" },
};
const roleLabel = (type: string, locale: OverviewLocale) =>
  type === "semantic_support" ? copy[locale].meaningHint : type === "phonetic_support" ? copy[locale].soundHint
    : type === "semantic_phonetic_combined" ? `${copy[locale].meaningHint} · ${copy[locale].soundHint}` : "";

// `labels` is the page language for headings and badges; `locale` picks the authored content.
export function ComponentCards({ components, locale, labels = locale }: { components: Row[]; locale: OverviewLocale; labels?: OverviewLocale }) {
  const cards = components.filter(component => string(component.glyph));
  if (!cards.length) return null;
  const ui = copy[labels];
  return (
    <div className={styles.cards}>
      {cards.map((component, index) => {
        const name = componentName(component, locale);
        const tone = index % 2 ? styles.tone2 : styles.tone1;
        return (
          <section key={index} className={styles.card}>
              <strong lang="zh" className={`${styles.glyph} ${tone}`}>{string(component.glyph)}</strong>
            <div className={styles.cardBody}><b><span lang="zh">{string(component.glyph)}</span>{name ? ` — ${name}` : ""}</b>
            {rows(component.functional_analyses).map((analysis, analysisIndex) => {
              const label = roleLabel(string(analysis.analysis_type), labels);
              const [lead, ...rest] = text(analysis, locale).split(/\n\s*\n/u);
              const examples = rows(analysis.examples);
              return (
                <div key={analysisIndex} className={styles.analysis}>
                  {label && <span className={`${styles.badge} ${tone}`} lang={labels}>{label}</span>}
                  {lead && <p><CharacterMarkdownInline text={lead} /></p>}
                  {examples.length > 0 && <ul className={styles.examples} aria-label={ui.example}>
                    {examples.map((example, exampleIndex) => {
                      const from = object(example.from);
                      const to = object(example.to);
                      const note = text(example.note, locale);
                      return <li key={exampleIndex}>
                        <span className={styles.examplePair}>
                          <b lang="zh">{string(from.text)}{string(from.pinyin) && <small>{string(from.pinyin)}</small>}</b>
                          <span aria-hidden="true" className={styles.arrow}>→</span>
                          <span lang="zh" className={styles.exampleTo}>{string(to.text)}{string(to.pinyin) && <small>{string(to.pinyin)}</small>}</span>
                        </span>
                        {note && <em><CharacterMarkdownInline text={note} /></em>}
                      </li>;
                    })}
                  </ul>}
                  {rest.map((paragraph, index) => <p key={index}><CharacterMarkdownInline text={paragraph} /></p>)}
                </div>
              );
            })}
            </div>
          </section>
        );
      })}
    </div>
  );
}

const STROKE_SHAPES: Record<string, string> = { "1": "一", "2": "丨", "3": "丿", "4": "丶" };
const NAMED_SHAPES: Record<string, string> = {
  横: "一", 竖: "丨", 点: "丶", 提: "㇀", 撇: "丿", 捺: "㇏", 竖钩: "亅", 横折: "𠃍", 横折钩: "𠃌", 横撇: "㇇", 竖折: "𠃊", 横钩: "乛",
  // Unicode CJK Strokes block (U+31C0–U+31E3), by GF 0023 stroke name.
  弯钩: "㇁", 斜钩: "㇂", 卧钩: "㇃", 竖弯: "㇄", 横折折: "㇅", 横折弯钩: "㇈", 竖折折钩: "㇉", 横折提: "㇊", 横折折撇: "㇋",
  横撇弯钩: "㇌", 横折弯: "㇍", 横折折折: "㇎", 竖撇: "㇓", 竖提: "㇙", 撇点: "㇛", 撇折: "㇜", 竖折折: "㇞", 竖弯钩: "㇟",
  横斜钩: "㇠", 横折折折钩: "㇡", 撇钩: "㇢",
};
// A turning stroke has many shapes, so it is drawn only when its exact name is known.
const strokeShape = (zhName: string, code: string) => zhName ? NAMED_SHAPES[zhName] ?? "" : STROKE_SHAPES[code] ?? "";
const strokeName = (name: string, zhName: string, locale: OverviewLocale) =>
  locale === "zh" || !zhName || name.includes(zhName) ? name : `${name} (${zhName})`;

export function StrokeTable({ code, strokeRows, locale, labels = locale }: { code: string; strokeRows: Row[]; locale: OverviewLocale; labels?: OverviewLocale }) {
  const ui = copy[labels];
  const lines = strokeRows.length
    ? strokeRows.map((row, index) => ({
      order: typeof row.order === "number" ? row.order : index + 1,
      shape: strokeShape(text(row.stroke_name, "zh"), string(row.stroke_code)),
      name: strokeName(text(row.stroke_name, locale) || GF0023_STROKES[string(row.stroke_code)]?.[locale] || "",
        text(row.stroke_name, "zh") || GF0023_STROKES[string(row.stroke_code)]?.zh || "", locale),
      description: text(row.description, locale),
    }))
    : [...code].map((stroke, index) => ({
      order: index + 1, shape: strokeShape("", stroke), description: "",
      name: strokeName(GF0023_STROKES[stroke]?.[locale] ?? "", GF0023_STROKES[stroke]?.zh ?? "", locale),
    }));
  if (!lines.length) return null;
  const withDescription = lines.some(line => line.description);
  return (
    <div className="character-content-table">
      <table>
        <thead lang={labels}><tr><th scope="col">{ui.order}</th><th scope="col">{ui.shape}</th><th scope="col">{ui.name}</th>
          {withDescription && <th scope="col">{ui.description}</th>}</tr></thead>
        <tbody>{lines.map(line => <tr key={line.order}>
          <td>{line.order}</td><td lang="zh">{line.shape}</td><td>{line.name}</td>
          {withDescription && <td><CharacterMarkdownInline text={line.description} /></td>}</tr>)}</tbody>
      </table>
    </div>
  );
}

const copy2 = {
  vi: { character: "Chữ", feature: "Điểm phân biệt", words: "Từ ví dụ", meaning: "Ý nghĩa", representative: "Từ tiêu biểu", gloss: "Nghĩa khái quát", byReading: "Ý nghĩa theo từng âm", center: "Nghĩa trung tâm", memory: "Sơ đồ chỉ để dễ nhớ, không phải trình tự lịch sử.", chronology: "Sơ đồ theo trình tự lịch sử có chứng cứ.", phrase: "Cụm từ hoặc ví dụ", formula: "Công thức cấu tạo" },
  zh: { character: "字", feature: "区别", words: "例词", meaning: "意义类别", representative: "代表词语", gloss: "简明说明", byReading: "各读音的意义", center: "核心义", memory: "此图仅为帮助记忆，并非历史顺序。", chronology: "此图依据可考的历史顺序。", phrase: "组合或用例", formula: "构形公式" },
  en: { character: "Character", feature: "How to tell apart", words: "Example words", meaning: "What it conveys", representative: "Representative words", gloss: "Brief meaning", byReading: "Meanings by Reading", center: "Core meaning", memory: "A memory aid only, not a historical order.", chronology: "Follows a documented historical order.", phrase: "Phrases and uses", formula: "Formula" },
};

const positionLabel: Record<string, Record<OverviewLocale, string>> = {
  left: { vi: "Thành phần bên trái", zh: "左侧部件", en: "Left component" },
  right: { vi: "Thành phần bên phải", zh: "右侧部件", en: "Right component" },
  top: { vi: "Thành phần phía trên", zh: "上方部件", en: "Top component" },
  bottom: { vi: "Thành phần phía dưới", zh: "下方部件", en: "Bottom component" },
  inside: { vi: "Thành phần bên trong", zh: "内部部件", en: "Inner component" },
  outside: { vi: "Thành phần bên ngoài", zh: "外部部件", en: "Outer component" },
};

// Formula card: the character, "=", then one tile per component with its stroke count and name.
// display_name may already start with the glyph ("董 — Đổng", Extension v2.1); never print the glyph twice.
function componentName(component: Row, locale: OverviewLocale) {
  const glyph = string(component.glyph);
  const name = text(component.display_name, locale);
  // "女字旁" is a name of its own: the glyph is dropped only where a dash sets it apart.
  const rest = glyph && name.startsWith(glyph) ? name.slice(glyph.length) : null;
  if (rest === "") return "";
  return /^\s*[—–-]/u.test(rest ?? "") ? rest!.replace(/^\s*[—–-]\s*/u, "") : name;
}

// Every tile has the same size and the same layout: glyph, then stroke count.
export function FormulaCard({ glyph, components, strokeCount, locale, labels = locale }: {
  glyph: string; components: Row[]; strokeCount?: number | null; locale: OverviewLocale; labels?: OverviewLocale;
}) {
  const parts = components.filter(component => string(component.glyph));
  if (!glyph || parts.length < 2) return null;
  const ui = copy[labels];
  return (
    <div className={styles.formulaCard} lang="zh" role="group" aria-label={copy2[labels].formula}>
      <div className={styles.formulaRow}>
        <div className={`${styles.tile} ${styles.resultTile}`}>
          <b>{glyph}</b>
          {typeof strokeCount === "number" && <small lang={labels}>{strokeCount} {ui.strokes}</small>}
        </div>
        {parts.map((part, index) => {
          const name = componentName(part, locale);
          const caption = positionLabel[string(part.position)]?.[labels];
          return (
            <span key={index} className={styles.formulaPart}>
              <span aria-hidden="true" className={styles.operator}>{index === 0 ? "=" : "+"}</span>
              <span className={styles.formulaColumn}>
                <span className={`${styles.tile} ${index % 2 ? styles.tone2 : styles.tone1}`}>
                  <b>{string(part.glyph)}</b>
                  {typeof part.stroke_count === "number" && <small lang={labels}>{part.stroke_count} {ui.strokes}</small>}
                </span>
                <span className={styles.formulaLabel} lang={locale}>
                  <strong><span lang="zh">{string(part.glyph)}</span>{name ? ` — ${name}` : ""}</strong>
                  {caption && <small lang={labels}>{caption}</small>}
                </span>
              </span>
            </span>
          );
        })}
      </div>
    </div>
  );
}

// A word is a link only when its Vocabulary page is known; otherwise plain text.
// Words written alike but read differently (好学 hǎo xué / hàoxué) are keyed by word and pinyin.
export type VocabularyLinks = Record<string, string>;

// lookup_text holds the written form only (Extension v2.1). Older drafts wrote "懂得 dǒngde": keep the
// Chinese part as the word and read the rest as pinyin.
const LEGACY_LOOKUP = /^(\S+)\s+(\S*[A-Za-zÀ-ɏ]\S*)$/u;

export function wordOf(relation: Row | undefined) {
  const lookup = string(object(object(relation?.target_ref).target_descriptor).lookup_text);
  return lookup.match(LEGACY_LOOKUP)?.[1] ?? lookup;
}

function Word({ text, pinyin, links }: { text: string; pinyin?: string; links?: VocabularyLinks }) {
  const href = links?.[`${text} ${pinyin}`] ?? links?.[text];
  return href ? <a lang="zh" href={href}>{text}</a> : <span lang="zh">{text}</span>;
}

type Example = { word: string; gloss: string; pinyin?: string };

// Look-alike rows show contrast.example_words as plain text (Extension v2.1). example_relation_refs is
// still read for older drafts.
export function confusableLines(relations: Row[], locale: OverviewLocale) {
  const byKey = new Map(relations.map(relation => [string(relation.relation_key), relation]));
  return relations.filter(relation => relation.contrast).map(relation => {
    const contrast = object(relation.contrast);
    const words: Example[] = (Array.isArray(contrast.example_words) ? contrast.example_words : []).map(object)
      .map(word => ({ word: string(word.text), pinyin: string(word.pinyin), gloss: text(word.gloss, locale) }));
    const linked: Example[] = (Array.isArray(contrast.example_relation_refs) ? contrast.example_relation_refs : [])
      .map(key => byKey.get(string(key))).filter((example): example is Row => Boolean(example && wordOf(example)))
      .map(example => ({ word: wordOf(example), pinyin: pinyinOf(example), gloss: text(example.relation_note, locale) }));
    return {
      glyph: wordOf(relation), pinyin: pinyinOf(relation),
      feature: text(contrast.distinguishing_feature, locale),
      examples: [...words, ...linked].filter(example => example.word),
    };
  }).filter(line => line.glyph && line.feature);
}

// Older drafts wrote the example after the feature ("… · 子女 (con cái)"). The word has its own column,
// so that ending is dropped, but only when it starts with a word the target row already shows.
function withoutExample(feature: string, examples: Example[]) {
  const cut = feature.lastIndexOf(" · ");
  return cut > 0 && examples.some(example => feature.slice(cut + 3).startsWith(example.word))
    ? feature.slice(0, cut).trim() : feature;
}

// The target row comes first. Its feature is the component formula, or the authored recognition note
// when the character has no parts to list; a formula is never inferred. Its word is
// target_example_relation_refs, else the first representative word.
export function ConfusableTable({ glyph, pinyin, components, relations, targetFeature = "", targetExampleRefs = [], locale, labels = locale, links }: {
  glyph: string; pinyin: string; components: Row[]; relations: Row[]; targetFeature?: string; targetExampleRefs?: unknown[];
  locale: OverviewLocale; labels?: OverviewLocale; links?: VocabularyLinks;
}) {
  const byKey = new Map(relations.map(relation => [string(relation.relation_key), relation]));
  const lines = confusableLines(relations, locale);
  if (!lines.length) return null;
  const ui = copy2[labels];
  const showPinyin = lines.some(line => line.pinyin);
  // The target row shows the same "word — meaning" shape as the look-alike rows.
  const asExample = (relation: Row | undefined): Example => ({ word: wordOf(relation), pinyin: relation && pinyinOf(relation), gloss: text(relation?.relation_note, locale) });
  const chosen = targetExampleRefs.map(key => asExample(byKey.get(string(key)))).filter(example => example.word);
  const ownWords = (chosen.length ? chosen
    : [asExample(relations.find(relation => relation.relation_type === "representative_vocabulary"))]).filter(example => example.word);
  return (
    <div className="character-content-table">
      <table>
        <thead lang={labels}><tr><th scope="col">{ui.character}</th>{showPinyin && <th scope="col">Pinyin</th>}<th scope="col">{ui.feature}</th><th scope="col">{ui.words}</th></tr></thead>
        <tbody>
          <tr><th scope="row" lang="zh">{glyph}</th>{showPinyin && <td className="character-pinyin">{pinyin}</td>}
            {components.length > 1 ? <td lang="zh">{components.map(component => string(component.glyph)).join(" + ")}</td>
              : <td><CharacterMarkdownInline text={withoutExample(targetFeature, ownWords) || "—"} /></td>}
            <td><Examples examples={ownWords} links={links} /></td></tr>
          {lines.map((line, index) => <tr key={index}>
          <th scope="row" lang="zh">{line.glyph}</th>{showPinyin && <td className="character-pinyin">{line.pinyin}</td>}
          <td><CharacterMarkdownInline text={line.feature} /></td>
          <td><Examples examples={line.examples} links={links} /></td>
        </tr>)}</tbody>
      </table>
    </div>
  );
}

function Examples({ examples, links }: { examples: Example[]; links?: VocabularyLinks }) {
  return <>{examples.map((example, index) => <span key={index}>
    {index > 0 && " · "}<Word text={example.word} pinyin={example.pinyin} links={links} />
    {example.gloss && example.gloss !== example.word && <> — {example.gloss}</>}</span>)}</>;
}

// More end branches than this do not fit side by side in the lesson column; the tree then stays an indented list.
const MAX_WIDE_LEAVES = 6;

// Meaning-extension diagram: a centre meaning and its branches, from structured keys only.
// Items whose centre is a branch of another item are drawn as deeper levels of that item's diagram.
export function MeaningDiagram({ development, orientations, relations, groups = [], locale, labels = locale, links }: {
  groups?: readonly ReadingGroup[]; development: Row[]; orientations: Row[]; relations: Row[]; locale: OverviewLocale; labels?: OverviewLocale; links?: VocabularyLinks;
}) {
  const orientationByKey = new Map(orientations.map(item => [string(item.orientation_key), item]));
  const relationByKey = new Map(relations.map(relation => [string(relation.relation_key), relation]));
  const ui = copy2[labels];
  const trees = buildMeaningTrees(development, new Set(orientationByKey.keys()));
  if (!trees.length) return null;
  const wordsOf = (orientation: Row) => (Array.isArray(orientation.representative_relation_refs) ? orientation.representative_relation_refs : [])
    .flatMap(key => spokenWord(relationByKey.get(string(key))));
  const meaning = (key: string) => {
    const orientation = orientationByKey.get(key)!;
    return <><strong><CharacterMarkdownInline text={text(orientation, locale)} /></strong>
      <Words words={wordsOf(orientation)} links={links} separator=" · " /></>;
  };
  const treeNode = (node: MeaningNode, index = 0) => <li key={index}>
    <div className={styles.treeNode}>{meaning(node.key)}</div>
    {node.children.length > 0 && <ul>{node.children.map(treeNode)}</ul>}
  </li>;
  return <>{trees.map(({ root, items }, index) => {
    const reading = groups.findIndex(group => group.orientations.some(item => string(item.orientation_key) === root.key));
    const nested = root.children.some(child => child.children.length > 0);
    return (
      <figure key={index} className={styles.diagram}>
        {reading >= 0 && <ReadingLabel index={reading} pinyin={groups[reading].pinyin} />}
        {nested ? <ul className={`${styles.tree} ${leafCount(root) <= MAX_WIDE_LEAVES ? styles.treeWide : ""}`}>{treeNode(root)}</ul> : <>
          <div className={styles.center}>{meaning(root.key)}</div>
          <div aria-hidden="true" className={styles.down}>↓</div>
          <ul className={styles.branches}>{root.children.map((branch, branchIndex) => <li key={branchIndex}>{meaning(branch.key)}</li>)}</ul>
        </>}
        {!items.some(item => text(item, locale)) && <figcaption>
          {items.every(item => string(item.order_basis) === "documented_chronology") ? ui.chronology : ui.memory}</figcaption>}
      </figure>
    );
  })}</>;
}

function Words({ words, links, separator }: { words: SpokenWord[]; links?: VocabularyLinks; separator: string }) {
  return words.length > 0 && <small lang="zh">{words.map((word, index) => <span key={index}>
    {index > 0 && separator}<Word text={word.word} pinyin={word.pinyin} links={links} /></span>)}</small>;
}

export const pinyinOf = (relation: Row) => {
  const descriptor = object(object(relation.target_ref).target_descriptor);
  return string(descriptor.pinyin) || string(string(descriptor.lookup_text).match(LEGACY_LOOKUP)?.[2]);
};
type SpokenWord = { word: string; pinyin: string };
const spokenWord = (relation: Row | undefined): SpokenWord[] =>
  relation && wordOf(relation) ? [{ word: wordOf(relation), pinyin: pinyinOf(relation) }] : [];
const refsOf = (orientation: Row) => Array.isArray(orientation.representative_relation_refs)
  ? orientation.representative_relation_refs : [];

// Meaning overview: plain paragraphs, with the directions that have words gathered in one table.
export function MeaningOverview({ orientations, relations, locale, labels = locale, links }: {
  orientations: Row[]; relations: Row[]; locale: OverviewLocale; labels?: OverviewLocale; links?: VocabularyLinks;
}) {
  const items = meaningRows(orientations, relations, locale);
  const first = items.findIndex(item => item.words.length);
  return <>{items.map((item, index) => !item.words.length ? <CharacterMarkdown key={index} markdown={item.body} />
    : index === first && <MeaningTable key={index} rows={items.filter(row => row.words.length)} labels={labels} links={links} />)}</>;
}

type MeaningRow = { body: string; words: SpokenWord[] };
function meaningRows(orientations: Row[], relations: Row[], locale: OverviewLocale): MeaningRow[] {
  const byKey = new Map(relations.map(relation => [string(relation.relation_key), relation]));
  return orientations.map(item => ({
    body: text(item, locale), words: refsOf(item).flatMap(key => spokenWord(byKey.get(string(key)))),
  })).filter(item => item.body);
}

function MeaningTable({ rows, labels, links }: { rows: MeaningRow[]; labels: OverviewLocale; links?: VocabularyLinks }) {
  const ui = copy2[labels];
  return <div className="character-content-table"><table>
    <thead lang={labels}><tr><th scope="col">{ui.meaning}</th><th scope="col">{ui.representative}</th></tr></thead>
    <tbody>{rows.map((row, rowIndex) => <tr key={rowIndex}>
      <td><CharacterMarkdownInline text={row.body} /></td>
      <td lang="zh">{row.words.map((word, wordIndex) => <span key={wordIndex} className={styles.tableWord}>
        <Word text={word.word} pinyin={word.pinyin} links={links} />{wordIndex < row.words.length - 1 && "、"}</span>)}</td></tr>)}</tbody>
  </table></div>;
}

// The first paragraph of a reading's notes sums it up on its card. Whatever follows, or a note that opens
// with a heading, list or table, needs the full width of the page.
function splitLead(notes: string[]) {
  const [first = "", ...others] = notes;
  const [lead, ...rest] = first.trim().split(/\n\s*\n/u);
  if (/^\s*(?:[-*]\s|[|#]|\d+\.\s)/mu.test(lead)) return { lead: "", rest: notes };
  return { lead, rest: [rest.join("\n\n"), ...others].filter(Boolean) };
}

// A character with several readings: a short card per reading, then the meanings and notes of one reading at a time.
export function ReadingOverview({ groups, comparison, relations, locale, labels = locale, links }: {
  groups: readonly ReadingGroup[]; comparison: ReadingComparison; relations: Row[];
  locale: OverviewLocale; labels?: OverviewLocale; links?: VocabularyLinks;
}) {
  const ui = copy2[labels];
  const readings = groups.map((group, index) => {
    const meanings = meaningRows(group.orientations, relations, locale);
    const rows = meanings.filter(row => row.words.length);
    const own = rows.flatMap(row => row.words.slice(0, 1).map(item => item.word));
    const listed = relations.filter(relation => group.words.has(string(relation.relation_key))).map(wordOf);
    return { index, pinyin: group.pinyin, rows, words: [...new Set([...own, ...listed])].filter(Boolean).slice(0, 3),
      ...splitLead(meanings.filter(row => !row.words.length).map(row => row.body)) };
  });
  const tabs = readings.filter(reading => reading.rows.length || reading.rest.length).map(({ index, pinyin, rows, rest }) => ({
    index, pinyin, content: <>
      {rows.length > 0 && <MeaningTable rows={rows} labels={labels} links={links} />}
      {rest.map((note, line) => <CharacterMarkdown key={line} markdown={note} />)}
    </>,
  }));
  return <>
    <ReadingCards groups={groups} locale={locale} labels={labels}
      words={readings.map(reading => reading.words)} leads={readings.map(reading => reading.lead)} />
    <ReadingComparisonBlock comparison={comparison} labels={labels} />
    {tabs.length > 0 && <ReadingTabs heading={<h3 lang={labels}>{ui.byReading}</h3>} label={ui.byReading} tabs={tabs} />}
  </>;
}

export const representativeWords = (relations: Row[], locale: OverviewLocale) => relations
  .filter(relation => relation.relation_type === "representative_vocabulary" && wordOf(relation))
  .map(relation => ({ key: string(relation.relation_key), word: wordOf(relation), pinyin: pinyinOf(relation), gloss: text(relation.relation_note, locale) }))
  .filter(item => item.gloss);

/** Phrases kept apart from the representative words: the same note on several phrases makes one row. */
export function phraseRows(relations: Row[], locale: OverviewLocale) {
  const found: { keys: string[]; phrases: SpokenWord[]; gloss: string }[] = [];
  for (const relation of relations) {
    const note = relation.relation_type === "lexical_participation" ? text(relation.relation_note, locale) : "";
    if (!note || !wordOf(relation)) continue;
    const row = found.find(item => item.gloss === note) ?? { keys: [], phrases: [], gloss: note };
    if (!row.keys.length) found.push(row);
    row.keys.push(string(relation.relation_key));
    row.phrases.push(...spokenWord(relation));
  }
  // Some notes open with the very phrases of their row ("身体好、精神好: …"); the first column already shows them.
  return found.map(row => {
    const [opening, ...rest] = row.gloss.split(/[:：]\s*/u);
    const repeated = rest.length > 0 && opening.replace(/\s/gu, "") === row.phrases.map(phrase => phrase.word).join("、");
    return { ...row, gloss: repeated ? row.gloss.slice(row.gloss.search(/[:：]/u) + 1).trim() || row.gloss : row.gloss };
  });
}

export function WordTable({ heading, words, phrases = [], groups = [], locale, labels = locale, links }: {
  heading?: ReactNode; words: ReturnType<typeof representativeWords>; phrases?: ReturnType<typeof phraseRows>;
  groups?: readonly ReadingGroup[]; locale: OverviewLocale; labels?: OverviewLocale; links?: VocabularyLinks;
}) {
  const ui = copy2[labels];
  const showPinyin = words.some(item => item.pinyin);
  const table = (rows: typeof words, uses: typeof phrases) => <>
    {rows.length > 0 && <div className="character-content-table"><table>
      <thead lang={labels}><tr><th scope="col">{ui.representative}</th>{showPinyin && <th scope="col">Pinyin</th>}<th scope="col">{ui.gloss}</th></tr></thead>
      <tbody>{rows.map(({ word, pinyin, gloss }, index) => <tr key={index}><td><Word text={word} pinyin={pinyin} links={links} /></td>
        {showPinyin && <td className="character-pinyin">{pinyin}</td>}
        <td><CharacterMarkdownInline text={gloss} /></td></tr>)}</tbody>
    </table></div>}
    {uses.length > 0 && <div className="character-content-table"><table>
      <thead lang={labels}><tr><th scope="col">{ui.phrase}</th><th scope="col">{ui.meaning}</th></tr></thead>
      <tbody>{uses.map((row, index) => <tr key={index}>
        <td>{row.phrases.map((phrase, place) => <div key={place}><Word text={phrase.word} pinyin={phrase.pinyin} links={links} />
          {phrase.pinyin && <> <span className="character-pinyin">{phrase.pinyin}</span></>}</div>)}</td>
        <td><CharacterMarkdownInline text={row.gloss} /></td></tr>)}</tbody>
    </table></div>}
  </>;
  const inGroup = (group: ReadingGroup) => ({
    words: words.filter(item => group.words.has(item.key)),
    phrases: phrases.filter(row => row.keys.some(key => group.words.has(key))),
  });
  const tabs = groups.map((group, index) => ({ index, pinyin: group.pinyin, ...inGroup(group) }))
    .filter(tab => tab.words.length || tab.phrases.length);
  if (!tabs.length) return <>{heading}{table(words, phrases)}</>;
  // A word no reading claims is never hidden behind a tab: it stays in view below them.
  const unclaimed = (keys: string[]) => !groups.some(group => keys.some(key => group.words.has(key)));
  return <>
    <ReadingTabs heading={heading} label={ui.representative} tabs={tabs.map(tab => ({ index: tab.index, pinyin: tab.pinyin, content: table(tab.words, tab.phrases) }))} />
    {table(words.filter(item => unclaimed([item.key])), phrases.filter(row => unclaimed(row.keys)))}
  </>;
}

// Stages in the order they were authored. Paragraphs authored before the first stage stay above the row, the rest go below it.
// A stage picture (Extension v2.1 historical_form_images, CHAR-L4-043) is the archived copy kept in the package (a
// data: image of a registered type, at most 32 KB), or, for older packages, a file on a registered image host.
const STAGE_IMAGE_HOSTS = ["upload.wikimedia.org", "xiaoxue.iis.sinica.edu.tw"];
const ARCHIVED_COPY = /^data:(image\/(?:svg\+xml|png|gif|jpeg|webp));base64,[A-Za-z0-9+/]+={0,2}$/;
const ARCHIVED_COPY_MAX_CHARS = Math.ceil(32768 / 3) * 4 + 64;
function stageImageSource(src: string) {
  if (src.startsWith("data:")) return src.length <= ARCHIVED_COPY_MAX_CHARS && ARCHIVED_COPY.test(src);
  try {
    const url = new URL(src);
    return url.protocol === "https:" && STAGE_IMAGE_HOSTS.includes(url.hostname);
  } catch {
    return false;
  }
}
const stageCopy = {
  vi: { pictures: "Hình chữ", license: "Giấy phép", PD: "Phạm vi công cộng" },
  zh: { pictures: "字形图片", license: "许可", PD: "公有领域" },
  en: { pictures: "Pictures", license: "License", PD: "Public domain" },
};
type StageImage = { src: string; alt: string; pageUrl: string; credit: string; license: string };

function stageImage(value: unknown, locale: OverviewLocale): StageImage | null {
  const image = object(value);
  const src = string(image.src);
  if (!stageImageSource(src)) return null;
  const pageUrl = string(image.page_url);
  return { src, alt: text(image.alt, locale), pageUrl: pageUrl.startsWith("https://") ? pageUrl : "",
    credit: string(image.credit), license: string(image.license) };
}

export function HistoricalForms({ items, locale, labels = locale, glyph = "", forms = [] }: {
  items: Row[]; locale: OverviewLocale; labels?: OverviewLocale; glyph?: string; forms?: { glyph: string; scripts: string[] }[];
}) {
  const isStage = historicalStages(items);
  const entries = items.map((item, index) => {
    const role = string(item.historical_form_role);
    return { body: text(item, locale), stage: isStage[index], image: role ? stageImage(item.glyph_image, locale) : null,
      glyph: role === "regular" ? regularStageGlyph(item, forms, glyph) : "" };
  }).filter(entry => entry.body);
  const stages = entries.filter(entry => entry.stage);
  const asStages = stages.length > 1;
  const rowAt = asStages ? entries.findIndex(entry => entry.stage) : entries.length;
  const paragraphs = (part: typeof entries) => part.filter(entry => !asStages || !entry.stage)
    .map((entry, index) => <CharacterMarkdown key={index} markdown={entry.body} />);
  const pictured = asStages && stages.some(entry => entry.image);
  const credited = stages.flatMap(entry => entry.image ? [entry.image] : []);
  const ui = stageCopy[labels];
  return <>
    {paragraphs(entries.slice(0, rowAt))}
    {asStages && <ol className={styles.stages}>{stages.map((entry, index) => <li key={index}>
      {pictured && <span className={styles.stagePicture} aria-hidden={entry.image ? undefined : true}>
        {entry.image
          ? <img src={entry.image.src} alt={entry.image.alt} loading="lazy" referrerPolicy="no-referrer" />
          : entry.glyph && <CharacterGlyphArt as="b" glyph={entry.glyph} />}
      </span>}
      <CharacterMarkdown markdown={entry.body} /></li>)}</ol>}
    {pictured && credited.length > 0 && <p className={styles.stageCredits}>
      {ui.pictures}: {credited.map((image, index) => <span key={index}>
        {index > 0 && "; "}
        {image.pageUrl ? <a href={image.pageUrl} target="_blank" rel="noopener noreferrer">{image.alt || image.credit}</a> : image.alt}
        {` (${[image.credit, image.license === "PD" ? ui.PD : image.license].filter(Boolean).join(", ")})`}
      </span>)}
    </p>}
    {paragraphs(entries.slice(rowAt))}
  </>;
}

const guidanceCopy = {
  vi: { tip: "Lưu ý khi viết", mistake: "Lỗi cần tránh" },
  zh: { tip: "书写要点", mistake: "易错点" },
  en: { tip: "Writing tips", mistake: "Mistakes to avoid" },
};
export function GuidanceLists({ items, locale, labels = locale }: { items: Row[]; locale: OverviewLocale; labels?: OverviewLocale }) {
  return <>{(["tip", "mistake"] as const).map(kind => {
    const notes = items.filter(item => item.guidance_kind === kind).map(item => text(item, locale)).filter(Boolean);
    return notes.length > 0 && <div key={kind}><h4 lang={labels}>{guidanceCopy[labels][kind]}</h4>
      <ul>{notes.map((note, index) => <li key={index}><CharacterMarkdownInline text={note} /></li>)}</ul></div>;
  })}</>;
}
