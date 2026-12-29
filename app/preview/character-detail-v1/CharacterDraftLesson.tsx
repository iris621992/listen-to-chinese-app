"use client";

import { useState, type ReactNode } from "react";
import CharacterOverviewTable, { characterScriptLabel, characterStructureLabel } from "./CharacterOverviewTable";
import CharacterStructure from "./CharacterStructure";
import CharacterLessonLayout, { type CharacterLessonSection } from "./CharacterLessonLayout";
import { CharacterMarkdown, CharacterMarkdownInline, characterLearnerReviewSections } from "./CharacterLearnerReview";
import { parseVocabularyRichTextBlocks } from "@/lib/vocabularyRichTextBlocks";
import {
  ComponentCards, ConfusableTable, confusableLines, FormulaCard, GuidanceLists, HistoricalForms, MeaningDiagram, MeaningOverview, ReadingOverview,
  StrokeTable, WordTable, GF0023_STROKES, gf0023StrokeOrder, gf0023StrokeRows, phraseRows, pinyinOf, representativeWords, wordOf, type VocabularyLinks,
} from "./CharacterPresentation";
import type { CharacterOverview, OverviewLocale } from "./characterOverview";
import { readingComparison, readingGroups } from "./readingGroups";
import { characterFrameLabels } from "./characterFrameLabels";
import { useCharacterContentLanguage } from "./useCharacterContentLanguage";
import styles from "./CharacterDesignPreview.module.css";

const copy = {
  vi: { overview:"Nhận biết chữ", structure:"Hiểu cấu tạo", writing:"Cách viết", confusables:"Phân biệt", related:"Các chữ Hán liên quan", history:"Nguồn gốc và kiến thức mở rộng", sources:"Nguồn tham khảo",  count:"Số nét", standard:"Chuẩn viết", code:"Mã thứ tự nét", order:"Thứ tự", stroke:"Tên nét", horizontal:"Ngang", vertical:"Sổ", left:"Phẩy", dot:"Chấm", turn:"Nét gập" },
  zh: { overview:"快速认识", structure:"字形与部件", writing:"笔顺与书写", confusables:"形近字辨析", related:"相关汉字", history:"字源与扩展知识", sources:"参考资料",  count:"笔画", standard:"书写规范", code:"笔顺编码", order:"顺序", stroke:"笔画名称", horizontal:"横", vertical:"竖", left:"撇", dot:"点", turn:"折" },
  en: { overview:"Quick orientation", structure:"Form and components", writing:"Stroke order and writing", confusables:"Similar characters", related:"Related Characters", history:"Character history and further reading", sources:"References",  count:"Stroke count", standard:"Writing standard", code:"Stroke code", order:"Order", stroke:"Stroke name", horizontal:"Horizontal", vertical:"Vertical", left:"Left-falling", dot:"Dot", turn:"Turning stroke" },
};

const deepNames: Record<string, Record<OverviewLocale, string>> = {
  historical_forms: { vi:"Sự thay đổi của tự hình qua các thời kỳ", zh:"字形演变", en:"How the Written Form Changed" },
  original_meaning: { vi:"Nguồn gốc chữ và nghĩa ban đầu", zh:"造字方式与本义", en:"Character Formation and Original Meaning" },
  semantic_development: { vi:"Nghĩa mở rộng", zh:"字义的引申", en:"How the Meanings Are Connected" },
  historical_readings: { vi:"Cách đọc cổ", zh:"历史读音", en:"Historical Pronunciation" },
  phonetic_series: { vi:"Hệ thanh phù", zh:"声系", en:"Phonetic series" },
  character_family: { vi:"Họ chữ", zh:"字族", en:"Character family" },
  component_family: { vi:"Nhóm thành phần", zh:"部件家族", en:"Component family" },
  visual_confusables: { vi:"Dễ nhầm về hình", zh:"形近字", en:"Similar forms" },
  phonetic_confusables: { vi:"Dễ nhầm về âm", zh:"音近字", en:"Similar readings" },
  writing_confusions: { vi:"Dễ nhầm khi viết", zh:"书写辨析", en:"Writing distinctions" },
  classical_reference_notes: { vi:"Ghi chú cổ văn", zh:"典籍说明", en:"Classical references" },
  alternative_analyses: { vi:"Cách phân tích khác", zh:"不同解释", en:"Other analyses" },
};

