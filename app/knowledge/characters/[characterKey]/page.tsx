import { Suspense } from "react";
import { notFound, permanentRedirect } from "next/navigation";
import VocabularyDetailSearch from "@/app/knowledge/vocabulary/[publicId]/VocabularyDetailSearch";
import surface from "@/app/knowledge/vocabulary/[publicId]/VocabularyDetailSurface.module.css";
import { readCharacterOverview } from "@/app/preview/character-detail-v1/characterOverview";
import { loadCharacterVocabularyLinks } from "@/lib/characterVocabularyLinks";
import { resolveCharacterContentLanguage } from "@/lib/characterContentLanguage";
import { resolveInterfaceLocale } from "@/lib/interfaceLocaleRegistry";
import { lessonPath, readAddress, withAddressQuery } from "@/lib/lessonAddress";
import { characterWords, pageMetadata } from "@/lib/pageMetadata";
import { preservedLearnerContextQuery } from "@/lib/proficiencyContext";
import { readPublishedCharacter } from "@/lib/publishedCharacters";
import PublishedCharacterLesson from "./PublishedCharacterLesson";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ characterKey: string }>;
  searchParams: Promise<{ uiLang?: string; lang?: string; contentLang?: string; knowledgeLang?: string; levelSystem?: string; level?: string }>;
};

export async function generateMetadata({ params, searchParams }: Props) {
  const [{ characterKey }, query] = await Promise.all([params, searchParams]);
  const publication = await readPublishedCharacter(readAddress(characterKey));
  const overview = publication && readCharacterOverview(publication.lesson.character);
  if (!publication || !overview) return {};
  return pageMetadata(characterWords(overview, resolveCharacterContentLanguage(query).user, publication.lesson.character),
    resolveInterfaceLocale(query.uiLang, query.lang).code, lessonPath("characters", publication.glyph));
}

export default async function CharacterPage({ params, searchParams }: Props) {
  const [{ characterKey: part }, query] = await Promise.all([params, searchParams]);
  const address = readAddress(part);
  const publication = await readPublishedCharacter(address);
  const overview = publication && readCharacterOverview(publication.lesson.character);
  if (!publication || !overview) notFound();
  const characterKey = publication.key;
  if (address === characterKey) permanentRedirect(withAddressQuery(lessonPath("characters", publication.glyph), query));
  const language = resolveCharacterContentLanguage(query).active;
  const learnerContext = preservedLearnerContextQuery(query);
  const vocabularyLinks = await loadCharacterVocabularyLinks({
    glyphs: overview.forms.map(form => form.glyph), relations: publication.lesson.relations,
    locale: language, query: learnerContext,
  });
  const catalog = new URLSearchParams(learnerContext).toString();
  return <div className={surface.surface} data-character-revision={publication.revision}>
    <Suspense fallback={null}><VocabularyDetailSearch /></Suspense>
    <PublishedCharacterLesson characterKey={characterKey} locale={resolveInterfaceLocale(query.uiLang, query.lang).code} lesson={publication.lesson} overview={overview} vocabularyLinks={vocabularyLinks} learnerContext={learnerContext}
      catalogHref={`/knowledge/characters${catalog ? `?${catalog}` : ""}`} />
  </div>;
}
