"use client";

import Link from "next/link";
import { Fragment, useState } from "react";
import { splitMistakeMark } from "@/lib/vocabularyMistakeMark";
import VocabularyRichText, { VocabularyRichInline } from "./VocabularyRichText";
import type {
  VocabularyExample,
  VocabularyLexicalRelation,
  VocabularyQuickDistinction,
  VocabularyReadingItem,
  VocabularyRelationTarget,
} from "@/lib/vocabularyDetail";
import { splitClassifierNote } from "@/lib/classifierNote";
import { exampleTurns } from "@/lib/exampleTurns";
import type { VocabularyWordLinks } from "@/lib/vocabularyWordLinks";
import styles from "./VocabularyRichSupport.module.css";

type Props = {
  item: VocabularyReadingItem;
  sourceExpression: string;
  wordLinks?: VocabularyWordLinks;
  labels: {
    usage: string;
    nuanceContext: string;
    memoryTip: string;
    constructions: string;
    collocations: string;
    classifiers: string;
    example: string;
    translationEquivalent: string;
    synonyms: string;
    nearSynonyms: string;
    antonyms: string;
    relatedWords: string;
    quickDistinction: string;
    commonMistakes: string;
    relatedKnowledge: string;
    practice: string;
    showMore: string;
    collapse: string;
  };
};


/** Preserve authored comparison Hanzi, pinyin and safe Markdown emphasis. */
function ComparisonInline({ text }: { text: string }) {
  return <VocabularyRichInline text={text} />;
}

function LearnerExample({ example }: { example: VocabularyExample }) {
  return (
    <div className={styles.exampleItem}>
      {exampleTurns(example.chineseText, example.pinyinText, example.translationText).map((turn, index) => (
        <Fragment key={index}>
          <span className={styles.exampleChinese} data-example-turn={index}>{turn.chinese}</span>
          {turn.pinyin ? <span className={styles.examplePinyin}>{turn.pinyin}</span> : null}
          {turn.translation ? (
            <span className={styles.exampleTranslation}><LearnerInline text={turn.translation} /></span>
          ) : null}
        </Fragment>
      ))}
      {example.learnerExplanation ? <small><LearnerInline text={example.learnerExplanation} /></small> : null}
    </div>
  );
}

/** Expression, pinyin and translation of a comparison or mistake example, one speaker after another. */
function CompactExample({ expression, pinyin, translation, prefix = "", kind = "distinction" }: {
  expression: string;
  pinyin?: string | null;
  translation?: string | null;
  prefix?: string;
  kind?: "distinction" | "mistake";
}) {
  const mistake = kind === "mistake";
  return exampleTurns(expression, pinyin, translation).map((turn, index) => (
    <Fragment key={index}>
      <b className={mistake ? styles.mistakeExpression : undefined} data-example-turn={index}>
        {index === 0 ? prefix : ""}{turn.chinese}
      </b>
      {turn.pinyin ? <small className={mistake ? styles.mistakePinyin : styles.distinctionPinyin}>{turn.pinyin}</small> : null}
      {turn.translation ? (
        <small className={mistake ? styles.mistakeTranslation : styles.distinctionTranslation}><ComparisonInline text={turn.translation} /></small>
      ) : null}
    </Fragment>
  ));
}

/** The word itself, linked to its own page when that page is published. */
function LinkedWord({ word, pinyin, wordLinks }: {
  word: string;
  pinyin?: string | null;
  wordLinks?: VocabularyWordLinks;
}) {
  const href = wordLinks?.[`${word} ${pinyin}`] ?? wordLinks?.[word];
  return href ? <Link href={href} prefetch={false} className={styles.wordLink}>{word}</Link> : word;
}

function RelationTarget({
  target,
  sourceRelationContext,
  wordLinks,
}: {
  target: VocabularyRelationTarget;
  wordLinks?: VocabularyWordLinks;
  sourceRelationContext?: string | null;
}) {
  return (
    <div className={styles.relationItem}>
      <div>
        <strong><LinkedWord word={target.displayForm} pinyin={target.pronunciation} wordLinks={wordLinks} /></strong>
        <span> · {target.pronunciation} — {target.shortLabel}</span>
      </div>
      {sourceRelationContext ? (
        <div className={styles.sourceRelationContext}>
          <LearnerProse text={sourceRelationContext} keyPrefix="source-relation-context" />
        </div>
      ) : null}
    </div>
  );
}


