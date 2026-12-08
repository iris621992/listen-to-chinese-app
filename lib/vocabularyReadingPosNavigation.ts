// Learner-only navigation projection: pronunciation → its own POS/category anchors.
// Do not infer categories from other pronunciations or turn these anchors into Knowledge IDs.
export type ReadingPosSource = {
  publicId: string;
  readingItems: ReadonlyArray<{ partOfSpeechCode: string | null }>;
};

export type ReadingPosTarget = {
  code: string;
  href: string;
  count: number;
};

export function readingPosTargets(reading: ReadingPosSource): ReadingPosTarget[] {
  const counts = new Map<string, number>();
  for (const item of reading.readingItems) {
    if (!item.partOfSpeechCode) continue;
    counts.set(item.partOfSpeechCode, (counts.get(item.partOfSpeechCode) ?? 0) + 1);
  }
  return Array.from(counts, ([code, count]) => ({
    code,
    count,
    href: `#pos-${reading.publicId}-${code}`,
  }));
}

// Only exact existing reading/POS targets may switch the active pronunciation.
// A global Entry-wide POS lookup could incorrectly select the other reading.
export function readingIdForVocabularyHash(
  readings: ReadonlyArray<ReadingPosSource>,
  hash: string,
): string | null {
  for (const reading of readings) {
    if (hash === `#reading-${reading.publicId}`) return reading.publicId;
    if (readingPosTargets(reading).some((item) => item.href === hash)) return reading.publicId;
  }
  return null;
}
