import type { KnowledgeContentLocaleRequest } from "@/lib/knowledgeLanguage";
import { getLearnerLocale } from "@/lib/learnerLocaleRegistry";

const VOCABULARY_PUBLIC_ID_PATTERN = /^vocab_[a-f0-9]{64}$/u;
const K1L_PROJECTION_CONTRACT = "K1L_VOCABULARY_REUSABLE_TARGET_PROJECTION_RUNTIME_RECONCILIATION_V2";
const K1J_PROJECTION_CONTRACT = "K1J_VOCABULARY_CURRENT_V5_LEARNER_PARITY_PUBLIC_PROJECTION_V1";
const K1I_PROJECTION_CONTRACT = "K1I_VOCABULARY_LOCALIZED_LEARNER_EXAMPLES_PUBLIC_PROJECTION_V1";
const K1H_PROJECTION_CONTRACT = "K1H_VOCABULARY_CONSTRUCTION_SCOPED_EXAMPLES_PUBLIC_PROJECTION_V1";
const K1G_PROJECTION_CONTRACT = "K1G_VOCABULARY_FINAL_APPROVED_SURFACE_PUBLIC_PROJECTION_V1";
const K1F_PROJECTION_CONTRACT = "K1F_VOCABULARY_LOCALIZED_DETAIL_PUBLIC_PROJECTION_V1";
const K1E_PROJECTION_CONTRACT = "K1E_VOCABULARY_CHARACTER_AUDIO_PUBLIC_PROJECTION_V1";
const K1D_PROJECTION_CONTRACT = "K1D_VOCABULARY_RICH_SUPPORT_PUBLIC_PROJECTION_V1";
const K1C_PROJECTION_CONTRACT = "K1C_VOCABULARY_TE_PUBLIC_PROJECTION_V1";

type JsonObject = Record<string, unknown>;

export type VocabularyScopedUsage = {
  scope: string | null;
  context: string | null;
  contentLocale: string | null;
  regions: string[];
  registerCodes: string[];
  pragmaticCodes: string[];
};

export type VocabularyProficiency = {
  levelSystemCode: string;
  levelCode: string;
};

export type VocabularyRelationTarget = {
  displayForm: string;
  pronunciation: string;
  shortLabel: string;
  contentLocale: string;
};

export type VocabularyLexicalRelation = {
  relationType: "synonym" | "near_synonym" | "antonym";
  target: VocabularyRelationTarget;
  sourceRelationContext: string | null;
};

export type VocabularyRelatedWord = {
  target: VocabularyRelationTarget;
};

export type VocabularyForm = {
  publicId: string;
  text: string;
  formType: string;
  formStatus: string | null;
  isPrimary: boolean;
  scriptProfileCode: string | null;
  scriptVariantCode: string | null;
  usage: VocabularyScopedUsage | null;
  hanViet: VocabularyHanViet | null;
};

export type VocabularyHanViet = {
  text: string;
  contentLocale: string;
};

export type VocabularyTranslationEquivalent = {
  publicId: string;
  localeCode: string;
  expression: string;
  equivalenceProfile: string;
  contextRestriction: string | null;
  mismatchNote: string | null;
  preferenceStatus: string | null;
  directionality: string | null;
};

export type VocabularyCollocation = {
  publicId: string;
  readingItemPublicId: string;
  expression: string;
  collocationType: string;
  learnerMeaning: string | null;
  contentLocale: string | null;
  examples: VocabularyExample[];
};

export type VocabularyClassifier = {
  publicId: string;
  readingItemPublicId: string;
  expression: string;
  learnerNote: string | null;
  contentLocale: string | null;
};

export type VocabularyExample = {
  publicId: string;
  readingItemPublicId: string;
  chineseText: string;
  pinyinText: string | null;
  translationText: string | null;
  contentLocale: string | null;
  learnerExplanation: string | null;
};

export type VocabularyQuickDistinctionContrastExample = {
  sourceExpression: string;
  sourcePinyin: string | null;
  targetExpression: string;
  targetPinyin: string | null;
  sourceTranslation: string | null;
  targetTranslation: string | null;
  contentLocale: string | null;
  // What the approved copy prints just before this example. Absent on older entries.
  textBefore?: string;
};


export type VocabularyComparisonRow = {
  rowKey: string;
  label: string;
  sourceText: string;
  targetText: string;
  contentLocale: string;
};

export type VocabularyComparisonContentSection = {
  sectionKey: string;
  heading: string;
  text: string;
  contentLocale: string;
};

export function parseVocabularyComparisonSections(
  value: unknown,
  locale: string | null,
): VocabularyComparisonContentSection[] {
  if (!locale) return [];
  return asArray(value).flatMap((item) => {
    const row = asObject(item);
    const localizations = row ? asObject(row.localizations) : null;
    const localized = localizations ? asObject(localizations[locale]) : null;
    const sectionKey = row ? stringValue(row.section_key) : null;
    const heading = localized?.heading;
    const text = localized?.text;
    if (
      !sectionKey || !/^[a-z][a-z0-9_]*$/u.test(sectionKey)
      || typeof heading !== "string" || !heading.trim()
      || typeof text !== "string" || !text.trim()
    ) return [];
    // Return accepted learner copy verbatim; never derive labels from section_key.
    return [{ sectionKey, heading, text, contentLocale: locale }];
  });
}