function normalizedLearnerProse(value: string | null | undefined): string | null {
  const normalized = value?.replace(/\s+/gu, " ").trim();
  return normalized || null;
}

function distinctLearnerProse(
  candidate: string | null | undefined,
  ...existingValues: Array<string | null | undefined>
): string | null {
  const normalized = normalizedLearnerProse(candidate);
  if (!candidate || !normalized) return null;
  return existingValues.some((value) => normalizedLearnerProse(value) === normalized)
    ? null
    : candidate;
}

/** Render author-supplied Markdown emphasis as typography, without rewriting copy. */
export function LearnerInline({ text }: { text: string }) {
  return <VocabularyRichInline text={text} />;
}

function LearnerProse({ text }: { text: string; keyPrefix: string }) {
  return <VocabularyRichText text={text} />;
}

function RelationGroup({
  relations,
  relationType,
  label,
  wordLinks,
}: {
  wordLinks?: VocabularyWordLinks;
  relations: VocabularyLexicalRelation[];
  relationType: VocabularyLexicalRelation["relationType"];
  label: string;
}) {
  const rows = relations.filter((relation) => relation.relationType === relationType);
  if (rows.length === 0) return null;
  return (
    <section className={styles.supportBlock} data-vocabulary-module={relationType}>
      <h4>{label}</h4>
      <div className={styles.relationList}>
        {rows.map((relation, index) => (
          <RelationTarget
            key={relation.target.displayForm + relation.target.pronunciation + index}
            target={relation.target}
            sourceRelationContext={relation.sourceRelationContext}
            wordLinks={wordLinks}
          />
        ))}
      </div>
    </section>
  );
}

const COMPARISON_LABELS = {
  zh: { differences: "主要区别", examples: "例子", moreExamples: "其他例子" },
  vi: { differences: "Khác biệt chính", examples: "Ví dụ", moreExamples: "Ví dụ khác" },
  en: { differences: "Key differences", examples: "Examples", moreExamples: "More examples" },
};

/**
 * One table per word pair: dimensions, paired examples and single-sentence
 * examples share the same columns, so the two words are named only once.
 */
