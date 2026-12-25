import { loadCharacterVocabularyLinks } from "@/lib/characterVocabularyLinks";
import type { VocabularyDetail } from "@/lib/vocabularyDetail";

/** Word (or "word pinyin") → Vocabulary page. A word without a published page has no key. */
export type VocabularyWordLinks = Readonly<Record<string, string>>;

/**
 * Links the synonyms, related words and compared words of an entry to their own
 * pages. The lookup runs when the page is opened, so a word becomes a link as soon
 * as it is published, without editing the entries that mention it.
 */
export async function loadVocabularyWordLinks(
  detail: VocabularyDetail,
  locale: string,
  query: Record<string, string>,
): Promise<VocabularyWordLinks> {
  const own = new Set([detail.displayForm, ...detail.forms.map((form) => form.text)]);
  const words = detail.pronunciations.flatMap((pronunciation) => pronunciation.readingItems).flatMap((item) => [
    ...[...item.lexicalRelations, ...item.relatedWords].map(({ target }) => ({
      word: target.displayForm, pinyin: target.pronunciation,
    })),
    ...item.quickDistinctions.map(({ participant, targetExpression }) => ({
      word: participant?.displayForm ?? targetExpression, pinyin: participant?.pronunciation ?? "",
    })),
  ]).filter(({ word }) => !own.has(word));

  return loadCharacterVocabularyLinks({
    glyphs: [...new Set([...own].flatMap((form) => [...form]))],
    relations: words.map(({ word, pinyin }) => ({
      target_ref: { target_descriptor: { family: "vocabulary", lookup_text: word, pinyin } },
    })),
    locale,
    query,
  });
}
