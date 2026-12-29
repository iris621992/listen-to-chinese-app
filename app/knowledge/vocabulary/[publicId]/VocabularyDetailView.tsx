"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import type { InterfaceTextDirection } from "@/lib/interfaceLocaleRegistry";
import type { KnowledgeLanguage } from "@/lib/knowledgeLanguage";
import type { VocabularyCharacterOccurrence } from "@/lib/vocabularyCharacterDelivery";
import type {
  VocabularyDetail,
  VocabularyReadingItem,
} from "@/lib/vocabularyDetail";
import { vocabularySenseHeading } from "@/lib/vocabularySenseHeading";
import { posLabel } from "@/lib/vocabularyPosLabels";
import { readingIdForVocabularyHash, readingPosTargets } from "@/lib/vocabularyReadingPosNavigation";
import KnowledgeLanguageToggle from "./KnowledgeLanguageToggle";
import VocabularyCharacterRail from "./VocabularyCharacterRail";
import VocabularyPronunciationMeta from "./VocabularyPronunciationMeta";
import VocabularyRichSupport, { LearnerInline } from "./VocabularyRichSupport";
import VocabularyStickyNav from "./VocabularyStickyNav";
import SavedItemButton from "@/components/SavedItemButton";
import {
  knowledgeLanguageUserLabel,
  vocabularyDetailLabelsFor,
} from "./VocabularyDetailLabels";
import type { VocabularyWordLinks } from "@/lib/vocabularyWordLinks";
import styles from "./VocabularyDetail.module.css";

type VocabularyNavItem = {
  label: string;
  href: string;
  mobileOnly?: boolean;
};

type PosGroup = {
  key: string;
  posCode: string;
  items: VocabularyReadingItem[];
};

const REGION_LABELS: Record<string, Record<string, string>> = {
  mainland_mandarin: {
    en: "Mainland China",
    vi: "Trung Quốc đại lục",
    ar: "الصين القارية",
  },
};

const localizedCodeLabel = (
  code: string | null,
  localeCode: string,
  dictionary: Record<string, Record<string, string>>,
) => {
  if (!code) return null;
  return dictionary[code]?.[localeCode] ?? dictionary[code]?.en ?? null;
};

const proficiencyLabel = (
  systemCode: string,
  levelCode: string,
  fallbackLabel: string,
) => systemCode === "gf0025_2021"
  ? `${fallbackLabel}${levelCode}`
  : `${systemCode} ${levelCode}`;

const distinctProficiency = (
  rows: Array<{ levelSystemCode: string; levelCode: string }>,
) => rows.filter((row, index, allRows) => (
  allRows.findIndex((candidate) => (
    candidate.levelSystemCode === row.levelSystemCode
    && candidate.levelCode === row.levelCode
  )) === index
));

const groupByPartOfSpeech = (items: VocabularyReadingItem[]): PosGroup[] => {
  const groups: PosGroup[] = [];
  const groupsByCode = new Map<string, PosGroup>();

  for (const item of items) {
    const posCode = item.partOfSpeechCode ?? "unspecified";
    const existing = groupsByCode.get(posCode);
    if (existing) {
      existing.items.push(item);
      continue;
    }

    const group = {
      key: posCode,
      posCode,
      items: [item],
    };
    groupsByCode.set(posCode, group);
    groups.push(group);
  }

  return groups;
};

const distinctPosCodes = (items: VocabularyReadingItem[]) => [
  ...new Set(items.map((item) => item.partOfSpeechCode).filter((code): code is string => Boolean(code))),
];

const posAnchorMap = (pronunciationPublicId: string, groups: PosGroup[]) => {
  const anchors = new Map<string, string>();
  for (const group of groups) {
    if (group.posCode === "unspecified") continue;
    anchors.set(group.posCode, `#pos-${pronunciationPublicId}-${group.key}`);
  }
  return anchors;
};



type VocabularyDetailViewProps = {
  detail: VocabularyDetail;
  characters: VocabularyCharacterOccurrence[];
  interfaceLocaleCode: string;
  interfaceDirection: InterfaceTextDirection;
  knowledgeLanguage: KnowledgeLanguage;
  learnerContextQuery: Record<string, string>;
  practiceLink?: ReactNode;
  wordLinks?: VocabularyWordLinks;
};