export type VocabularyComparisonContextExample = {
  chinese: string;
  pinyin: string;
  translation: string | null;
  contentLocale: string;
  textBefore?: string;
};

export function parseVocabularyComparisonRows(value: unknown, locale: string | null): VocabularyComparisonRow[] {
  if (!locale) return [];
  return asArray(value).flatMap(item => {
    const row = asObject(item);
    const locs = row ? asObject(row.localizations) : null;
    const loc = locs ? asObject(locs[locale]) : null;
    if (!row || !loc) return [];
    const rowKey = stringValue(row.row_key);
    const label = stringValue(loc.label);
    const sourceText = stringValue(loc.source_text);
    const targetText = stringValue(loc.target_text);
    if (!rowKey || !label || !sourceText || !targetText) return [];
    return [{ rowKey, label, sourceText, targetText, contentLocale: locale }];
  });
}

export function parseVocabularyContextExamples(value: unknown, locale: string | null): VocabularyComparisonContextExample[] {
  return asArray(value).flatMap(item => {
    const row = asObject(item);
    if (!row) return [];
    const chinese = stringValue(row.chinese);
    const pinyin = stringValue(row.pinyin);
    const locs = asObject(row.localizations);
    const loc = locs && locale ? asObject(locs[locale]) : null;
    const translation = loc ? stringValue(loc.translation) : null;
    if (!chinese || !pinyin || (locale !== "zh" && !translation)) return [];
    const textBefore = loc ? stringValue(loc.text_before) : null;
    return [{ chinese, pinyin, translation, contentLocale: locale ?? "zh", ...(textBefore ? { textBefore } : {}) }];
  });
}

export type VocabularyQuickDistinction = {
  publicId: string;
  readingItemPublicId: string;
  targetExpression: string;
  participant: VocabularyRelationTarget | null;
  learnerExplanation: string | null;
  sourceUseWhen: string | null;
  targetUseWhen: string | null;
  contrastExamples: VocabularyQuickDistinctionContrastExample[];
  comparisonRows: VocabularyComparisonRow[];
  // Absence retains the accepted v5/legacy mode and rendering.
  presentationMode?: "table" | "sections";
  contentSections?: VocabularyComparisonContentSection[];
  contextExamples: VocabularyComparisonContextExample[];
  closingNote: string | null;
  contentLocale: string | null;
};

export type VocabularyConstruction = {
  publicId: string;
  readingItemPublicId: string;
  patternText: string;
  explanation: string | null;
  examples: VocabularyExample[];
  contentLocale: string | null;
};

export type VocabularyCommonMistake = {
  publicId: string;
  readingItemPublicId: string;
  incorrectExpression: string | null;
  incorrectPinyin: string | null;
  incorrectTranslation: string | null;
  correctExpression: string | null;
  correctPinyin: string | null;
  correctTranslation: string | null;
  learnerExplanation: string | null;
  contentLocale: string | null;
};

export type VocabularyKnowledgeLink = {
  publicId: string;
  readingItemPublicId: string;
  targetLabel: string;
  targetSubtitle: string | null;
};

export type VocabularyPracticeLink = {
  publicId: string;
  readingItemPublicId: string;
  targetLabel: string;
  targetSubtitle: string | null;
};

export type VocabularyReadingItem = {
  publicId: string;
  parentPublicId: string | null;
  itemType: string;
  usageType: string | null;
  isSubsense: boolean;
  partOfSpeechCode: string | null;
  registerCode: string | null;
  domainCode: string | null;
  regionProfileCode: string | null;
  contentLocale: string;
  shortLabel: string | null;
  fullExplanation: string | null;
  usageNote: string | null;
  memoryTip: string | null;
  usageContext: string | null;
  socialContext: string | null;
  pragmaticExplanation: string | null;
  usage: VocabularyScopedUsage | null;
  proficiency: VocabularyProficiency[];
  lexicalRelations: VocabularyLexicalRelation[];
  relatedWords: VocabularyRelatedWord[];
  translationEquivalents: VocabularyTranslationEquivalent[];
  collocations: VocabularyCollocation[];
  classifiers: VocabularyClassifier[];
  examples: VocabularyExample[];
  constructions: VocabularyConstruction[];
  quickDistinctions: VocabularyQuickDistinction[];
  // Printed once before the first mistake. Absent on older entries.
  commonMistakesNote?: string;
  commonMistakes: VocabularyCommonMistake[];
  knowledgeLinks: VocabularyKnowledgeLink[];
  practiceLinks: VocabularyPracticeLink[];
};

export type VocabularyPronunciation = {
  publicId: string;
  pronunciation: string;
  pronunciationSystemCode: string | null;
  readingStatus: string | null;
  isDefault: boolean;
  applicableFormPublicIds: string[];
  usage: VocabularyScopedUsage | null;
  proficiency: VocabularyProficiency[];
  readingItems: VocabularyReadingItem[];
};