const FAMILY_RELATIONS = new Set(["character_family_membership", "phonetic_series_membership"]);

// The fixed order of part III: these follow the representative words, then related characters, then any other notes.
const historyKeys = ["historical_forms", "original_meaning", "semantic_development", "historical_readings"];
const otherDeepKeys = Object.keys(deepNames).filter(key => !historyKeys.includes(key));

const tableCopy = {
  vi: { group: "Nhóm nét", description: "Mô tả hình nét" },
  zh: { group: "笔画分组", description: "笔形说明" },
  en: { group: "Stroke group", description: "Stroke description" },
};

const partHeadings = {
  vi: { overview: "Tổng quan về chữ", meaning: "Ý nghĩa khái quát", facts: "Thông tin cơ bản", structure: "Cấu tạo và cách viết", form: "Cấu tạo chữ", confusables: "Phân biệt chữ dễ nhầm", writing: "Thứ tự nét và cách viết", more: "Từ liên quan và lịch sử chữ", words: "Từ tiêu biểu" },
  zh: { overview: "认识汉字", meaning: "字义概览", facts: "基本信息", structure: "结构与书写", form: "字形结构", confusables: "形近字辨析", writing: "笔顺与书写", more: "相关词语与汉字历史", words: "代表词语" },
  en: { overview: "Character Overview", meaning: "Meaning Overview", facts: "Character Information", structure: "Structure and Writing", form: "Character Structure", confusables: "Telling Similar Characters Apart", writing: "Stroke Order and Writing", more: "Related Words and Character History", words: "Representative Words" },
};

// Numbered blocks inside one part; a block without content takes no number.
// A block that shares its heading's row (the reading tabs) receives the heading and places it itself.
type NumberedBlock = { title: string; content: ReactNode | ((heading: ReactNode) => ReactNode) };
function NumberedBlocks({ blocks, lang }: { blocks: NumberedBlock[]; lang: string }) {
  return <>{blocks.map(({ title, content }, index) => {
    const heading = <h3 lang={lang}>{index + 1}. {title}</h3>;
    return <div key={title}>{typeof content === "function" ? content(heading) : <>{heading}{content}</>}</div>;
  })}</>;
}

const object = (value: unknown): Record<string, unknown> =>
  value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
const rows = (value: unknown) => Array.isArray(value) ? value.map(object) : [];
const list = (value: unknown): unknown[] => Array.isArray(value) ? value : [];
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

