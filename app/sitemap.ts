import type { MetadataRoute } from "next";
import { listCharacters, listWords } from "@/lib/knowledgeLibrary";
import { lessonPath, wordPath } from "@/lib/lessonAddress";
import { LIST_PAGES, LISTED_LOCALES, otherLanguages, publicAddress } from "@/lib/pageMetadata";
import { listGrammar } from "@/lib/publishedGrammar";

// The lists are read through the kept copies of published content, so a visit here costs the database little.
export const dynamic = "force-dynamic";

/** Every page search engines may list, in each language. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [words, characters, grammar] = await Promise.all([listWords("en"), listCharacters("en"), listGrammar()]);
  // A short list would tell search engines that lessons are gone; after an error they keep the list they have.
  if (!words || !characters || !grammar) throw new Error("The published lessons could not be listed.");
  const lists = Object.values(LIST_PAGES).map(({ path }) => path)
    .filter((path) => grammar.length > 0 || !path.startsWith("/knowledge/grammar"));
  const paths = new Set([
    ...lists,
    ...words.map((word) => wordPath(word, words)),
    ...characters.map(({ glyph }) => lessonPath("characters", glyph)),
    ...grammar.map(({ key }) => `/knowledge/grammar/${key}`),
  ]);
  return [...paths].flatMap((path) => LISTED_LOCALES.map((locale) => ({
    url: publicAddress(path, locale), alternates: { languages: otherLanguages(path) },
  })));
}