export type VocabularyDetail = {
  publicId: string;
  displayForm: string;
  entryKind: string;
  languageVarietyCode: string | null;
  regionProfileCode: string | null;
  requestedLocale: string;
  fallbackLocale: string;
  usage: VocabularyScopedUsage | null;
  proficiency: VocabularyProficiency[];
  hanViet: VocabularyHanViet | null;
  forms: VocabularyForm[];
  pronunciations: VocabularyPronunciation[];
};

export type VocabularyDetailLoadResult =
  | { status: "FOUND"; detail: VocabularyDetail }
  | { status: "NOT_FOUND" | "INVALID_INPUT" | "DATABASE_ERROR" };

const asObject = (value: unknown): JsonObject | null =>
  value && typeof value === "object" && !Array.isArray(value)
    ? (value as JsonObject)
    : null;

const asArray = (value: unknown): unknown[] => Array.isArray(value) ? value : [];

const stringValue = (value: unknown): string | null =>
  typeof value === "string" && value.trim().length > 0 ? value : null;

const booleanValue = (value: unknown): boolean => value === true;

const stringArray = (value: unknown): string[] =>
  asArray(value)
    .map(stringValue)
    .filter((item): item is string => item !== null);

function parseScopedUsage(value: unknown): VocabularyScopedUsage | null {
  const row = asObject(value);
  if (!row) return null;
  const scope = stringValue(row.scope);
  const context = stringValue(row.context);
  const contentLocale = stringValue(row.content_locale);
  const regions = stringArray(row.regions);
  const registerCodes = stringArray(row.register_codes);
  const pragmaticCodes = stringArray(row.pragmatic_codes);
  if (!scope && !context && regions.length === 0 && registerCodes.length === 0 && pragmaticCodes.length === 0) {
    return null;
  }
  return { scope, context, contentLocale, regions, registerCodes, pragmaticCodes };
}

function parseProficiency(value: unknown): VocabularyProficiency[] {
  return asArray(value)
    .map(asObject)
    .filter((row): row is JsonObject => row !== null)
    .map((row) => ({
      levelSystemCode: stringValue(row.level_system_code),
      levelCode: stringValue(row.level_code),
    }))
    .filter((row): row is VocabularyProficiency => Boolean(row.levelSystemCode && row.levelCode));
}

function parseRelationTarget(value: unknown): VocabularyRelationTarget | null {
  const row = asObject(value);
  if (!row) return null;
  const displayForm = stringValue(row.display_form);
  const pronunciation = stringValue(row.pronunciation);
  const shortLabel = stringValue(row.short_label);
  const contentLocale = stringValue(row.content_locale);
  return displayForm && pronunciation && shortLabel && contentLocale
    ? { displayForm, pronunciation, shortLabel, contentLocale }
    : null;
}

function parseLexicalRelation(value: unknown): VocabularyLexicalRelation | null {
  const row = asObject(value);
  if (!row) return null;
  const relationType = stringValue(row.relation_type);
  const target = parseRelationTarget(row.target);
  if (
    !target
    || (relationType !== "synonym" && relationType !== "near_synonym" && relationType !== "antonym")
  ) {
    return null;
  }
  return {
    relationType, target,
    sourceRelationContext: stringValue(row.source_relation_context),
  };
}

function parseRelatedWord(value: unknown): VocabularyRelatedWord | null {
  const row = asObject(value);
  const target = row ? parseRelationTarget(row.target) : null;
  return target ? { target } : null;
}

function exactRiOwner(row: JsonObject, expected: string): string | null {
  const owner = stringValue(row.reading_item_public_id);
  return owner === expected ? owner : null;
}

function parseHanViet(value: unknown): VocabularyHanViet | null {
  const row = asObject(value);
  if (!row) return null;
  const text = stringValue(row.text);
  const contentLocale = stringValue(row.content_locale);
  return text && contentLocale ? { text, contentLocale } : null;
}

function parseTranslationEquivalent(value: unknown): VocabularyTranslationEquivalent | null {
  const row = asObject(value);
  if (!row) return null;
  const publicId = stringValue(row.public_id);
  const localeCode = stringValue(row.locale_code);
  const expression = stringValue(row.expression);
  const equivalenceProfile = stringValue(row.equivalence_profile);
  if (!publicId || !localeCode || !expression || !equivalenceProfile) return null;
  return {
    publicId,
    localeCode,
    expression,
    equivalenceProfile,
    contextRestriction: stringValue(row.context_restriction),
    mismatchNote: stringValue(row.mismatch_note),
    preferenceStatus: stringValue(row.preference_status),
    directionality: stringValue(row.directionality),
  };
}

