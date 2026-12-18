import { CharacterMarkdownInline } from "./CharacterLearnerReview";
import type { OverviewLocale } from "./characterOverview";
import styles from "./CharacterPresentation.module.css";

type Row = Record<string, unknown>;
const object = (value: unknown): Row =>
  value && typeof value === "object" && !Array.isArray(value) ? value as Row : {};
const rows = (value: unknown) => Array.isArray(value) ? value.map(object) : [];
const string = (value: unknown) => typeof value === "string" ? value.trim() : "";

// The yun8 eight basic strokes. Codes are fixed by the Knowledge contract.
export const YUN8_STROKES: Record<string, { zh: string; vi: string; en: string }> = {
  "1": { zh: "横", vi: "Ngang", en: "Horizontal" },
  "2": { zh: "竖", vi: "Sổ", en: "Vertical" },
  "3": { zh: "点", vi: "Chấm", en: "Dot" },
  "4": { zh: "提", vi: "Hất", en: "Rising" },
  "5": { zh: "撇", vi: "Phẩy", en: "Left-falling" },
  "6": { zh: "捺", vi: "Mác", en: "Right-falling" },
  "7": { zh: "竖钩", vi: "Sổ móc", en: "Vertical hook" },
  "8": { zh: "折", vi: "Gập", en: "Turning" },
};

const text = (value: unknown, locale: OverviewLocale) => {
  const row = object(value);
  return locale === "zh" ? string(row.canonical_zh) : string(object(row.localizations)[locale]);
};

const copy = {
  vi: { strokes: "nét", meaningHint: "Gợi nghĩa", soundHint: "Gợi âm", role: "Vai trò", example: "Ví dụ", order: "Thứ tự", name: "Tên nét", description: "Mô tả hình nét" },
  zh: { strokes: "画", meaningHint: "表意", soundHint: "表音", role: "作用", example: "例", order: "顺序", name: "笔画名称", description: "笔形说明" },
  en: { strokes: "strokes", meaningHint: "Meaning cue", soundHint: "Sound cue", role: "Role", example: "Example", order: "Order", name: "Stroke name", description: "Stroke description" },
};
const roleLabel = (type: string, locale: OverviewLocale) =>
  type === "semantic_support" ? copy[locale].meaningHint : type === "phonetic_support" ? copy[locale].soundHint : "";

export function ComponentCards({ components, locale }: { components: Row[]; locale: OverviewLocale }) {
  const cards = components.filter(component => string(component.glyph));
  if (!cards.length) return null;
  const ui = copy[locale];
  return (
    <div className={styles.cards}>
      {cards.map((component, index) => {
        const name = text(component.display_name, locale);
        const count = typeof component.stroke_count === "number" ? component.stroke_count : null;
        return (
          <section key={index} className={styles.card}>
            <header className={styles.cardHead}>
              <strong lang="zh" className={styles.glyph}>{string(component.glyph)}</strong>
              <span>{name && <b>{name}</b>}{count !== null && <small>{count} {ui.strokes}</small>}</span>
            </header>
            {rows(component.functional_analyses).map((analysis, analysisIndex) => {
              const label = roleLabel(string(analysis.analysis_type), locale);
              const body = text(analysis, locale);
              const examples = rows(analysis.examples);
              return (
                <div key={analysisIndex} className={styles.analysis}>
                  {label && <span className={styles.badge}>{label}</span>}
                  {body && <p><CharacterMarkdownInline text={body} /></p>}
                  {examples.length > 0 && <ul className={styles.examples} aria-label={ui.example}>
                    {examples.map((example, exampleIndex) => {
                      const from = object(example.from);
                      const to = object(example.to);
                      const note = text(example.note, locale);
                      return <li key={exampleIndex}>
                        <span lang="zh">{string(from.text)}</span>
                        <span aria-hidden="true" className={styles.arrow}>→</span>
                        <span lang="zh"><b>{string(to.text)}</b>{string(to.pinyin) && <small> {string(to.pinyin)}</small>}</span>
                        {note && <em><CharacterMarkdownInline text={note} /></em>}
                      </li>;
                    })}
                  </ul>}
                </div>
              );
            })}
          </section>
        );
      })}
    </div>
  );
}

export function StrokeTable({ code, strokeRows, locale }: { code: string; strokeRows: Row[]; locale: OverviewLocale }) {
  const ui = copy[locale];
  const lines = strokeRows.length
    ? strokeRows.map((row, index) => ({
      order: typeof row.order === "number" ? row.order : index + 1,
      name: text(row.stroke_name, locale) || YUN8_STROKES[string(row.stroke_code)]?.[locale] || "",
      description: text(row.description, locale),
    }))
    : [...code].map((stroke, index) => ({ order: index + 1, name: YUN8_STROKES[stroke]?.[locale] ?? "", description: "" }));
  if (!lines.length) return null;
  const withDescription = lines.some(line => line.description);
  return (
    <div className="character-content-table character-stroke-table">
      <table>
        <thead><tr><th scope="col">{ui.order}</th><th scope="col">{ui.name}</th>
          {withDescription && <th scope="col">{ui.description}</th>}</tr></thead>
        <tbody>{lines.map(line => <tr key={line.order}>
          <td>{line.order}</td><td>{line.name}</td>
          {withDescription && <td><CharacterMarkdownInline text={line.description} /></td>}</tr>)}</tbody>
      </table>
    </div>
  );
}

