"use client";

import { useState } from "react";
import CharacterOverviewTable, { characterScriptLabel, characterStructureLabel } from "./CharacterOverviewTable";
import CharacterLessonLayout, { type CharacterLessonSection } from "./CharacterLessonLayout";
import { CharacterMarkdown, CharacterMarkdownInline, characterLearnerReviewSections } from "./CharacterLearnerReview";
import { parseVocabularyRichTextBlocks } from "@/lib/vocabularyRichTextBlocks";
import { ComponentCards, ConfusableTable, FormulaLine, MeaningDiagram, StrokeTable, YUN8_STROKES, isYun8, type VocabularyLinks } from "./CharacterPresentation";
import type { CharacterOverview, OverviewLocale } from "./characterOverview";
import styles from "./CharacterDesignPreview.module.css";

const copy = {
  vi: { overview:"Nhận biết chữ", structure:"Hiểu cấu tạo", writing:"Cách viết", confusables:"Phân biệt", related:"Chữ và từ liên quan", history:"Nguồn gốc và kiến thức mở rộng", sources:"Nguồn tham khảo",  count:"Số nét", standard:"Chuẩn viết", code:"Mã thứ tự nét", order:"Thứ tự", stroke:"Tên nét", horizontal:"Ngang", vertical:"Sổ", left:"Phẩy", dot:"Chấm", turn:"Nét gập" },
  zh: { overview:"快速认识", structure:"字形与部件", writing:"笔顺与书写", confusables:"形近字辨析", related:"相关字词", history:"字源与扩展知识", sources:"参考资料",  count:"笔画", standard:"书写规范", code:"笔顺编码", order:"顺序", stroke:"笔画名称", horizontal:"横", vertical:"竖", left:"撇", dot:"点", turn:"折" },
  en: { overview:"Quick orientation", structure:"Form and components", writing:"Stroke order and writing", confusables:"Similar characters", related:"Related characters and words", history:"Character history and further reading", sources:"References",  count:"Stroke count", standard:"Writing standard", code:"Stroke code", order:"Order", stroke:"Stroke name", horizontal:"Horizontal", vertical:"Vertical", left:"Left-falling", dot:"Dot", turn:"Turning stroke" },
};

const deepNames: Record<string, Record<OverviewLocale, string>> = {
  historical_forms: { vi:"Dạng chữ lịch sử", zh:"历史字形", en:"Historical forms" },
  original_meaning: { vi:"Nghĩa gốc", zh:"本义", en:"Original meaning" },
  semantic_development: { vi:"Diễn biến nghĩa", zh:"意义演变", en:"Semantic development" },
  historical_readings: { vi:"Âm đọc lịch sử", zh:"历史读音", en:"Historical readings" },
  phonetic_series: { vi:"Hệ thanh phù", zh:"声系", en:"Phonetic series" },
  character_family: { vi:"Họ chữ", zh:"字族", en:"Character family" },
  component_family: { vi:"Nhóm thành phần", zh:"部件家族", en:"Component family" },
  visual_confusables: { vi:"Dễ nhầm về hình", zh:"形近字", en:"Similar forms" },
  phonetic_confusables: { vi:"Dễ nhầm về âm", zh:"音近字", en:"Similar readings" },
  writing_confusions: { vi:"Dễ nhầm khi viết", zh:"书写辨析", en:"Writing distinctions" },
  classical_reference_notes: { vi:"Ghi chú cổ văn", zh:"典籍说明", en:"Classical references" },
  alternative_analyses: { vi:"Cách phân tích khác", zh:"不同解释", en:"Other analyses" },
};

const tableCopy = {
  vi: { group: "Nhóm nét", description: "Mô tả hình nét" },
  zh: { group: "笔画分组", description: "笔形说明" },
  en: { group: "Stroke group", description: "Stroke description" },
};

const object = (value: unknown): Record<string, unknown> =>
  value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