export default function CharacterDraftLesson({ draft, overview, characterCatalogHref, fixturePreview = false, vocabularyLinks, headerAction }: {
  /** Shown beside the language choice in the lesson header, e.g. the save button. */
  headerAction?: ReactNode;
  vocabularyLinks?: VocabularyLinks;
  draft: Record<string, unknown>;
  overview: CharacterOverview;
  characterCatalogHref?: string;
  fixturePreview?: boolean;
}) {
  const { user: userLanguage, active: locale, select: onLanguageSelect, knowledgeHref } = useCharacterContentLanguage();
  const frame = characterFrameLabels(userLanguage);
  // Headings and labels follow the page language; only authored content follows the content language.
  const labelLocale: OverviewLocale = userLanguage;
  const ui = copy[labelLocale];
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
  const strokes = [...gf0023StrokeOrder(writing, code)];
  const strokeRows = gf0023StrokeRows(writing, rows(writing.stroke_rows));
  const groups = rows(object(presentation.writing_groups)[string(form?.form_key)]);
  const strokeTables = groups.flatMap((group, index) => {
    const lines = rows(group.rows);
    const preceding = groups.slice(0, index).reduce((count, item) => count + rows(item.rows).length, 0);
    return lines.length ? [{
      title: string(object(group.title)[locale]) || `${tableCopy[labelLocale].group} ${index + 1}`,
      lines: lines.map((line, i) => ({
        offset: preceding + i + 1,
        name: string(object(line.name)[locale]) || GF0023_STROKES[strokes[preceding + i]]?.[locale] || "",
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
  const relations = rows(draft.relations);
  // A character without parts to list takes its own row of the confusable table from the first
  // visual_distinction note. That note describes the primary form, and is not repeated as a paragraph.
  const targetNote = components.filter(component => string(component.glyph)).length < 2
    && selectedForm === overview.forms[0] && confusableLines(relations, locale).length > 0
    ? recognition.find(item => item.guidance_type === "visual_distinction") : undefined;
  const distinctionItems = recognition.filter(item => item.guidance_type !== "component_recognition" && localized(item, locale));
  const distinctions = distinctionItems.filter(item => item !== targetNote).map(item => localized(item, locale));
  const distinctionLead = distinctionItems.length > 1 ? distinctions.slice(0, 1) : [];
  const history = object(character.deep_knowledge);
  const development = rows(present(history.semantic_development).items);
  const orientations = rows(present(character.semantic_orientations).items);
  // Reading-bound orientations live under their reading context (Reference v2); the diagram and the
  // word table look orientations up at both levels.
  const currentReadings = rows(character.reading_contexts)
    .filter(reading => !reading.reading_status || reading.reading_status === "current");
  const readingOrientations = currentReadings.flatMap(reading => rows(present(reading.semantic_orientations).items));
  const allOrientations = [...orientations, ...readingOrientations];
  const readingSets = readingGroups(character);
  const hasWords = (item: Record<string, unknown>) => Array.isArray(item.representative_relation_refs) && item.representative_relation_refs.length > 0;
  const deepBlocks = (keys: string[]) => keys.flatMap(key => {
    const titles = deepNames[key];
    const content = texts(history[key], locale);
    const diagram = key === "semantic_development" && development.some(item => item.center_orientation_key);
    if (!content.length && !diagram) return [];
    return [{ title: titles[labelLocale], content: <>
      {diagram && <MeaningDiagram development={development} orientations={allOrientations} relations={relations}
        groups={readingSets} locale={locale} labels={labelLocale} links={vocabularyLinks} />}
      {key === "historical_forms" ? <HistoricalForms items={rows(present(history[key]).items)} locale={locale} labels={labelLocale}
        glyph={selectedForm.glyph} forms={overview.forms} />
        : content.map((note, index) => <CharacterMarkdown key={index} markdown={note} />)}
    </> }];
  });
  const guidance = rows(present(writing.guidance).items);
  const notes = guidance.filter(item => item.guidance_kind !== "tip" && item.guidance_kind !== "mistake")
    .flatMap(item => localized(item, locale) || []);
  const authoredStrokeTable = notes.some(note => parseVocabularyRichTextBlocks(note).some(block =>
    block.kind === "table" && block.headers.length === 3 && block.rows.every(row => /^\d+$/u.test(row[0]))));
  const wideOrientations = texts(character.semantic_orientations, locale);

  const pinyin = [...new Set(overview.readings.map(reading => reading.pinyin))].join(", ");
  const hanViet = locale !== "vi" ? "" : overview.readings.filter(reading => reading.hanViet.length).map(reading =>
    overview.readings.length > 1 ? `${reading.pinyin}: ${reading.hanViet.join(", ")}` : reading.hanViet.join(", "),
  ).join(" · ");
  const script = characterScriptLabel(selectedForm.scripts, labelLocale);
  const summary = wideOrientations[0] || overview.readings.flatMap(reading =>
    reading.explanations.flatMap(explanation => explanation[locale] || []),
  )[0];
  const [cue, ...recognitionNotes] = formRecognition;

  const titles = partHeadings[labelLocale];
  const words = representativeWords(relations, locale);
  const phrases = phraseRows(relations, locale);
  const shownComponents = components.filter(component => string(component.glyph));
  // Reading orientations with words go to the meaning table; the rest stay paragraphs under their reading.
  const readingNotes = currentReadings.flatMap(reading => string(reading.pinyin) ? [{
    pinyin: string(reading.pinyin),
    paragraphs: rows(present(reading.semantic_orientations).items).filter(item => !hasWords(item))
      .flatMap(item => localized(item, locale) || []),
  }] : []).filter(item => item.paragraphs.length);
  const radicalPart = shownComponents.find(component => component.glyph === object(present(profile?.radical).data).display_form);
  const outsideRadical = selectedForm.strokeCount !== null && typeof radicalPart?.stroke_count === "number"
    ? selectedForm.strokeCount - radicalPart.stroke_count : null;
  const relatedMarkdown = string(object(presentation.related_markdown)[locale]);
  const related = relatedMarkdown ? [] : relations.flatMap((relation, index) => {
    const type = string(relation.relation_type);
    // Related characters are worth reading before their own page exists; other unlinked relations are editor data.
    if ((object(relation.target_ref).resolution_state !== "resolved" && !FAMILY_RELATIONS.has(type))
      || relation.contrast || type === "representative_vocabulary" || type === "lexical_participation") return [];
    const note = localized(relation.relation_note, locale);
    const name = FAMILY_RELATIONS.has(type) ? wordOf(relation) : "";
    const reading = pinyinOf(relation);
    return note ? [<div key={index}>{name && <p><b lang="zh">{name}</b>{reading && <> <span className="character-pinyin">{reading}</span></>}</p>}
      <CharacterMarkdown markdown={note} /></div>] : [];
  });

  const sections: CharacterLessonSection[] = [{
    id: "recognition",
    label: `I. ${titles.overview}`,
    overview: true,
    content: (
      <>
        {(wideOrientations.length > 0 || readingNotes.length > 0 || readingSets.length > 0) && <h3 lang={labelLocale}>{titles.meaning}</h3>}
        <MeaningOverview orientations={readingSets.length ? orientations : [...orientations, ...readingOrientations.filter(hasWords)]}
          relations={relations} locale={locale} labels={labelLocale} links={vocabularyLinks} />
        {readingSets.length > 0 && <ReadingOverview groups={readingSets} comparison={readingComparison(character, readingSets, locale)}
          relations={relations} locale={locale} labels={labelLocale} links={vocabularyLinks} />}
        {!readingSets.length && readingNotes.map(({ pinyin, paragraphs }, index) => <div key={index}>
          {overview.readings.length > 1 && <h4>{pinyin}</h4>}
          {paragraphs.map((paragraph, line) => <CharacterMarkdown key={line} markdown={paragraph} />)}
        </div>)}
        {recognitionNotes.map((note, index) => <CharacterMarkdown key={index} markdown={note} />)}
        <h3 lang={labelLocale}>{titles.facts}</h3>
        <CharacterOverviewTable overview={overview} locale={labelLocale} showHanViet={locale === "vi"} outsideRadical={outsideRadical} />
      </>
    ),
  }];
  const structureBlocks: { title: string; content: ReactNode }[] = [];
  if (selectedForm.components || structureNotes.length || shownComponents.length) structureBlocks.push({
    title: titles.form, content: <>
      {shownComponents.length < 2 && selectedForm.components
        && <p className={styles.structureFormula} lang="zh">{selectedForm.components}</p>}
      <FormulaCard glyph={selectedForm.glyph} components={shownComponents} strokeCount={selectedForm.strokeCount} locale={locale} labels={labelLocale} />
      {structureNotes.map((note, index) => <CharacterMarkdown key={index} markdown={note} />)}
      {shownComponents.length > 0 && <ComponentCards components={shownComponents} locale={locale} labels={labelLocale} />}
    </>,
  });
  if (distinctions.length || relations.some(relation => relation.contrast)) structureBlocks.push({
    title: titles.confusables, content: <>
      {distinctionLead.map((note, index) => <CharacterMarkdown key={index} markdown={note} />)}
      <ConfusableTable glyph={selectedForm.glyph} pinyin={pinyin} components={shownComponents} relations={relations} locale={locale} labels={labelLocale}
        targetFeature={localized(targetNote, locale)}
        targetExampleRefs={list(object(object(character.relationship_modules).confusables).target_example_relation_refs)}
        links={vocabularyLinks} />
      {distinctions.slice(distinctionLead.length).map((note, index) => <CharacterMarkdown key={index} markdown={note} />)}
    </>,
  });
  if (code || source || guidance.length || strokeTables.length || strokeRows.length) structureBlocks.push({
    title: titles.writing, content: <>
      {!strokeRows.length && (fixturePreview || authoredStrokeTable) && notes.length > 0 ? (
        notes.map((note, index) => <CharacterMarkdown key={index} markdown={note} />)
      ) : <>
        {selectedForm.strokeCount !== null && !notes.length && <p>{ui.count} · <strong>{selectedForm.strokeCount}</strong></p>}
        {source && <p>{ui.standard} · {sourceUrl ? <a href={sourceUrl}>{string(source.title)}</a> : string(source.title)}
          {standard.authority_locator ? ` · ${string(standard.authority_locator)}` : ""}</p>}
        {notes.map((note, index) => <CharacterMarkdown key={index} markdown={note} />)}
        {strokeTables.map(({ title, lines }, index) => (
          <div key={index}>
            <h3>{title}</h3>
            <div className="character-content-table character-stroke-table">
              <table aria-label={title}>
                <thead lang={labelLocale}><tr><th scope="col">{ui.order}</th><th scope="col">{ui.stroke}</th>
                  <th scope="col">{tableCopy[labelLocale].description}</th></tr></thead>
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
          <StrokeTable code={strokes.join("")} strokeRows={strokeRows} locale={locale} labels={labelLocale} />
        )}
      </>}
      <GuidanceLists items={guidance} locale={locale} labels={labelLocale} />
    </>,
  });
  if (structureBlocks.length) sections.push({
    id: "construction", label: `II. ${titles.structure}`, content: <NumberedBlocks blocks={structureBlocks} lang={labelLocale} />,
  });
  const moreBlocks: NumberedBlock[] = [];
  if (words.length || phrases.length) moreBlocks.push({
    title: titles.words, content: heading => <WordTable heading={heading} words={words} phrases={phrases} groups={readingSets} locale={locale} labels={labelLocale} links={vocabularyLinks} />,
  });
  moreBlocks.push(...deepBlocks(historyKeys));
  if (relatedMarkdown || related.length) moreBlocks.push({
    title: ui.related, content: relatedMarkdown ? <CharacterMarkdown markdown={relatedMarkdown} /> : related,
  });
  moreBlocks.push(...deepBlocks(otherDeepKeys));
  if (moreBlocks.length) sections.push({
    id: "history", label: `${structureBlocks.length ? "III" : "II"}. ${titles.more}`,
    // Only the Vietnamese title reads on into the character itself.
    overview: labelLocale === "vi", content: <NumberedBlocks blocks={moreBlocks} lang={labelLocale} />,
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
      banner={fixturePreview ? "Preview · Character JSON v2" : characterCatalogHref ? undefined : showingReview ? frame.adminFullTextPreview : frame.adminPreview}
      knowledgeHref={knowledgeHref}
      characterCatalogHref={characterCatalogHref}
      headerAction={headerAction}
      bannerActions={Object.keys(reviewText).length > 0 && (
        <div className={styles.switcher} role="group" aria-label={frame.previewSource}>
          <button type="button" aria-pressed={showingReview} onClick={() => setView("review")}>{frame.fullText}</button>
          <button type="button" aria-pressed={!showingReview} onClick={() => setView("knowledge")}>{frame.structuredData}</button>
        </div>
      )}
      activeGlyph={selectedForm.glyph}
      pinyin={pinyin}
      hanViet={hanViet}
      formLinks={overview.forms.length > 1
        ? overview.forms.filter(form => form !== selectedForm).map(form => (
          <button key={form.glyph} type="button" className={styles.formLink} onClick={() => setSelectedGlyph(form.glyph)}>
            {characterScriptLabel(form.scripts, labelLocale)} <b lang="zh">{form.glyph}</b>
          </button>
        ))
        : script && <span>{script}</span>}
      summary={!showingReview && !readingSets.length && !wideOrientations.length && summary ? <CharacterMarkdownInline text={summary} /> : undefined}
      cue={!showingReview && cue ? <CharacterMarkdownInline text={cue} /> : undefined}
      review={showingReview ? frame.reviewNote : undefined}
      locale={locale}
      userLanguage={userLanguage}
      onLanguageSelect={onLanguageSelect}
      sections={showingReview ? characterLearnerReviewSections(reviewMarkdown, ui.overview) : sections}
      writingFormLabel={characterScriptLabel(selectedForm.scripts, userLanguage)}
      facts={[
        { label: frame.pinyin, value: pinyin },
        { label: frame.hanViet, value: hanViet },
        { label: frame.structure, value: (selectedForm.structureCode || selectedForm.structureLabel || selectedForm.components)
          && <CharacterStructure code={selectedForm.structureCode} name={characterStructureLabel(selectedForm, userLanguage)}
            formula={selectedForm.components} /> },
        { label: frame.radical, value: selectedForm.radical },
        { label: frame.strokes, value: selectedForm.strokeCount },
      ]}
    />
  );
}
