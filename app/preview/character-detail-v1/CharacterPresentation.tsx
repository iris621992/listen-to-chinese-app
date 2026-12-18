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