export const isYun8 = (writing: Row) =>
  string(writing.stroke_code_system) === "yun8";

const copy2 = {
  vi: { character: "Chữ", feature: "Điểm phân biệt", words: "Từ tiêu biểu", center: "Nghĩa trung tâm", memory: "Sơ đồ chỉ để dễ nhớ, không phải trình tự lịch sử.", chronology: "Sơ đồ theo trình tự lịch sử có chứng cứ.", formula: "Công thức cấu tạo" },
  zh: { character: "字", feature: "区别", words: "代表词", center: "核心义", memory: "此图仅为帮助记忆，并非历史顺序。", chronology: "此图依据可考的历史顺序。", formula: "构形公式" },
  en: { character: "Character", feature: "How to tell apart", words: "Representative words", center: "Core meaning", memory: "A memory aid only, not a historical order.", chronology: "Follows a documented historical order.", formula: "Formula" },
};

// "清 = 氵(3) + 青(8)" from the components that carry a stroke count.
export function FormulaLine({ glyph, components, locale }: { glyph: string; components: Row[]; locale: OverviewLocale }) {
  const parts = components.filter(component => string(component.glyph) && typeof component.stroke_count === "number");
  if (!glyph || parts.length < 2 || parts.length !== components.length) return null;
  return (
    <p className={styles.formula} lang="zh" aria-label={copy2[locale].formula}>
      <b>{glyph}</b> = {parts.map((part, index) => <span key={index}>
        {index > 0 && " + "}{string(part.glyph)}<sub>{String(part.stroke_count)}</sub></span>)}
    </p>
  );
}

// A word is a link only when its Vocabulary page is known; otherwise plain text.
export type VocabularyLinks = Record<string, string>;

function wordOf(relation: Row | undefined) {
  const ref = object(relation?.target_ref);
  return string(object(ref.target_descriptor).lookup_text);
}

function Word({ text, links }: { text: string; links?: VocabularyLinks }) {
  const href = links?.[text];
  return href ? <a lang="zh" href={href}>{text}</a> : <span lang="zh">{text}</span>;
}

export function ConfusableTable({ relations, locale, links }: { relations: Row[]; locale: OverviewLocale; links?: VocabularyLinks }) {
  const byKey = new Map(relations.map(relation => [string(relation.relation_key), relation]));
  const lines = relations.filter(relation => relation.contrast).map(relation => {
    const contrast = object(relation.contrast);
    return {
      glyph: wordOf(relation),
      feature: text(contrast.distinguishing_feature, locale),
      examples: (Array.isArray(contrast.example_relation_refs) ? contrast.example_relation_refs : [])
        .map(key => wordOf(byKey.get(string(key)))).filter(Boolean),
    };
  }).filter(line => line.glyph && line.feature);
  if (!lines.length) return null;
  const ui = copy2[locale];
  return (
    <div className="character-content-table">
      <table>
        <thead><tr><th scope="col">{ui.character}</th><th scope="col">{ui.feature}</th><th scope="col">{ui.words}</th></tr></thead>
        <tbody>{lines.map((line, index) => <tr key={index}>
          <th scope="row" lang="zh">{line.glyph}</th>
          <td><CharacterMarkdownInline text={line.feature} /></td>
          <td>{line.examples.map((word, wordIndex) => <span key={wordIndex}>
            {wordIndex > 0 && "、"}<Word text={word} links={links} /></span>)}</td>
        </tr>)}</tbody>
      </table>
    </div>
  );
}

// Meaning-extension diagram: a centre meaning and its branches, from structured keys only.
export function MeaningDiagram({ development, orientations, relations, locale, links }: {
  development: Row[]; orientations: Row[]; relations: Row[]; locale: OverviewLocale; links?: VocabularyLinks;
}) {
  const orientationByKey = new Map(orientations.map(item => [string(item.orientation_key), item]));
  const relationByKey = new Map(relations.map(relation => [string(relation.relation_key), relation]));
  const ui = copy2[locale];
  const diagrams = development.map(item => {
    const center = orientationByKey.get(string(item.center_orientation_key));
    const branches = (Array.isArray(item.branches) ? item.branches : [])
      .map(key => orientationByKey.get(string(key))).filter((branch): branch is Row => Boolean(branch));
    return { item, center, branches };
  }).filter(({ center, branches }) => center && branches.length);
  if (!diagrams.length) return null;
  const wordsOf = (orientation: Row) => (Array.isArray(orientation.representative_relation_refs) ? orientation.representative_relation_refs : [])
    .map(key => wordOf(relationByKey.get(string(key)))).filter(Boolean);
  return <>{diagrams.map(({ item, center, branches }, index) => (
    <figure key={index} className={styles.diagram}>
      <div className={styles.center}><small>{ui.center}</small><CharacterMarkdownInline text={text(center, locale)} /></div>
      <ul className={styles.branches}>{branches.map((branch, branchIndex) => (
        <li key={branchIndex}>
          <span aria-hidden="true" className={styles.arrow}>↓</span>
          <CharacterMarkdownInline text={text(branch, locale)} />
          {wordsOf(branch).length > 0 && <small>{wordsOf(branch).map((word, wordIndex) => <span key={wordIndex}>
            {wordIndex > 0 && "、"}<Word text={word} links={links} /></span>)}</small>}
        </li>
      ))}</ul>
      <figcaption>{string(item.order_basis) === "documented_chronology" ? ui.chronology : ui.memory}</figcaption>
    </figure>
  ))}</>;
}