function StructuredComparison({
  distinction,
  sourceExpression,
  targetDisplayForm,
  wordLinks,
}: {
  wordLinks?: VocabularyWordLinks;
  distinction: VocabularyQuickDistinction;
  sourceExpression: string;
  targetDisplayForm: string;
}) {
  const locale = distinction.contentLocale;
  const zh = locale === "zh";
  const copy = COMPARISON_LABELS[locale === "zh" || locale === "vi" ? locale : "en"];
  const contrast = distinction.contrastExamples;
  const hasRows = distinction.comparisonRows.length > 0;
  const hasExamples = contrast.length > 0 || distinction.contextExamples.length > 0;
  const hasSections = distinction.presentationMode === "sections" && (distinction.contentSections?.length ?? 0) > 0;

  // Authors often repeat the short guidance as a table row. Show it once.
  const sourceGuidance = distinctLearnerProse(
    distinction.sourceUseWhen,
    ...distinction.comparisonRows.map((row) => row.sourceText),
  );
  const targetGuidance = distinctLearnerProse(
    distinction.targetUseWhen,
    ...distinction.comparisonRows.map((row) => row.targetText),
  );

  const targetWord = (
    <LinkedWord word={targetDisplayForm} pinyin={distinction.participant?.pronunciation} wordLinks={wordLinks} />
  );
  const wordHeader = (side: "source" | "target", term: string, guidance: string | null) => (
    <div role="columnheader" data-side={side}>
      <strong>{side === "target" ? targetWord : term}</strong>
      {guidance ? <p className={styles.comparisonGuidance}><ComparisonInline text={guidance} /></p> : null}
    </div>
  );
  const exampleCell = (
    side: "source" | "target",
    expression: string,
    pinyin: string | null,
    translation: string | null,
  ) => (
    <div role="cell" data-side={side} className={styles.comparisonCellExamples}>
      <CompactExample expression={expression} pinyin={pinyin} translation={!zh && translation ? translation : null} />
    </div>
  );

  // A remark stays where the approved copy prints it: a full-width row just before its example.
  const remarkRow = (key: string, text: string) => (
    <div className={styles.comparisonRow} role="row" key={key} data-comparison-text-before="true">
      <div role="cell" aria-colspan={hasRows ? 3 : 2} className={styles.comparisonTextBefore}><ComparisonInline text={text} /></div>
    </div>
  );
  const contrastRows = contrast.map((example, index) => (
    <Fragment key={`contrast-${index}`}>
      {example.textBefore ? remarkRow("before", example.textBefore) : null}
      <div className={styles.comparisonRow} role="row" data-comparison-contrast-examples="true">
        {hasRows ? (
          <div className={styles.comparisonRowLabel} role="rowheader">
            <strong>{contrast.length > 1 ? `${copy.examples} ${index + 1}` : copy.examples}</strong>
          </div>
        ) : null}
        {exampleCell("source", example.sourceExpression, example.sourcePinyin, example.sourceTranslation)}
        {exampleCell("target", example.targetExpression, example.targetPinyin, example.targetTranslation)}
      </div>
    </Fragment>
  ));
  // Single sentences share one row, until a remark opens the next one.
  const contextGroups = distinction.contextExamples.reduce<VocabularyQuickDistinction["contextExamples"][]>((groups, example) => {
    if (!groups.length || example.textBefore) groups.push([]);
    groups[groups.length - 1].push(example);
    return groups;
  }, []);
  const contextRows = contextGroups.map((examples, groupIndex) => (
    <Fragment key={`context-${groupIndex}`}>
      {examples[0].textBefore ? remarkRow("before", examples[0].textBefore) : null}
      <div className={styles.comparisonRow} role="row" data-comparison-context-examples="true">
        {hasRows ? (
          <div className={styles.comparisonRowLabel} role="rowheader">
            <strong>{contrast.length > 0 || groupIndex > 0 ? copy.moreExamples : copy.examples}</strong>
          </div>
        ) : null}
        <div role="cell" aria-colspan={2} className={styles.comparisonContextExamples}>
          {examples.map((example, index) => (
            <div key={index} className={styles.comparisonCellExamples}>
              <CompactExample expression={example.chinese} pinyin={example.pinyin} translation={example.translation} />
            </div>
          ))}
        </div>
      </div>
    </Fragment>
  ));

  return (
    <details className={`${styles.structuredDistinction} ${styles.v5StructuredComparison}`} open>
      <summary className={styles.distinctionSummary}>
        <span>{sourceExpression}</span><span aria-hidden="true"> ↔ </span><span>{targetDisplayForm}</span>
      </summary>
      {distinction.learnerExplanation ? (
        <p className={styles.distinctionIntro}><ComparisonInline text={distinction.learnerExplanation} /></p>
      ) : null}
      {!hasRows && (sourceGuidance || targetGuidance) ? (
        <div className={styles.distinctionCompareGrid}>
          <section className={styles.distinctionCard}>
            <strong className={styles.distinctionTerm}>{sourceExpression}</strong>
            {sourceGuidance ? <p className={styles.distinctionUse}><ComparisonInline text={sourceGuidance} /></p> : null}
          </section>
          <section className={styles.distinctionCard}>
            <strong className={styles.distinctionTerm}>{targetWord}</strong>
            {targetGuidance ? <p className={styles.distinctionUse}><ComparisonInline text={targetGuidance} /></p> : null}
          </section>
        </div>
      ) : null}
      {hasSections ? (
        <section className={styles.comparisonFrame} data-comparison-section="differences" data-comparison-mode="sections">
          <h5 className={styles.comparisonSectionHeading}>{copy.differences}</h5>
          {distinction.contentSections!.map((section) => (
            <article key={section.sectionKey} className={styles.comparisonContentSection} data-comparison-content-section={section.sectionKey}>
              <h6 className={styles.comparisonContentSectionHeading}><ComparisonInline text={section.heading} /></h6>
              <div className={styles.comparisonContentSectionText}><ComparisonInline text={section.text} /></div>
            </article>
          ))}
        </section>
      ) : null}
      {hasRows ? (
        <div className={styles.comparisonFrame} role="table" aria-label={`${sourceExpression} / ${targetDisplayForm}`}>
          <div role="rowgroup" data-comparison-section="differences">
            <div className={styles.comparisonRow} role="row" data-comparison-header="true">
              <div className={styles.comparisonCorner} role="columnheader">{copy.differences}</div>
              {wordHeader("source", sourceExpression, sourceGuidance)}
              {wordHeader("target", targetDisplayForm, targetGuidance)}
            </div>
            {distinction.comparisonRows.map((row) => (
              <div className={styles.comparisonRow} role="row" key={row.rowKey}>
                <div className={styles.comparisonRowLabel} role="rowheader"><strong>{row.label}</strong></div>
                <div role="cell" data-side="source"><ComparisonInline text={row.sourceText} /></div>
                <div role="cell" data-side="target"><ComparisonInline text={row.targetText} /></div>
              </div>
            ))}
          </div>
          {hasExamples ? (
            <div role="rowgroup" data-comparison-section="examples">
              {contrastRows}
              {contextRows}
            </div>
          ) : null}
        </div>
      ) : hasExamples ? (
        <section className={styles.comparisonFrame} data-comparison-section="examples">
          <h5 className={styles.comparisonSectionHeading}>{copy.examples}</h5>
          <div
            className={styles.comparisonPairs}
            role="table"
            aria-label={`${sourceExpression} / ${targetDisplayForm} — ${copy.examples}`}
          >
            {contrast.length > 0 ? (
              <div className={styles.comparisonRow} role="row" data-comparison-header="true">
                {wordHeader("source", sourceExpression, null)}
                {wordHeader("target", targetDisplayForm, null)}
              </div>
            ) : null}
            {contrastRows}
            {contextRows}
          </div>
        </section>
      ) : null}
      {distinction.closingNote ? (
        <p className={styles.comparisonClosingNote} data-comparison-closing-note="true">
          <ComparisonInline text={distinction.closingNote} />
        </p>
      ) : null}
    </details>
  );
}

