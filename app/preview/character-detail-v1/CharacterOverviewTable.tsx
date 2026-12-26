import type { CharacterOverview, OverviewLocale } from "./characterOverview";
import styles from "./CharacterDesignPreview.module.css";

const labels = {
  vi: { label: "Thông tin", value: "Nội dung", form: "Dạng chữ", pinyin: "Pinyin", hanViet: "Âm Hán Việt", radical: "Bộ thủ", structure: "Cấu trúc", count: "Số nét", components: "Thành phần cấu tạo", simplified: "Giản thể", traditional: "Phồn thể", shared: "Giản thể và phồn thể", words: "Từ có chữ", title: "Nhận biết chữ" },
  zh: { label: "项目", value: "内容", form: "字形", pinyin: "普通话读音", hanViet: "汉越音", radical: "部首", structure: "结构", count: "笔画", components: "部件分解", simplified: "简体", traditional: "繁体", shared: "简体与繁体", words: "常见词语", title: "快速认识" },
  en: { label: "Feature", value: "Details", form: "Written form", pinyin: "Pinyin", hanViet: "Sino-Vietnamese", radical: "Radical", structure: "Structure", count: "Stroke count", components: "Components", simplified: "Simplified", traditional: "Traditional", shared: "Simplified and Traditional", words: "Words to explore", title: "Quick orientation" },
};

const structures: Record<string, readonly [string, string, string]> = {
  left_right: ["Trái–phải", "左右结构", "Left–right"],
  top_bottom: ["Trên–dưới", "上下结构", "Top–bottom"],
  single: ["Độc thể", "独体结构", "Single component"],
  full_enclosure: ["Bao quanh", "全包围结构", "Full enclosure"],
  semi_enclosure: ["Bao quanh một phần", "半包围结构", "Partial enclosure"],
};

const outsideLabel = { vi: "Số nét ngoài bộ", zh: "部外笔画", en: "Strokes outside the radical" };

const toneCopy = {
  vi: { label: "Thanh điệu", names: ["Thanh nhẹ", "Thanh 1", "Thanh 2", "Thanh 3", "Thanh 4"] },
  zh: { label: "声调", names: ["轻声", "第一声", "第二声", "第三声", "第四声"] },
  en: { label: "Tone", names: ["Neutral tone", "First tone", "Second tone", "Third tone", "Fourth tone"] },
};
// The tone mark is a combining accent once the pinyin is decomposed.
const toneOf = (pinyin: string) => "\u0304\u0301\u030c\u0300".indexOf(
  pinyin.normalize("NFD").match(/[\u0304\u0301\u030c\u0300]/u)?.[0] ?? "x") + 1;

export const toneName = (pinyin: string, locale: OverviewLocale) => toneCopy[locale].names[toneOf(pinyin)];

const otherCopy: Record<OverviewLocale, { label: string; status: Record<string, string> }> = {
  vi: { label: "Âm đọc khác", status: { rare: "ít dùng", literary: "văn viết", surname: "dùng làm họ", dialectal_regional: "phương ngữ", lexicalized_only: "chỉ trong một số từ" } },
  zh: { label: "其他读音", status: { rare: "少用", literary: "书面语", surname: "姓氏", dialectal_regional: "方言", lexicalized_only: "仅见于个别词语" } },
  en: { label: "Other readings", status: { rare: "rare", literary: "literary", surname: "surname", dialectal_regional: "regional", lexicalized_only: "only in certain words" } },
};

type OverviewForm = CharacterOverview["forms"][number];

export function characterScriptLabel(scripts: string[], locale: OverviewLocale) {
  const ui = labels[locale];
  return scripts.length === 2 ? ui.shared : scripts[0] === "traditional" ? ui.traditional
    : scripts[0] === "simplified" ? ui.simplified : "";
}

export function characterStructureLabel(form: Pick<OverviewForm, "structureCode" | "structureLabel">, locale: OverviewLocale) {
  const index = locale === "vi" ? 0 : locale === "zh" ? 1 : 2;
  return (form.structureCode ? structures[form.structureCode]?.[index] : undefined) ?? form.structureLabel;
}

export default function CharacterOverviewTable({ overview, locale, words, strokeNote, showHanViet = true, outsideRadical = null }: {
  outsideRadical?: number | null;
  overview: CharacterOverview;
  locale: OverviewLocale;
  words?: readonly string[];
  strokeNote?: string;
  showHanViet?: boolean;
}) {
  const ui = labels[locale];
  const { forms, readings } = overview;
  const comparison = forms.length > 1;
  const hanViet = readings.filter(reading => reading.hanViet.length > 0).map(reading => {
    const values = reading.hanViet.join(", ");
    return readings.length > 1 ? `${reading.pinyin}: ${values}` : values;
  }).join(" · ");
  const sharedRows = [
    { label: ui.pinyin, value: [...new Set(readings.map(reading => reading.pinyin))].join(", ") },
    { label: toneCopy[locale].label, value: [...new Set(readings.map(reading => toneName(reading.pinyin, locale)))].join(", ") },
    { label: ui.hanViet, value: showHanViet ? hanViet : "" },
    { label: otherCopy[locale].label, value: (overview.otherReadings ?? []).map(({ pinyin, status }) => {
      const note = otherCopy[locale].status[status];
      return note ? `${pinyin} (${note})` : pinyin;
    }).join(", ") },
  ];
  const formRows = [
    { label: ui.form, cells: forms.map(({ glyph, scripts }) => {
      const script = characterScriptLabel(scripts, locale);
      return comparison ? script : script ? `${glyph} · ${script}` : glyph;
    }) },
    { label: ui.radical, cells: forms.map(form => form.radical) },
    { label: ui.structure, cells: forms.map(form => characterStructureLabel(form, locale)) },
    { label: ui.count, cells: forms.map(form => {
      if (form.strokeCount === null) return null;
      return strokeNote && !comparison ? `${form.strokeCount} ${strokeNote}` : String(form.strokeCount);
    }) },
    { label: ui.components, cells: forms.map(form => form.components) },
  ];

  return (
    <div className={`character-content-table ${styles.overviewTable}`} lang={locale === "zh" ? "zh-Hans" : locale}>
      <table aria-label={ui.title} data-testid="character-overview-table"
        className={forms.length > 2 ? styles.overviewTableWide : undefined}>
        <thead>
          <tr>
            <th scope="col">{ui.label}</th>
            {comparison ? forms.map(form => <th key={form.glyph} scope="col" lang="zh">{form.glyph}</th>)
              : <th scope="col">{ui.value}</th>}
          </tr>
        </thead>
        <tbody>
          {formRows.filter(row => row.cells.some(Boolean)).map(({ label, cells }) => (
            <tr key={label}>
              <th scope="row">{label}</th>
              {cells.map((cell, index) => <td key={forms[index].glyph}>{cell ?? "—"}</td>)}
            </tr>
          ))}
          {sharedRows.filter(row => row.value).map(({ label, value }) => (
            <tr key={label}><th scope="row">{label}</th><td colSpan={forms.length}>{value}</td></tr>
          ))}
          {outsideRadical !== null && (
            <tr><th scope="row">{outsideLabel[locale]}</th><td colSpan={forms.length}>{outsideRadical}</td></tr>
          )}
          {words && words.length > 0 && (
            <tr><th scope="row">{ui.words}</th><td colSpan={forms.length} lang="zh">{words.join(" · ")}</td></tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
