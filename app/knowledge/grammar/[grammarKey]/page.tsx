// The browser downloads only the small slices of this font that hold the characters on the page.
import "lxgw-wenkai-gb-web/lxgwwenkaigb-regular/result.min.css";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import VocabularyDetailSearch from "@/app/knowledge/vocabulary/[publicId]/VocabularyDetailSearch";
import surface from "@/app/knowledge/vocabulary/[publicId]/VocabularyDetailSurface.module.css";
import { readCharacters } from "@/lib/knowledgeLibrary";
import { grammarWords, pageMetadata } from "@/lib/pageMetadata";
import { readPublishedGrammar, readRelatedGrammar } from "@/lib/publishedGrammar";
import { readLibraryContext, type LibrarySearchParams } from "../../_library/context";
import GrammarLesson from "./GrammarLesson";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ grammarKey: string }>; searchParams: LibrarySearchParams };

export async function generateMetadata({ params, searchParams }: Props) {
  const [{ grammarKey }, { locale }] = await Promise.all([params, readLibraryContext(searchParams)]);
  const page = await readPublishedGrammar(grammarKey);
  return page ? pageMetadata(grammarWords(page, locale), locale, `/knowledge/grammar/${grammarKey}`) : {};
}

export default async function GrammarEntryPage({ params, searchParams }: Props) {
  const [{ grammarKey }, { locale, context }] = await Promise.all([params, readLibraryContext(searchParams)]);
  const page = await readPublishedGrammar(grammarKey);
  if (!page) notFound();
  const [related, characters] = await Promise.all([
    readRelatedGrammar(page.related), readCharacters([...new Set(page.characters)], locale),
  ]);
  return <div className={surface.surface}>
    <Suspense fallback={null}><VocabularyDetailSearch /></Suspense>
    <GrammarLesson page={page} related={related} characters={characters} locale={locale} query={context} />
  </div>;
}
