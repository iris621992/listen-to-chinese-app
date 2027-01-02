/**
 * The address of a lesson is the word or character itself: /knowledge/vocabulary/超市, /knowledge/characters/念.
 * Addresses made before this hold the permanent id, and lead on to the new one.
 */
type Query = Readonly<Record<string, string | string[] | undefined>>;

export const lessonPath = (family: "vocabulary" | "characters", written: string) =>
  `/knowledge/${family}/${encodeURIComponent(written.normalize("NFC").trim())}`;

/**
 * The path of a word. Two words can be written alike; given the list a word is in, such a word keeps its id,
 * because the written form alone would not say which one is meant.
 */
export function wordPath(word: { publicId: string; displayForm: string }, listed: readonly { displayForm: string }[] = []) {
  const alike = listed.filter(({ displayForm }) => displayForm === word.displayForm).length > 1;
  return alike ? `/knowledge/vocabulary/${word.publicId}` : lessonPath("vocabulary", word.displayForm);
}

/** The last part of a lesson's address as Next.js passes it to a page, which is still percent-encoded. */
export function readAddress(part: string): string {
  try {
    return decodeURIComponent(part).normalize("NFC").trim();
  } catch {
    return "";
  }
}

/** A path with everything the reader's address asked for, for a lesson that has moved. */
export function withAddressQuery(path: string, query: Query = {}): string {
  const params = new URLSearchParams();
  for (const [name, value] of Object.entries(query)) {
    for (const one of Array.isArray(value) ? value : value === undefined ? [] : [value]) params.append(name, one);
  }
  return params.size ? `${path}?${params}` : path;
}