function parseCollocation(value: unknown, readingItemPublicId: string): VocabularyCollocation | null {
  const row = asObject(value);
  if (!row) return null;
  const publicId = stringValue(row.public_id);
  const owner = exactRiOwner(row, readingItemPublicId);
  const expression = stringValue(row.expression);
  const collocationType = stringValue(row.collocation_type);
  if (!publicId || !owner || !expression || !collocationType) return null;
  return {
    publicId,
    readingItemPublicId: owner,
    expression,
    collocationType,
    learnerMeaning: stringValue(row.learner_meaning),
    contentLocale: stringValue(row.content_locale),
    examples: asArray(row.examples)
      .map((item, index) => parseNestedExample(
        item,
        readingItemPublicId,
        `${publicId}:example:${index}`,
      ))
      .filter((item): item is VocabularyExample => item !== null),
  };
}

function parseClassifier(value: unknown, readingItemPublicId: string): VocabularyClassifier | null {
  const row = asObject(value);
  if (!row) return null;
  const publicId = stringValue(row.public_id);
  const owner = exactRiOwner(row, readingItemPublicId);
  const expression = stringValue(row.expression);
  if (!publicId || !owner || !expression) return null;
  return {
    publicId,
    readingItemPublicId: owner,
    expression,
    learnerNote: stringValue(row.learner_note),
    contentLocale: stringValue(row.content_locale),
  };
}

function parseExample(value: unknown, readingItemPublicId: string): VocabularyExample | null {
  const row = asObject(value);
  if (!row) return null;
  const publicId = stringValue(row.public_id);
  const owner = exactRiOwner(row, readingItemPublicId);
  const chineseText = stringValue(row.chinese_text);
  if (!publicId || !owner || !chineseText) return null;
  return {
    publicId,
    readingItemPublicId: owner,
    chineseText,
    pinyinText: stringValue(row.pinyin_text),
    translationText: stringValue(row.translation_text),
    contentLocale: stringValue(row.content_locale),
    learnerExplanation: stringValue(row.learner_explanation),
  };
}

function parseNestedExample(
  value: unknown,
  readingItemPublicId: string,
  fallbackId: string,
): VocabularyExample | null {
  const row = asObject(value);
  if (!row) return null;
  const chineseText = stringValue(row.chinese_text);
  if (!chineseText) return null;
  return {
    publicId: stringValue(row.public_id) ?? fallbackId,
    readingItemPublicId,
    chineseText,
    pinyinText: stringValue(row.pinyin_text),
    translationText: stringValue(row.translation_text),
    contentLocale: stringValue(row.content_locale),
    learnerExplanation: stringValue(row.learner_explanation),
  };
}

function parseQuickDistinctionContrastExample(
  value: unknown,
): VocabularyQuickDistinctionContrastExample | null {
  const row = asObject(value);
  if (!row) return null;
  const sourceExpression = stringValue(row.source_expression);
  const targetExpression = stringValue(row.target_expression);
  return sourceExpression && targetExpression
    ? {
        sourceExpression,
        sourcePinyin: stringValue(row.source_pinyin),
        targetExpression,
        targetPinyin: stringValue(row.target_pinyin),
        sourceTranslation: stringValue(row.source_translation),
        targetTranslation: stringValue(row.target_translation),
        contentLocale: stringValue(row.content_locale),
        ...(stringValue(row.text_before) ? { textBefore: stringValue(row.text_before)! } : {}),
      }
    : null;
}

function parseQuickDistinction(value: unknown, readingItemPublicId: string): VocabularyQuickDistinction | null {
  const row = asObject(value);
  if (!row) return null;
  const publicId = stringValue(row.public_id);
  const owner = exactRiOwner(row, readingItemPublicId);
  const targetExpression = stringValue(row.target_expression);
  const learnerExplanation = stringValue(row.learner_explanation);
  const contentLocale = stringValue(row.content_locale);
  if (!publicId || !owner || !targetExpression) return null;
  return {
    publicId,
    readingItemPublicId: owner,
    targetExpression,
    participant: parseRelationTarget(row.participant),
    learnerExplanation,
    sourceUseWhen: stringValue(row.source_use_when),
    targetUseWhen: stringValue(row.target_use_when),
    contrastExamples: asArray(row.contrast_examples)
      .map(parseQuickDistinctionContrastExample)
      .filter((item): item is VocabularyQuickDistinctionContrastExample => item !== null),
    comparisonRows: parseVocabularyComparisonRows(row.comparison_rows, contentLocale),
    ...(row.presentation_mode === "table" || row.presentation_mode === "sections"
      ? { presentationMode: row.presentation_mode } : {}),
    ...(row.presentation_mode === "sections"
      ? { contentSections: parseVocabularyComparisonSections(row.content_sections, contentLocale) } : {}),
    contextExamples: parseVocabularyContextExamples(row.context_examples, contentLocale),
    closingNote: stringValue(row.closing_note),
    contentLocale,
  };
}

function parseConstruction(value: unknown, readingItemPublicId: string): VocabularyConstruction | null {
  const row = asObject(value);
  if (!row) return null;
  const publicId = stringValue(row.public_id);
  const owner = exactRiOwner(row, readingItemPublicId);
  const patternText = stringValue(row.pattern_text);
  if (!publicId || !owner || !patternText) return null;
  return {
    publicId,
    readingItemPublicId: owner,
    patternText,
    explanation: stringValue(row.explanation),
    examples: asArray(row.examples)
      .map((item) => parseExample(item, readingItemPublicId))
      .filter((item): item is VocabularyExample => item !== null),
    contentLocale: stringValue(row.content_locale),
  };
}

