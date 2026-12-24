import type { OverviewLocale } from "./characterOverview";

type Row = Record<string, unknown>;
const object = (value: unknown): Row => value && typeof value === "object" && !Array.isArray(value) ? value as Row : {};
const rows = (value: unknown) => Array.isArray(value) ? value.map(object) : [];
const string = (value: unknown) => typeof value === "string" ? value.trim() : "";
const items = (value: unknown) => object(value).state === "present" ? rows(object(value).items) : [];
const keys = (value: unknown) => Array.isArray(value) ? value.map(string).filter(Boolean) : [];

export type ReadingGroup = {
  key: string;
  pinyin: string;
  hanViet: string[];
  orientations: Row[];
  /** Relation keys of the words read this way. */
  words: Set<string>;
};

/**
 * One group per current reading, in authored order. Empty unless the character has at least two readings
 * with meanings or words of their own, so a character with one reading keeps its ungrouped page.
 */
export function readingGroups(character: Row): ReadingGroup[] {
  const groups = rows(character.reading_contexts)
    .filter(reading => string(reading.pinyin) && (!reading.reading_status || reading.reading_status === "current"))
    .map(reading => {
      const orientations = items(reading.semantic_orientations);
      const listed = object(reading.representative_vocabulary);
      return {
        key: string(reading.reading_key) || string(reading.pinyin),
        pinyin: string(reading.pinyin),
        hanViet: [...new Set(items(reading.han_viet).map(item => string(item.value)).filter(Boolean))],
        orientations,
        words: new Set([
          ...orientations.flatMap(item => keys(item.representative_relation_refs)),
          ...(listed.state === "present" ? keys(listed.items) : []),
        ]),
      };
    }).filter(group => group.orientations.length > 0 || group.words.size > 0);
  return groups.length > 1 ? groups : [];
}

export type ReadingComparison = {
  tip: string;
  pairs: { word: string; lines: { group: number; pinyin: string; example: string; meaning: string }[] }[];
};

/** The optional reading_comparison block (Authoring Extension v2.1): how to choose a reading, and words written alike but read differently. */
export function readingComparison(character: Row, groups: readonly ReadingGroup[], locale: OverviewLocale): ReadingComparison {
  const block = object(character.reading_comparison);
  const local = (value: unknown) => {
    const row = object(value);
    return locale === "zh" ? string(row.canonical_zh) : string(object(row.localizations)[locale]);
  };
  if (block.state !== "present" || !groups.length) return { tip: "", pairs: [] };
  const data = object(block.data);
  return {
    tip: local(data.tip),
    pairs: rows(data.pairs).map(item => ({
      word: string(item.text),
      lines: rows(item.readings).map(line => ({
        group: groups.findIndex(group => group.key === string(line.reading_key)),
        pinyin: string(line.pinyin), example: string(line.example_zh), meaning: local(line.meaning),
      })).filter(line => line.group >= 0 && line.pinyin && line.meaning),
    })).filter(pair => pair.word && pair.lines.length > 1),
  };
}