const rows = (value: unknown) => Array.isArray(value) ? value.map(object) : [];
const string = (value: unknown) => typeof value === "string" ? value.trim() : "";
const present = (value: unknown) => object(value).state === "present" ? object(value) : {};
const localized = (value: unknown, locale: OverviewLocale) => {
  const row = object(value);
  return locale === "zh" ? string(row.canonical_zh) : string(object(row.localizations)[locale]);
};
const texts = (value: unknown, locale: OverviewLocale) =>
  rows(present(value).items).flatMap(item => localized(item, locale) || []);

function externalSource(value: unknown) {
  try {
    const url = new URL(string(value));
    return url.protocol === "https:" && !url.username && !url.password ? url.href : null;
  } catch { return null; }
}

export default function CharacterDraftLesson({ draft, overview, locale, onLocaleChange, characterCatalogHref, fixturePreview = false, vocabularyLinks }: {
  vocabularyLinks?: VocabularyLinks;
  draft: Record<string, unknown>;
  overview: CharacterOverview;
  locale: OverviewLocale;
  onLocaleChange: (locale: OverviewLocale) => void;
  characterCatalogHref?: string;
  fixturePreview?: boolean;
}) {
  const ui = copy[locale];
  const character = object(draft.character);
  const presentation = object(draft.draft_presentation);
  const reviewText = characterCatalogHref ? {} : object(presentation.learner_review_text);
  const [view, setView] = useState<"review" | "knowledge">("review");
  const reviewMarkdown = string(reviewText[locale]);
  const showingReview = view === "review" && Boolean(reviewMarkdown);
  const [selectedGlyph, setSelectedGlyph] = useState(overview.forms[0].glyph);
  const selectedForm = overview.forms.find(form => form.glyph === selectedGlyph) ?? overview.forms[0];
  const form = rows(character.forms).find(form => form.glyph === selectedForm.glyph);
  const profile = rows(character.form_profiles).find(profile => profile.form_key === form?.form_key);
  const writing = object(present(profile?.writing).data);
  const standard = object(present(writing.standard).data);
  const code = string(present(writing.stroke_order).value);
  const strokes = isYun8(writing) && /^[1-8]+$/u.test(code) ? [...code] : [];
  const strokeRows = rows(writing.stroke_rows);
  const groups = rows(object(presentation.writing_groups)[string(form?.form_key)]);
  const strokeTables = groups.flatMap((group, index) => {
    const lines = rows(group.rows);
    const preceding = groups.slice(0, index).reduce((count, item) => count + rows(item.rows).length, 0);
    return lines.length ? [{
      title: string(object(group.title)[locale]) || `${tableCopy[locale].group} ${index + 1}`,
      lines: lines.map((line, i) => ({
        offset: preceding + i + 1,
        name: string(object(line.name)[locale]) || YUN8_STROKES[strokes[preceding + i]]?.[locale] || "",
        description: string(object(line.description)[locale]),
      })),
    }] : [];
  });
  const components = rows(present(profile?.components).items);
  const structure = object(present(profile?.structure).data);
  const decomposition = object(present(profile?.graphical_decomposition).data);
  const structureNotes = [localized(structure.explanation, locale), localized(decomposition.explanation, locale)].filter(Boolean);
  const sources = rows(draft.sources);
  const source = sources.find(entry => entry.source_key === standard.authority_source_ref);
  const sourceUrl = externalSource(source?.url);
  const recognition = rows(present(character.recognition_guidance).items);
  const formRecognition = recognition.filter(item => item.guidance_type === "component_recognition")
    .flatMap(item => localized(item, locale) || []);
  const distinctions = recognition.filter(item => item.guidance_type !== "component_recognition")
    .flatMap(item => localized(item, locale) || []);
  const relations = rows(draft.relations);
  const history = object(character.deep_knowledge);
  const deep = Object.entries(deepNames).flatMap(([key, titles]) => {
    const content = texts(history[key], locale);
    return content.length ? [{ title: titles[locale], content }] : [];
  });
  const notes = texts(writing.guidance, locale);
  const authoredStrokeTable = notes.some(note => parseVocabularyRichTextBlocks(note).some(block =>
    block.kind === "table" && block.headers.length === 3 && block.rows.every(row => /^\d+$/u.test(row[0]))));
  const wideOrientations = texts(character.semantic_orientations, locale);

  const pinyin = [...new Set(overview.readings.map(reading => reading.pinyin))].join(", ");
  const hanViet = locale !== "vi" ? "" : overview.readings.filter(reading => reading.hanViet.length).map(reading =>
    overview.readings.length > 1 ? `${reading.pinyin}: ${reading.hanViet.join(", ")}` : reading.hanViet.join(", "),
  ).join(" · ");
  const script = characterScriptLabel(selectedForm.scripts, locale);
  const structureLabel = characterStructureLabel(selectedForm, locale);
  const summary = wideOrientations[0] || overview.readings.flatMap(reading =>
    reading.explanations.flatMap(explanation => explanation[locale] || []),
  )[0];
  const [cue, ...recognitionNotes] = formRecognition;

  const sections: CharacterLessonSection[] = [{
    id: "recognition",
    label: ui.overview,
    overview: true,
    content: (
      <>
        <CharacterOverviewTable overview={overview} locale={locale} showHanViet={locale === "vi"} />
        {wideOrientations.map((note, index) => <CharacterMarkdown key={index} markdown={note} />)}
        {overview.readings.map(({ pinyin, explanations }, index) => {
          const paragraphs = explanations.flatMap(item => item[locale] ?? []);
          return paragraphs.length > 0 && (
            <div key={index}>
              {overview.readings.length > 1 && <h3>{pinyin}</h3>}
              {paragraphs.map((paragraph, localeIndex) =>
                <CharacterMarkdown key={localeIndex} markdown={paragraph} />)}
            </div>
          );
        })}
        {recognitionNotes.map((note, index) => <CharacterMarkdown key={index} markdown={note} />)}
      </>
    ),
  }];
  if (selectedForm.components || structureNotes.length || components.length) sections.push({
    id: "construction", label: ui.structure,
    content: (
      <>
        {selectedForm.components && <p className={styles.structureFormula} lang="zh">{selectedForm.components}</p>}
        <FormulaLine glyph={selectedForm.glyph} components={components} locale={locale} />
        {structureNotes.map((note, index) => <CharacterMarkdown key={index} markdown={note} />)}
        <ComponentCards components={components} locale={locale} />
      </>
    ),
  });
  if (distinctions.length || relations.some(relation => relation.contrast)) sections.push({
    id: "confusables", label: ui.confusables,
    content: <>
      <ConfusableTable relations={relations} locale={locale} links={vocabularyLinks} />
      {distinctions.map((note, index) => <CharacterMarkdown key={index} markdown={note} />)}
    </>,
  });
  if (code || source || notes.length || strokeTables.length) sections.push({
    id: "writing", label: ui.writing,
    content: (
      (fixturePreview || authoredStrokeTable) && notes.length > 0 ? (
        notes.map((note, index) => <CharacterMarkdown key={index} markdown={note} />)
      ) : <>
        {selectedForm.strokeCount !== null && <p>{ui.count} · <strong>{selectedForm.strokeCount}</strong></p>}
        {source && <p>{ui.standard} · {sourceUrl ? <a href={sourceUrl}>{string(source.title)}</a> : string(source.title)}
          {standard.authority_locator ? ` · ${string(standard.authority_locator)}` : ""}</p>}
        {code && <p>{ui.code} · <code>{code}</code></p>}
        {strokeTables.map(({ title, lines }, index) => (
          <div key={index}>
            <h3>{title}</h3>
            <div className="character-content-table character-stroke-table">
              <table aria-label={title}>
                <thead><tr><th scope="col">{ui.order}</th><th scope="col">{ui.stroke}</th>
                  <th scope="col">{tableCopy[locale].description}</th></tr></thead>
                <tbody>{lines.map(line => <tr key={line.offset}>
                  <td>{line.offset}</td>
                  <td>{line.name && <CharacterMarkdownInline text={line.name} />}</td>
                  <td><CharacterMarkdownInline text={line.description} /></td>
                </tr>)}</tbody>
              </table>
            </div>
          </div>
        ))}
        {!strokeTables.length && (strokes.length > 0 || strokeRows.length > 0) && (
          <StrokeTable code={strokes.join("")} strokeRows={strokeRows} locale={locale} />
        )}
        {notes.map((note, index) => <CharacterMarkdown key={index} markdown={note} />)}
      </>
    ),
  });
  const development = rows(present(history.semantic_development).items);
  const meaningDiagram = <MeaningDiagram development={development} locale={locale} links={vocabularyLinks}
    orientations={rows(present(character.semantic_orientations).items)} relations={relations} />;
  if (deep.length || development.length) sections.push({
    id: "history", label: ui.history, collapsed: true,
    content: <>{meaningDiagram}{deep.map(({ title, content }) => (
      <div key={title}><h3>{title}</h3>{content.map((note, index) =>
        <CharacterMarkdown key={index} markdown={note} />)}</div>
    ))}</>,
  });
  const relatedMarkdown = string(object(presentation.related_markdown)[locale]);
  const related = relatedMarkdown ? [] : relations.flatMap((relation, index) => {
    if (object(relation.target_ref).resolution_state !== "resolved") return [];
    const note = localized(relation.relation_note, locale);
    return note ? [<CharacterMarkdown key={index} markdown={note} />] : [];
  });
  if (relatedMarkdown || related.length) sections.push({
    id: "related", label: ui.related, collapsed: true,
    content: relatedMarkdown ? <CharacterMarkdown markdown={relatedMarkdown} /> : related,
  });
  if (sources.length) sections.push({
    id: "sources", label: ui.sources, collapsed: true,
    content: <ul>{sources.map((entry, index) => {
      const url = externalSource(entry.url);
      return <li key={index}>{url ? <a href={url}>{string(entry.title)}</a> : string(entry.title)}</li>;
    })}</ul>,
  });

  return (
    <CharacterLessonLayout
      key={showingReview ? "learner-review" : "knowledge"}
      banner={fixturePreview ? "Preview · Character JSON v2" : characterCatalogHref ? undefined : showingReview ? "Bản xem trước toàn văn từ Admin" : "Bản xem trước từ Admin"}
      characterCatalogHref={characterCatalogHref}
      bannerActions={Object.keys(reviewText).length > 0 && (
        <div className={styles.switcher} role="group" aria-label="Nguồn nội dung xem trước">
          <button type="button" aria-pressed={showingReview} onClick={() => setView("review")}>Toàn văn đính kèm</button>
          <button type="button" aria-pressed={!showingReview} onClick={() => setView("knowledge")}>Dữ liệu Character v2</button>
        </div>
      )}
      activeGlyph={selectedForm.glyph}
      pinyin={pinyin}
      hanViet={hanViet}
      formLinks={overview.forms.length > 1
        ? overview.forms.filter(form => form !== selectedForm).map(form => (
          <button key={form.glyph} type="button" className={styles.formLink} onClick={() => setSelectedGlyph(form.glyph)}>
            {characterScriptLabel(form.scripts, locale)} <b lang="zh">{form.glyph}</b>
          </button>
        ))
        : script && <span>{script}</span>}
      summary={!showingReview && summary ? <CharacterMarkdownInline text={summary} /> : undefined}
      cue={!showingReview && cue ? <CharacterMarkdownInline text={cue} /> : undefined}
      review={showingReview ? "Thông số đầu bài từ Character v2" : undefined}
      locale={locale}
      onLocaleChange={onLocaleChange}
      sections={showingReview ? characterLearnerReviewSections(reviewMarkdown, ui.overview) : sections}
      writingFormLabel={characterScriptLabel(selectedForm.scripts, "vi")}
      facts={[
        { label: "Pinyin", value: pinyin },
        { label: "Hán Việt", value: hanViet },
        { label: "Kết cấu", value: [structureLabel, selectedForm.components].filter(Boolean).join(" · ") },
        { label: "Bộ thủ", value: selectedForm.radical },
        { label: "Số nét", value: selectedForm.strokeCount },
      ]}
    />
  );
}