function parseCommonMistake(value: unknown, readingItemPublicId: string): VocabularyCommonMistake | null {
  const row = asObject(value);
  if (!row) return null;
  const publicId = stringValue(row.public_id);
  const owner = exactRiOwner(row, readingItemPublicId);
  if (!publicId || !owner) return null;
  const incorrectExpression = stringValue(row.incorrect_expression);
  const correctExpression = stringValue(row.correct_expression);
  const learnerExplanation = stringValue(row.learner_explanation);
  if (!incorrectExpression && !correctExpression && !learnerExplanation) return null;
  return {
    publicId,
    readingItemPublicId: owner,
    incorrectExpression,
    incorrectPinyin: stringValue(row.incorrect_pinyin),
    incorrectTranslation: stringValue(row.incorrect_translation),
    correctExpression,
    correctPinyin: stringValue(row.correct_pinyin),
    correctTranslation: stringValue(row.correct_translation),
    learnerExplanation,
    contentLocale: stringValue(row.content_locale),
  };
}

function parseKnowledgeLink(value: unknown, readingItemPublicId: string): VocabularyKnowledgeLink | null {
  const row = asObject(value);
  if (!row) return null;
  const publicId = stringValue(row.public_id);
  const owner = exactRiOwner(row, readingItemPublicId);
  const targetLabel = stringValue(row.target_label);
  if (!publicId || !owner || !targetLabel) return null;
  return {
    publicId,
    readingItemPublicId: owner,
    targetLabel,
    targetSubtitle: stringValue(row.target_subtitle),
  };
}

function parsePracticeLink(value: unknown, readingItemPublicId: string): VocabularyPracticeLink | null {
  const row = asObject(value);
  if (!row) return null;
  const publicId = stringValue(row.public_id);
  const owner = exactRiOwner(row, readingItemPublicId);
  const targetLabel = stringValue(row.target_label);
  if (!publicId || !owner || !targetLabel) return null;
  return {
    publicId,
    readingItemPublicId: owner,
    targetLabel,
    targetSubtitle: stringValue(row.target_subtitle),
  };
}

function parseReadingItem(value: unknown, richSupportEnabled: boolean): VocabularyReadingItem | null {
  const row = asObject(value);
  if (!row) return null;
  const publicId = stringValue(row.public_id);
  const itemType = stringValue(row.item_type);
  const contentLocale = stringValue(row.content_locale);
  const explanation = asObject(row.learner_explanation);
  if (!publicId || !itemType || !contentLocale || !explanation) return null;

  return {
    publicId,
    parentPublicId: stringValue(row.parent_public_id),
    itemType,
    usageType: stringValue(row.usage_type),
    isSubsense: booleanValue(row.is_subsense),
    partOfSpeechCode: stringValue(row.part_of_speech_code),
    registerCode: stringValue(row.register_code),
    domainCode: stringValue(row.domain_code),
    regionProfileCode: stringValue(row.region_profile_code),
    contentLocale,
    shortLabel: stringValue(explanation.short_label),
    fullExplanation: stringValue(explanation.full_explanation),
    usageNote: stringValue(explanation.usage_note),
    memoryTip: stringValue(explanation.memory_tip),
    usageContext: stringValue(row.usage_context),
    socialContext: stringValue(row.social_context),
    pragmaticExplanation: stringValue(row.pragmatic_explanation),
    usage: parseScopedUsage(row.usage),
    proficiency: parseProficiency(row.proficiency),
    lexicalRelations: asArray(row.lexical_relations)
      .map(parseLexicalRelation)
      .filter((item): item is VocabularyLexicalRelation => item !== null),
    relatedWords: asArray(row.related_words)
      .map(parseRelatedWord)
      .filter((item): item is VocabularyRelatedWord => item !== null),
    translationEquivalents: asArray(row.translation_equivalents)
      .map(parseTranslationEquivalent)
      .filter((item): item is VocabularyTranslationEquivalent => item !== null),
    collocations: richSupportEnabled
      ? asArray(row.collocations)
          .map((item) => parseCollocation(item, publicId))
          .filter((item): item is VocabularyCollocation => item !== null)
      : [],
    classifiers: richSupportEnabled
      ? asArray(row.classifiers)
          .map((item) => parseClassifier(item, publicId))
          .filter((item): item is VocabularyClassifier => item !== null)
      : [],
    examples: richSupportEnabled
      ? asArray(row.examples)
          .map((item) => parseExample(item, publicId))
          .filter((item): item is VocabularyExample => item !== null)
      : [],
    constructions: richSupportEnabled
      ? asArray(row.lexical_constructions)
          .map((item) => parseConstruction(item, publicId))
          .filter((item): item is VocabularyConstruction => item !== null)
      : [],
    quickDistinctions: richSupportEnabled
      ? asArray(row.quick_distinctions)
          .map((item) => parseQuickDistinction(item, publicId))
          .filter((item): item is VocabularyQuickDistinction => item !== null)
      : [],
    ...(richSupportEnabled && stringValue(row.common_mistakes_note)
      ? { commonMistakesNote: stringValue(row.common_mistakes_note)! } : {}),
    commonMistakes: richSupportEnabled
      ? asArray(row.common_mistakes)
          .map((item) => parseCommonMistake(item, publicId))
          .filter((item): item is VocabularyCommonMistake => item !== null)
      : [],
    knowledgeLinks: richSupportEnabled
      ? asArray(row.knowledge_links)
          .map((item) => parseKnowledgeLink(item, publicId))
          .filter((item): item is VocabularyKnowledgeLink => item !== null)
      : [],
    practiceLinks: richSupportEnabled
      ? asArray(row.practice_links)
          .map((item) => parsePracticeLink(item, publicId))
          .filter((item): item is VocabularyPracticeLink => item !== null)
      : [],
  };
}