export default function VocabularyDetailView({
  detail,
  characters,
  interfaceLocaleCode,
  interfaceDirection,
  knowledgeLanguage,
  learnerContextQuery,
  practiceLink,
  wordLinks,
}: VocabularyDetailViewProps) {
  const labels = vocabularyDetailLabelsFor(interfaceLocaleCode);
  const showHanViet = interfaceLocaleCode === "vi" && knowledgeLanguage === "user";
  const primaryPronunciation =
    detail.pronunciations.find((item) => item.isDefault) ?? detail.pronunciations[0];
  const primaryForm = detail.forms.find((form) => form.isPrimary) ?? detail.forms[0];
  const secondaryForms = detail.forms.filter((form) => form.publicId !== primaryForm.publicId);
  const allReadingItems = detail.pronunciations.flatMap((item) => item.readingItems);
  const allProficiency = distinctProficiency([
    ...detail.proficiency,
    ...detail.pronunciations.flatMap((pronunciation) => pronunciation.proficiency),
    ...allReadingItems.flatMap((item) => item.proficiency),
  ]);
  const headerProficiency = allProficiency;
  const singleSummary = allReadingItems.length === 1
    ? vocabularySenseHeading(allReadingItems[0])
    : null;
  const allPosCodes = distinctPosCodes(allReadingItems);
  const hasReadingNavigation = detail.pronunciations.length > 1;
  const [activeReadingId, setActiveReadingId] = useState(primaryPronunciation?.publicId ?? null);

  useEffect(() => {
    if (!hasReadingNavigation) return;
    const syncReading = () => {
      const hash = window.location.hash;
      setActiveReadingId((previous) =>
        readingIdForVocabularyHash(detail.pronunciations, hash, previous)
        ?? primaryPronunciation?.publicId
        ?? null,
      );
    };
    syncReading();
    window.addEventListener("hashchange", syncReading);
    return () => window.removeEventListener("hashchange", syncReading);
  }, [detail.pronunciations, hasReadingNavigation, primaryPronunciation?.publicId]);

  const activeReading = detail.pronunciations.find((reading) => reading.publicId === activeReadingId)
    ?? primaryPronunciation;
  const activePosTargets = activeReading
    ? readingPosTargets(activeReading)
    : [];
  const primaryGroups = primaryPronunciation
    ? groupByPartOfSpeech(primaryPronunciation.readingItems)
    : [];
  const primaryPosAnchors = primaryPronunciation
    ? posAnchorMap(primaryPronunciation.publicId, primaryGroups)
    : new Map<string, string>();
  const hasPosNavigation = !hasReadingNavigation
    && allPosCodes.length > 1
    && allPosCodes.every((code) => primaryPosAnchors.has(code));

  const navItems: VocabularyNavItem[] = hasReadingNavigation
    ? [
        ...detail.pronunciations.map((pronunciation) => ({
          label: pronunciation.pronunciation,
          href: `#reading-${pronunciation.publicId}`,
        })),
        ...activePosTargets.map((target) => ({
          label: posLabel(target.code, interfaceLocaleCode) ?? labels.partOfSpeech,
          href: target.href,
        })),
      ]
    : hasPosNavigation
      ? allPosCodes.map((code) => ({
          label: posLabel(code, interfaceLocaleCode) ?? labels.partOfSpeech,
          href: primaryPosAnchors.get(code)!,
        }))
      : [];

  if (characters.length > 0) {
    navItems.push({ label: labels.characters, href: "#characters", mobileOnly: true });
  }

  const characterLabels = {
    characters: labels.characters,
    radical: labels.radical,
    strokes: labels.strokes,
    hanViet: labels.hanViet,
    writingOpen: labels.writingOpen,
    writingReplay: labels.writingReplay,
    writingUnavailable: labels.writingUnavailable,
    writingSource: labels.writingSource,
  };

  return (
    <main className={styles.page} dir={interfaceDirection} data-demo-v837="true">
      <nav className={styles.breadcrumb} aria-label="Breadcrumb">
        <Link href={{ pathname: "/knowledge", query: learnerContextQuery }}>
          {labels.knowledge}
        </Link>
        <span aria-hidden="true">/</span>
        <span>{labels.vocabulary}</span>
        <span aria-hidden="true">/</span>
        <span className={styles.breadcrumbCurrent}>{detail.displayForm}</span>
      </nav>

      <VocabularyStickyNav
        headword={detail.displayForm}
        pronunciation={activeReading?.pronunciation ?? null}
        activeReadingHref={hasReadingNavigation && activeReading ? `#reading-${activeReading.publicId}` : null}
        readingsLabel={labels.readings}
        sectionsLabel={labels.sensesUsage}
        navItems={navItems}
        interfaceLocaleCode={interfaceLocaleCode}
        knowledgeLanguage={knowledgeLanguage}
        userLanguageLabel={knowledgeLanguageUserLabel(interfaceLocaleCode)}
      />

      <div className={styles.workspace}>
        <article
          id="vocabulary-entry-card"
          className={styles.entryCard}
          data-single-sense={singleSummary ? "true" : undefined}
        >
          <header id="vocabulary-entry-header" className={styles.entryHeader}>
            <div className={styles.headwordWrap}>
              <div className={styles.identityRow}>
                <h1 className={styles.headword}>{detail.displayForm}</h1>
                {activeReading ? (
                  <span className={styles.inlinePinyin}>{activeReading.pronunciation}</span>
                ) : null}
                {headerProficiency.map((row) => (
                  <span
                    key={row.levelSystemCode + row.levelCode}
                    className={styles.headerHskChip}
                  >
                    {row.levelSystemCode === "gf0025_2021"
                      ? `${labels.proficiency} ${row.levelCode}`
                      : `${row.levelSystemCode} ${row.levelCode}`}
                  </span>
                ))}
                {!hasReadingNavigation && allPosCodes.filter((code) => code !== "surname").map((code) => {
                  const label = posLabel(code, interfaceLocaleCode);
                  return label ? (
                    <span key={code} className={styles.headerPosChip}>{label}</span>
                  ) : null;
                })}
              </div>
              {(secondaryForms.length > 0 || (showHanViet && detail.hanViet?.text)) && primaryPronunciation ? (
                <div className={styles.headerSubmeta}>
                  <VocabularyPronunciationMeta
                    pronunciation={primaryPronunciation.pronunciation}
                    secondaryOnly
                    hanViet={showHanViet ? detail.hanViet?.text ?? null : null}
                    secondaryForms={secondaryForms}
                    proficiency={[]}
                    labels={{
                      hanViet: labels.hanViet,
                      traditional: labels.traditional,
                      simplified: labels.simplified,
                      writtenForm: labels.writtenForm,
                      proficiency: labels.proficiency,
                    }}
                  />
                </div>
              ) : null}

              {/* With several readings each note sits beside its own reading below. */}
              {!hasReadingNavigation && primaryPronunciation?.usage?.context ? (
                <p className={styles.pronunciationNote} data-vocabulary-pronunciation-note="true">
                  <LearnerInline text={primaryPronunciation.usage.context} />
                </p>
              ) : null}

              {hasReadingNavigation ? (
                <div className={styles.readingSelector} role="group" aria-label={labels.readings}>
                  {detail.pronunciations.map((pronunciation) => (
                    <a
                      key={pronunciation.publicId}
                      className={styles.readingButton}
                      href={`#reading-${pronunciation.publicId}`}
                      data-current={activeReading?.publicId === pronunciation.publicId ? "true" : undefined}
                      aria-current={activeReading?.publicId === pronunciation.publicId ? "true" : undefined}
                    >
                      <strong>{pronunciation.pronunciation}</strong>
                      <span>
                        {pronunciation.readingItems.length} {pronunciation.readingItems.length === 1 ? labels.sense : labels.senses}
                      </span>
                    </a>
                  ))}
                </div>
              ) : null}
            </div>
            <div className={styles.headerActions}>
              {practiceLink}
              <SavedItemButton kind="vocabulary" publicId={detail.publicId} locale={interfaceLocaleCode} headword={detail.displayForm} />
              <KnowledgeLanguageToggle
                value={knowledgeLanguage}
                userLanguageLabel={knowledgeLanguageUserLabel(interfaceLocaleCode)}
              />
            </div>
          </header>

          {!hasReadingNavigation && allReadingItems.length > 0 ? (
            <div className={styles.posSummary} aria-label={labels.partOfSpeech}>
              {allPosCodes.map((code) => {
                const count = allReadingItems.filter((item) => item.partOfSpeechCode === code).length;
                const learnerLabel = posLabel(code, interfaceLocaleCode);
                const anchor = primaryPosAnchors.get(code);
                if (!learnerLabel) return null;
                const content = (
                  <>
                    <strong>{learnerLabel}</strong>
                    <span aria-hidden="true"> · </span>
                    {count} {count === 1 ? labels.sense : labels.senses}
                  </>
                );
                return anchor ? (
                  <a key={code} className={styles.posSummaryChip} href={anchor}>{content}</a>
                ) : (
                  <span key={code} className={styles.posSummaryChip}>{content}</span>
                );
              })}
            </div>
          ) : null}

          {(hasReadingNavigation || hasPosNavigation) ? (
            <nav className={styles.sectionNav} aria-label={hasReadingNavigation ? `${labels.sensesUsage} · ${activeReading?.pronunciation}` : labels.sensesUsage}>
              {hasReadingNavigation && activeReading ? (
                <bdi className={styles.sectionReading}>{activeReading.pronunciation}</bdi>
              ) : null}
              {hasReadingNavigation
                ? activePosTargets.map((target) => (
                    <a key={target.href} href={target.href}>
                      {posLabel(target.code, interfaceLocaleCode)}
                    </a>
                  ))
                : allPosCodes.map((code) => (
                    <a key={code} href={primaryPosAnchors.get(code)}>
                      {posLabel(code, interfaceLocaleCode)}
                    </a>
                  ))}
            </nav>
          ) : null}

          <div className={styles.entryBody}>
            <section aria-labelledby="vocabulary-senses-title">
              <h2 id="vocabulary-senses-title" className={styles.sectionTitle}>
                {labels.sensesUsage}
              </h2>

              <div className={`${styles.readingFlow} ${hasReadingNavigation ? styles.hasMultipleReadings : ""}`}>
                {detail.pronunciations.map((pronunciation) => {
                  const posGroups = groupByPartOfSpeech(pronunciation.readingItems);
                  return (
                    <section
                      key={pronunciation.publicId}
                      id={`reading-${pronunciation.publicId}`}
                      className={styles.readingSection}
                      data-reading-active={pronunciation.publicId === activeReading?.publicId ? "true" : undefined}
                    >
                      {hasReadingNavigation ? (
                        <div className={styles.readingHeading}>
                          <span>{labels.pronunciation}</span>
                          <strong>{pronunciation.pronunciation}</strong>
                          {pronunciation.proficiency.map((row) => (
                            <small key={row.levelSystemCode + row.levelCode}>
                              {proficiencyLabel(
                                row.levelSystemCode,
                                row.levelCode,
                                labels.proficiency,
                              )}
                            </small>
                          ))}
                          {pronunciation.usage?.context ? (
                            <small><LearnerInline text={pronunciation.usage.context} /></small>
                          ) : null}
                        </div>
                      ) : null}

                      <div className={styles.posFlow}>
                        {posGroups.map((group) => {
                          const learnerPosLabel = posLabel(
                            group.posCode === "unspecified" ? null : group.posCode,
                            interfaceLocaleCode,
                          );
                          return (
                            <section
                              key={`${pronunciation.publicId}-${group.key}`}
                              id={`pos-${pronunciation.publicId}-${group.key}`}
                              className={styles.posSection}
                              aria-labelledby={learnerPosLabel ? `pos-label-${pronunciation.publicId}-${group.key}` : undefined}
                            >
                              {learnerPosLabel ? (
                                <div className={styles.posSectionHead}>
                                  {hasReadingNavigation ? (
                                    <span className={styles.posReading}>
                                      {labels.pronunciation} <bdi>{pronunciation.pronunciation}</bdi>
                                    </span>
                                  ) : null}
                                  <h2
                                    id={`pos-label-${pronunciation.publicId}-${group.key}`}
                                    className={styles.posLabel}
                                  >
                                    {learnerPosLabel}
                                  </h2>
                                  <span className={styles.posCount}>
                                    {group.items.length} {group.items.length === 1 ? labels.sense : labels.senses}
                                  </span>
                                </div>
                              ) : null}

                              <div className={styles.senseStack}>
                                {group.items.map((item, itemIndex) => {
                                  const meaningHeading = vocabularySenseHeading(item);
                                  const itemRegion = localizedCodeLabel(
                                    item.regionProfileCode,
                                    interfaceLocaleCode,
                                    REGION_LABELS,
                                  );
                                  return (
                                    <article
                                      key={item.publicId}
                                      className={`${styles.sense} ${(item.isSubsense || item.parentPublicId) ? styles.subsense : ""}`}
                                    >
                                      <div className={styles.senseIntro}>
                                      <div className={styles.senseHead}>
                                        <span className={styles.senseNum}>{itemIndex + 1}</span>
                                        <div className={styles.senseMain}>
                                          {item.itemType === "usage" ? (
                                            <span className={styles.usageType}>{labels.usage}</span>
                                          ) : null}
                                          {meaningHeading ? (
                                            <h3 className={styles.meaning}>{meaningHeading}</h3>
                                          ) : null}
                                          {item.fullExplanation ? (
                                            <p className={styles.meaningExplanation}><LearnerInline text={item.fullExplanation} /></p>
                                          ) : null}
                                          {(itemRegion || item.proficiency.length > 0) ? (
                                            <div className={styles.tags}>
                                              {itemRegion ? <span className={styles.tag}>{itemRegion}</span> : null}
                                              {item.proficiency.map((row) => (
                                                <span
                                                  key={row.levelSystemCode + row.levelCode}
                                                  className={styles.tag}
                                                >
                                                  {proficiencyLabel(
                                                    row.levelSystemCode,
                                                    row.levelCode,
                                                    labels.proficiency,
                                                  )}
                                                </span>
                                              ))}
                                            </div>
                                          ) : null}
                                        </div>
                                      </div>
                                      </div>

                                      <VocabularyRichSupport
                                        item={item}
                                        sourceExpression={detail.displayForm}
                                        wordLinks={wordLinks}
                                        labels={{
                                          usage: labels.usageNote,
                                          nuanceContext: labels.nuanceContext,
                                          memoryTip: labels.memoryTip,
                                          constructions: labels.constructions,
                                          collocations: labels.collocations,
                                          classifiers: labels.classifiers,
                                          example: labels.example,
                                          translationEquivalent: labels.translationEquivalent,
                                          synonyms: labels.synonyms,
                                          nearSynonyms: labels.nearSynonyms,
                                          antonyms: labels.antonyms,
                                          relatedWords: labels.relatedWords,
                                          quickDistinction: labels.quickDistinction,
                                          commonMistakes: labels.commonMistakes,
                                          relatedKnowledge: labels.relatedKnowledge,
                                          practice: labels.practice,
                                          showMore: labels.showMore,
                                          collapse: labels.collapse,
                                        }}
                                      />
                                    </article>
                                  );
                                })}
                              </div>
                            </section>
                          );
                        })}
                      </div>
                    </section>
                  );
                })}
              </div>
            </section>

            {characters.length > 0 ? (
              <div className={styles.mobileCharacterPanel}>
                <VocabularyCharacterRail
                  occurrences={characters}
                  labels={characterLabels}
                  showHanViet={showHanViet}
                  variant="embedded"
                  anchorId="characters"
                />
              </div>
            ) : null}
          </div>
        </article>

        <VocabularyCharacterRail
          occurrences={characters}
          labels={characterLabels}
          showHanViet={showHanViet}
          variant="rail"
          anchorId="characters-rail"
        />
      </div>
    </main>
  );
}