export default function VocabularyRichSupport({ item, sourceExpression, wordLinks, labels }: Props) {
  const [examplesExpanded, setExamplesExpanded] = useState(false);
  const [collocationsExpanded, setCollocationsExpanded] = useState(false);
  const visibleExamples = examplesExpanded ? item.examples : item.examples.slice(0, 3);
  const visibleCollocations = collocationsExpanded
    ? item.collocations
    : item.collocations.slice(0, 6);

  // Knowledge owns these two distinct learner roles. A usage note must
  // never be repurposed as translation guidance merely because translations
  // are present. The source prose stays verbatim and in its authored module.
  const usageRows = [
    item.usage?.context,
    item.usageNote,
  ].reduce<string[]>((rows, candidate) => {
    const distinct = distinctLearnerProse(
      candidate,
      item.fullExplanation,
      ...rows,
    );
    if (distinct) rows.push(distinct);
    return rows;
  }, []);
  const nuanceRows = [
    item.usageContext,
    item.socialContext,
    item.pragmaticExplanation,
  ].reduce<string[]>((rows, candidate) => {
    const distinct = distinctLearnerProse(
      candidate,
      item.fullExplanation,
      ...usageRows,
      ...rows,
    );
    if (distinct) rows.push(distinct);
    return rows;
  }, []);

  const hasRichSupport = Boolean(
    usageRows.length > 0
    || nuanceRows.length
    || item.translationEquivalents.length
    || item.collocations.length
    || item.classifiers.length
    || item.constructions.length
    || item.examples.length
    || item.lexicalRelations.length
    || item.relatedWords.length
    || item.quickDistinctions.length
    || item.commonMistakes.length
    || item.memoryTip
    || item.knowledgeLinks.length
    || item.practiceLinks.length
  );

  if (!hasRichSupport) return null;

  return (
    <div className={styles.supportStack}>
      {usageRows.length > 0 ? (
        <section className={styles.supportBlock} data-vocabulary-module="usage">
          <h4>{labels.usage}</h4>
          {usageRows.map((row, index) => (
            <LearnerProse
              key={`${item.publicId}-usage-${index}`}
              text={row}
              keyPrefix={`${item.publicId}-usage-${index}`}
            />
          ))}
        </section>
      ) : null}

      {item.translationEquivalents.length > 0 ? (
        <section className={styles.translationDetails} data-vocabulary-module="translations">
          <h4>{labels.translationEquivalent}</h4>
          <div className={styles.translationList}>
            {item.translationEquivalents.map((translation) => (
              <div key={translation.publicId} className={styles.translationItem}>
                <strong>{translation.expression}</strong>
                {translation.contextRestriction ? (
                  <span className={styles.translationContext}>
                    <span aria-hidden="true">— </span>
                    <LearnerInline text={translation.contextRestriction} />
                  </span>
                ) : null}
                {translation.mismatchNote ? (
                  <small className={styles.translationMismatch}>
                    <LearnerInline text={translation.mismatchNote} />
                  </small>
                ) : null}
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {nuanceRows.length > 0 ? (
        <section className={styles.supportBlock} data-vocabulary-module="nuance-context">
          <h4>{labels.nuanceContext}</h4>
          {nuanceRows.map((row, index) => (
            <LearnerProse
              key={`${item.publicId}-nuance-${index}`}
              text={row}
              keyPrefix={`${item.publicId}-nuance-${index}`}
            />
          ))}
        </section>
      ) : null}

      {item.collocations.length > 0 ? (
        <section className={styles.supportBlock} data-vocabulary-module="common-combinations">
          <h4>{labels.collocations}</h4>
          <div className={styles.collocationList}>
            {visibleCollocations.map((collocation) => (
              <div key={collocation.publicId} className={styles.collocationItem}>
                <b className={styles.collocationExpression}>{collocation.expression}</b>
                {collocation.learnerMeaning ? (
                  <span className={styles.collocationMeaning}><LearnerInline text={collocation.learnerMeaning} /></span>
                ) : null}
                {collocation.examples.length > 0 ? (
                  <div className={styles.constructionExamples}>
                    {collocation.examples.map((example) => (
                      <LearnerExample key={example.publicId} example={example} />
                    ))}
                  </div>
                ) : null}
              </div>
            ))}
          </div>
          {item.collocations.length > 6 ? (
            <button
              type="button"
              className={styles.expandButton}
              aria-expanded={collocationsExpanded}
              onClick={() => setCollocationsExpanded((value) => !value)}
            >
              {collocationsExpanded ? labels.collapse : labels.showMore}
            </button>
          ) : null}
        </section>
      ) : null}

      {item.classifiers.length > 0 ? (
        <section className={styles.classifierBlock} data-vocabulary-module="measure-words">
          <h4>{labels.classifiers}</h4>
          <div className={styles.classifierList}>
            {item.classifiers.map((classifier) => {
              const { pinyin, explanation } = splitClassifierNote(classifier.learnerNote);
              return (
                <div key={classifier.publicId} className={styles.classifierItem}>
                  <div className={styles.classifierHead}>
                    <strong lang="zh-CN">{classifier.expression}</strong>
                    {pinyin ? <span className={styles.classifierPinyin} lang="zh-Latn">{pinyin}</span> : null}
                  </div>
                  {explanation ? (
                    <LearnerProse text={explanation} keyPrefix={`${classifier.publicId}-note`} />
                  ) : null}
                </div>
              );
            })}
          </div>
        </section>
      ) : null}

      {item.constructions.length > 0 ? (
        <section className={styles.supportBlock} data-vocabulary-module="usage-patterns">
          <h4>{labels.constructions}</h4>
          <div className={styles.constructionList}>
            {item.constructions.map((construction) => (
              <div key={construction.publicId} className={styles.constructionItem}>
                <strong className={styles.constructionPattern}>{construction.patternText}</strong>
                {construction.explanation ? (
                  <LearnerProse
                    text={construction.explanation}
                    keyPrefix={`${construction.publicId}-explanation`}
                  />
                ) : null}
                {construction.examples.length > 0 ? (
                  <div className={styles.constructionExamples}>
                    {construction.examples.map((example) => (
                      <LearnerExample key={example.publicId} example={example} />
                    ))}
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {item.examples.length > 0 ? (
        <section className={styles.supportBlock} data-vocabulary-module="examples">
          <h4>{labels.example}</h4>
          <div className={styles.exampleList}>
            {visibleExamples.map((example) => (
              <LearnerExample key={example.publicId} example={example} />
            ))}
          </div>
          {item.examples.length > 3 ? (
            <button
              type="button"
              className={styles.expandButton}
              aria-expanded={examplesExpanded}
              onClick={() => setExamplesExpanded((value) => !value)}
            >
              {examplesExpanded ? labels.collapse : labels.showMore}
            </button>
          ) : null}
        </section>
      ) : null}

      <RelationGroup relations={item.lexicalRelations} relationType="synonym" label={labels.synonyms} wordLinks={wordLinks} />
      <RelationGroup relations={item.lexicalRelations} relationType="near_synonym" label={labels.nearSynonyms} wordLinks={wordLinks} />
      <RelationGroup relations={item.lexicalRelations} relationType="antonym" label={labels.antonyms} wordLinks={wordLinks} />

      {item.relatedWords.length > 0 ? (
        <section className={styles.supportBlock} data-vocabulary-module="related-words">
          <h4>{labels.relatedWords}</h4>
          <div className={styles.relationList}>
            {item.relatedWords.map((related, index) => (
              <RelationTarget
                key={related.target.displayForm + related.target.pronunciation + index}
                target={related.target}
                wordLinks={wordLinks}
              />
            ))}
          </div>
        </section>
      ) : null}

      {item.quickDistinctions.length > 0 ? (
        <section className={styles.distinctionBlock} data-vocabulary-module="word-comparison">
          <h4>{labels.quickDistinction}</h4>
          <div className={styles.distinctionList}>
            {item.quickDistinctions.map((distinction) => {
              const targetDisplayForm = distinction.participant?.displayForm ?? distinction.targetExpression;

              // New structured comparisons use the exact authored row inventory.
              // Keep the legacy rendering branch below byte-for-byte for 懂 and older entries.
              const hasExtendedComparison = distinction.comparisonRows.length > 0
                || distinction.presentationMode === "sections"
                || distinction.contextExamples.length > 0 || Boolean(distinction.closingNote);
              if (hasExtendedComparison) {
                return (
                  <StructuredComparison
                    key={distinction.publicId}
                    distinction={distinction}
                    sourceExpression={sourceExpression}
                    targetDisplayForm={targetDisplayForm}
                    wordLinks={wordLinks}
                  />
                );
              }
              const structured = Boolean(distinction.sourceUseWhen && distinction.targetUseWhen);
              if (!structured) {
                return (
                  <div key={distinction.publicId} className={styles.distinctionItem}>
                    <strong><LinkedWord word={targetDisplayForm} pinyin={distinction.participant?.pronunciation} wordLinks={wordLinks} /></strong>
                    {distinction.learnerExplanation ? <p><LearnerInline text={distinction.learnerExplanation} /></p> : null}
                  </div>
                );
              }
              return (
                <details key={distinction.publicId} className={styles.structuredDistinction}>
                  <summary className={styles.distinctionSummary}>
                    <span>{sourceExpression}</span><span aria-hidden="true"> ↔ </span><span>{targetDisplayForm}</span>
                  </summary>
                  {distinction.learnerExplanation ? (
                    <p className={styles.distinctionIntro}><LearnerInline text={distinction.learnerExplanation} /></p>
                  ) : null}
                  <div className={`${styles.distinctionCompareGrid} ${styles.distinctionCompareGridSynced}`}>
                    <section className={styles.distinctionCard}>
                      <div className={styles.distinctionCardHeading}>
                        <strong className={styles.distinctionTerm}>{sourceExpression}</strong>
                      </div>
                      <p className={styles.distinctionUse}><LearnerInline text={distinction.sourceUseWhen!} /></p>
                      <div className={styles.distinctionExamples}>
                        {distinction.contrastExamples.map((example, index) => (
                          <span key={distinction.publicId + "-source-" + index}>
                            <CompactExample expression={example.sourceExpression} pinyin={example.sourcePinyin} translation={example.sourceTranslation} />
                          </span>
                        ))}
                      </div>
                    </section>
                    <section className={styles.distinctionCard}>
                      <div className={styles.distinctionCardHeading}>
                        <strong className={styles.distinctionTerm}><LinkedWord word={targetDisplayForm} pinyin={distinction.participant?.pronunciation} wordLinks={wordLinks} /></strong>
                      </div>
                      <p className={styles.distinctionUse}><LearnerInline text={distinction.targetUseWhen!} /></p>
                      <div className={styles.distinctionExamples}>
                        {distinction.contrastExamples.map((example, index) => (
                          <span key={distinction.publicId + "-target-" + index}>
                            <CompactExample expression={example.targetExpression} pinyin={example.targetPinyin} translation={example.targetTranslation} />
                          </span>
                        ))}
                      </div>
                    </section>
                  </div>
                </details>
              );
            })}
          </div>
        </section>
      ) : null}

      {item.commonMistakes.length > 0 ? (
        <section className={styles.mistakeBlock} data-vocabulary-module="common-mistakes">
          <h4>{labels.commonMistakes}</h4>
          {item.commonMistakesNote ? (
            <div className={styles.mistakeNote} data-common-mistakes-note="true">
              <LearnerProse text={item.commonMistakesNote} keyPrefix={`${item.publicId}-mistakes-note`} />
            </div>
          ) : null}
          <div className={styles.mistakeList}>
            {item.commonMistakes.map((mistake) => {
              const marked = mistake.incorrectExpression ? splitMistakeMark(mistake.incorrectExpression) : null;
              const incorrect = marked ? (
                <span key="incorrect" data-mistake-mark={marked.mark === "△" ? "possible" : undefined}>
                  <CompactExample kind="mistake" prefix={`${marked.mark} `} expression={marked.expression} pinyin={mistake.incorrectPinyin} translation={mistake.incorrectTranslation} />
                </span>
              ) : null;
              const correct = mistake.correctExpression ? (
                <strong key="correct">
                  <CompactExample kind="mistake" prefix="✓ " expression={mistake.correctExpression} pinyin={mistake.correctPinyin} translation={mistake.correctTranslation} />
                </strong>
              ) : null;
              return (
                <article key={mistake.publicId} className={styles.mistakeItem}>
                  <div className={styles.mistakeContrast}>
                    {/* Approved copies print ✕ before ✓, but ✓ before △. Explanations say "the first sentence". */}
                    {marked?.mark === "△" ? [correct, incorrect] : [incorrect, correct]}
                  </div>
                  {mistake.learnerExplanation ? (
                    <LearnerProse text={mistake.learnerExplanation} keyPrefix={`${mistake.publicId}-explanation`} />
                  ) : null}
                </article>
              );
            })}
          </div>
        </section>
      ) : null}

      {item.memoryTip ? (
        <section className={styles.supportBlock} data-vocabulary-module="memory-tip">
          <h4>{labels.memoryTip}</h4>
          <LearnerProse text={item.memoryTip} keyPrefix={`${item.publicId}-memory-tip`} />
        </section>
      ) : null}

      {item.knowledgeLinks.length > 0 ? (
        <section className={styles.supportBlock} data-vocabulary-module="related-knowledge">
          <h4>{labels.relatedKnowledge}</h4>
          <div className={styles.relationList}>
            {item.knowledgeLinks.map((link) => (
              <div key={link.publicId} className={styles.relationItem}>
                <strong>{link.targetLabel}</strong>
                {link.targetSubtitle ? <p>{link.targetSubtitle}</p> : null}
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {item.practiceLinks.length > 0 ? (
        <section className={styles.supportBlock} data-vocabulary-module="practice">
          <h4>{labels.practice}</h4>
          <div className={styles.relationList}>
            {item.practiceLinks.map((link) => (
              <div key={link.publicId} className={styles.practiceItem}>
                <strong>{link.targetLabel}</strong>
                {link.targetSubtitle ? <p>{link.targetSubtitle}</p> : null}
              </div>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