function parsePronunciation(value: unknown, richSupportEnabled: boolean): VocabularyPronunciation | null {
  const row = asObject(value);
  if (!row) return null;
  const publicId = stringValue(row.public_id);
  const pronunciation = stringValue(row.pronunciation);
  if (!publicId || !pronunciation) return null;
  return {
    publicId,
    pronunciation,
    pronunciationSystemCode: stringValue(row.pronunciation_system_code),
    readingStatus: stringValue(row.reading_status),
    isDefault: booleanValue(row.is_default),
    applicableFormPublicIds: stringArray(row.applicable_form_public_ids),
    usage: parseScopedUsage(row.usage),
    proficiency: parseProficiency(row.proficiency),
    readingItems: asArray(row.reading_items)
      .map((item) => parseReadingItem(item, richSupportEnabled))
      .filter((item): item is VocabularyReadingItem => item !== null),
  };
}

function parseForm(value: unknown): VocabularyForm | null {
  const row = asObject(value);
  if (!row) return null;
  const publicId = stringValue(row.public_id);
  const text = stringValue(row.text);
  const formType = stringValue(row.form_type);
  if (!publicId || !text || !formType) return null;
  return {
    publicId,
    text,
    formType,
    formStatus: stringValue(row.form_status),
    isPrimary: booleanValue(row.is_primary),
    scriptProfileCode: stringValue(row.script_profile_code),
    scriptVariantCode: stringValue(row.script_variant_code),
    usage: parseScopedUsage(row.usage),
    hanViet: parseHanViet(row.han_viet),
  };
}

function parseVocabularyPayload(value: unknown): VocabularyDetail | null {
  const payload = asObject(value);
  if (!payload) return null;
  const contract = stringValue(payload.projection_contract);
  const richSupportEnabled = contract === K1L_PROJECTION_CONTRACT
    || contract === K1J_PROJECTION_CONTRACT
    || contract === K1I_PROJECTION_CONTRACT
    || contract === K1H_PROJECTION_CONTRACT
    || contract === K1G_PROJECTION_CONTRACT
    || contract === K1F_PROJECTION_CONTRACT
    || contract === K1E_PROJECTION_CONTRACT
    || contract === K1D_PROJECTION_CONTRACT;
  if (!richSupportEnabled && contract !== K1C_PROJECTION_CONTRACT) return null;

  const entry = asObject(payload.entry);
  if (!entry) return null;

  const publicId = stringValue(entry.public_id);
  const displayForm = stringValue(entry.display_form);
  const entryKind = stringValue(entry.entry_kind);
  const requestedLocale = stringValue(payload.requested_locale);
  const fallbackLocale = stringValue(payload.fallback_locale);
  if (!publicId || !displayForm || !entryKind || !requestedLocale || !fallbackLocale) return null;

  const forms = asArray(entry.forms).map(parseForm).filter((item): item is VocabularyForm => item !== null);
  const pronunciations = asArray(entry.pronunciations)
    .map((item) => parsePronunciation(item, richSupportEnabled))
    .filter((item): item is VocabularyPronunciation => item !== null);
  if (forms.length === 0 || pronunciations.length === 0) return null;

  const readingItemIds = new Set(
    pronunciations.flatMap((pronunciation) => (
      pronunciation.readingItems.map((item) => item.publicId)
    )),
  );
  const hasOrphanReadingItem = pronunciations.some((pronunciation) => (
    pronunciation.readingItems.some((item) => (
      item.parentPublicId !== null && !readingItemIds.has(item.parentPublicId)
    ))
  ));
  if (hasOrphanReadingItem) return null;

  return {
    publicId,
    displayForm,
    entryKind,
    languageVarietyCode: stringValue(entry.language_variety_code),
    regionProfileCode: stringValue(entry.region_profile_code),
    requestedLocale,
    fallbackLocale,
    usage: parseScopedUsage(entry.usage),
    proficiency: parseProficiency(entry.proficiency),
    hanViet: contract === K1J_PROJECTION_CONTRACT || contract === K1L_PROJECTION_CONTRACT
      ? (forms.find((form) => form.isPrimary)?.hanViet ?? parseHanViet(entry.han_viet))
      : contract === K1I_PROJECTION_CONTRACT
        || contract === K1H_PROJECTION_CONTRACT
        || contract === K1G_PROJECTION_CONTRACT
        || contract === K1F_PROJECTION_CONTRACT
        ? parseHanViet(entry.han_viet)
        : null,
    forms,
    pronunciations,
  };
}

function sanitizeExactLocaleDetail(
  detail: VocabularyDetail,
  exactContentLocaleCode: string,
): VocabularyDetail | null {
  if (
    detail.requestedLocale !== exactContentLocaleCode
    || detail.fallbackLocale !== exactContentLocaleCode
  ) {
    return null;
  }

  const sanitizeUsage = (usage: VocabularyScopedUsage | null) => {
    if (!usage) return null;
    return usage.contentLocale && usage.contentLocale !== exactContentLocaleCode
      ? { ...usage, context: null, contentLocale: null }
      : usage;
  };

  const forms = detail.forms.map((form) => ({
    ...form,
    usage: sanitizeUsage(form.usage),
    hanViet: form.hanViet?.contentLocale === exactContentLocaleCode ? form.hanViet : null,
  }));

  const pronunciations: VocabularyPronunciation[] = [];
  for (const pronunciation of detail.pronunciations) {
    const readingItems: VocabularyReadingItem[] = [];
    for (const item of pronunciation.readingItems) {
      if (item.contentLocale !== exactContentLocaleCode) return null;

      readingItems.push({
        ...item,
        translationEquivalents: exactContentLocaleCode === "zh"
          ? []
          : item.translationEquivalents.filter((translation) => (
              translation.localeCode === exactContentLocaleCode
              || translation.localeCode.split("-")[0] === exactContentLocaleCode
            )),
        usage: sanitizeUsage(item.usage),
        lexicalRelations: item.lexicalRelations.filter(
          (relation) => relation.target.contentLocale === exactContentLocaleCode,
        ),
        relatedWords: item.relatedWords.filter(
          (related) => related.target.contentLocale === exactContentLocaleCode,
        ),
        collocations: item.collocations.map((collocation) => ({
          ...(collocation.contentLocale === exactContentLocaleCode
            ? collocation
            : { ...collocation, learnerMeaning: null, contentLocale: null }),
          examples: collocation.examples.map((example) => (
            example.contentLocale === exactContentLocaleCode
              ? example
              : { ...example, translationText: null, contentLocale: null }
          )),
        })),
        classifiers: item.classifiers.map((classifier) => (
          classifier.contentLocale === exactContentLocaleCode
            ? classifier
            : { ...classifier, learnerNote: null, contentLocale: null }
        )),
        examples: item.examples.map((example) => (
          example.contentLocale === exactContentLocaleCode
            ? example
            : { ...example, translationText: null, contentLocale: null }
        )),
        constructions: item.constructions.map((construction) => (
          construction.contentLocale === exactContentLocaleCode
            ? construction
            : { ...construction, explanation: null, contentLocale: null }
        )),
        quickDistinctions: item.quickDistinctions.map((distinction) => {
          const participant = distinction.participant?.contentLocale === exactContentLocaleCode
            ? distinction.participant
            : null;
          return distinction.contentLocale === exactContentLocaleCode
            ? { ...distinction, participant }
            : {
                ...distinction,
                participant,
                learnerExplanation: null,
                sourceUseWhen: null,
                targetUseWhen: null,
                contentLocale: null,
              };
        }),
        commonMistakes: item.commonMistakes.map((mistake) => (
          mistake.contentLocale === exactContentLocaleCode
            ? mistake
            : { ...mistake, learnerExplanation: null, contentLocale: null }
        )),
      });
    }
    pronunciations.push({
      ...pronunciation,
      usage: sanitizeUsage(pronunciation.usage),
      readingItems,
    });
  }

  return {
    ...detail,
    usage: sanitizeUsage(detail.usage),
    hanViet: detail.hanViet?.contentLocale === exactContentLocaleCode ? detail.hanViet : null,
    forms,
    pronunciations,
  };
}

function resolveDetailLocaleRequest(
  input: string | null | undefined | KnowledgeContentLocaleRequest,
): KnowledgeContentLocaleRequest | null {
  if (input && typeof input === "object") {
    const requestedLocaleCode = input.requestedLocaleCode.trim().toLowerCase();
    const fallbackLocaleCode = input.fallbackLocaleCode.trim().toLowerCase();
    const exactContentLocaleCode = input.exactContentLocaleCode?.trim().toLowerCase() ?? null;
    if (!requestedLocaleCode || !fallbackLocaleCode) return null;
    return { requestedLocaleCode, fallbackLocaleCode, exactContentLocaleCode };
  }

  const learnerLocale = getLearnerLocale(input) ?? getLearnerLocale("en");
  if (!learnerLocale) return null;
  return {
    requestedLocaleCode: learnerLocale.code,
    fallbackLocaleCode: learnerLocale.fallbackLocaleCode ?? "en",
    exactContentLocaleCode: null,
  };
}

function isMissingRpc(error: unknown, rpcName: string): boolean {
  const row = asObject(error);
  if (!row) return false;
  const code = stringValue(row.code);
  const message = stringValue(row.message) ?? "";
  return code === "PGRST202" || code === "42883" || message.includes(rpcName);
}

function isMissingPreferredRpc(error: unknown, rpcName: string): boolean {
  const row = asObject(error);
  if (!row) return false;
  const code = stringValue(row.code);
  if (code) return code === "PGRST202" || code === "42883";
  const message = stringValue(row.message) ?? "";
  return message.includes(rpcName);
}

export async function loadVocabularyDetail(
  publicId: string,
  localeInput?: string | null | KnowledgeContentLocaleRequest,
): Promise<VocabularyDetailLoadResult> {
  if (!VOCABULARY_PUBLIC_ID_PATTERN.test(publicId)) return { status: "INVALID_INPUT" };

  const localeRequest = resolveDetailLocaleRequest(localeInput);
  if (!localeRequest) return { status: "DATABASE_ERROR" };

  try {
    const { createServerSupabaseClient } = await import("@/lib/supabase/server");
    const supabase = createServerSupabaseClient({ shared: true });
    const args = {
      p_public_entry_id: publicId,
      p_locale_code: localeRequest.requestedLocaleCode,
      p_fallback_locale_code: localeRequest.fallbackLocaleCode,
    };

    const v12 = await supabase.rpc("get_public_vocabulary_entry_v12", args);
    let data = v12.data;
    let error = v12.error;
    let fallbackChainEnabled = false;

    if (error && isMissingPreferredRpc(error, "get_public_vocabulary_entry_v12")) {
      fallbackChainEnabled = true;
      const v10 = await supabase.rpc("get_public_vocabulary_entry_v10", args);
      data = v10.data;
      error = v10.error;
    }

    if (fallbackChainEnabled && error && isMissingRpc(error, "get_public_vocabulary_entry_v10")) {
      const v9 = await supabase.rpc("get_public_vocabulary_entry_v9", args);
      data = v9.data;
      error = v9.error;
    }

    if (fallbackChainEnabled && error && isMissingRpc(error, "get_public_vocabulary_entry_v9")) {
      const v8 = await supabase.rpc("get_public_vocabulary_entry_v8", args);
      data = v8.data;
      error = v8.error;
    }

    if (fallbackChainEnabled && error && isMissingRpc(error, "get_public_vocabulary_entry_v8")) {
      const v7 = await supabase.rpc("get_public_vocabulary_entry_v7", args);
      data = v7.data;
      error = v7.error;
    }

    if (fallbackChainEnabled && error && isMissingRpc(error, "get_public_vocabulary_entry_v7")) {
      const v6 = await supabase.rpc("get_public_vocabulary_entry_v6", args);
      data = v6.data;
      error = v6.error;
    }

    if (fallbackChainEnabled && error && isMissingRpc(error, "get_public_vocabulary_entry_v6")) {
      const v5 = await supabase.rpc("get_public_vocabulary_entry_v5", args);
      data = v5.data;
      error = v5.error;
    }

    if (fallbackChainEnabled && error && isMissingRpc(error, "get_public_vocabulary_entry_v5")) {
      const v4 = await supabase.rpc("get_public_vocabulary_entry_v4", args);
      data = v4.data;
      error = v4.error;
    }

    if (fallbackChainEnabled && error && isMissingRpc(error, "get_public_vocabulary_entry_v4")) {
      const v3 = await supabase.rpc("get_public_vocabulary_entry_v3", args);
      data = v3.data;
      error = v3.error;
    }

    if (fallbackChainEnabled && error && isMissingRpc(error, "get_public_vocabulary_entry_v3")) {
      const v2 = await supabase.rpc("get_public_vocabulary_entry_v2", args);
      data = v2.data;
      error = v2.error;
    }

    if (error) return { status: "DATABASE_ERROR" };
    const payload = asObject(data);
    if (!payload?.entry) return { status: "NOT_FOUND" };
    if (
      localeRequest.exactContentLocaleCode
      && ![K1L_PROJECTION_CONTRACT, K1J_PROJECTION_CONTRACT, K1I_PROJECTION_CONTRACT, K1H_PROJECTION_CONTRACT, K1G_PROJECTION_CONTRACT, K1F_PROJECTION_CONTRACT].includes(
        stringValue(payload.projection_contract) ?? "",
      )
    ) {
      return { status: "DATABASE_ERROR" };
    }

    const parsedDetail = parseVocabularyPayload(data);
    if (!parsedDetail) return { status: "DATABASE_ERROR" };
    const detail = localeRequest.exactContentLocaleCode
      ? sanitizeExactLocaleDetail(parsedDetail, localeRequest.exactContentLocaleCode)
      : parsedDetail;
    return detail ? { status: "FOUND", detail } : { status: "DATABASE_ERROR" };
  } catch {
    return { status: "DATABASE_ERROR" };
  }
}
