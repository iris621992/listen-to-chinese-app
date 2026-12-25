import { Suspense } from "react";
import { notFound } from "next/navigation";
import VocabularyDetailSearch from "@/app/knowledge/vocabulary/[publicId]/VocabularyDetailSearch";
import surface from "@/app/knowledge/vocabulary/[publicId]/VocabularyDetailSurface.module.css";
import { readCharacterOverview } from "@/app/preview/character-detail-v1/characterOverview";
import { loadCharacterVocabularyLinks } from "@/lib/characterVocabularyLinks";
import { resolveCharacterContentLanguage } from "@/lib/characterContentLanguage";
import { resolveInterfaceLocale } from "@/lib/interfaceLocaleRegistry";
import { preservedLearnerContextQuery } from "@/lib/proficiencyContext";
import { readPublishedCharacter } from "@/lib/publishedCharacters";
import PublishedCharacterLesson from "./PublishedCharacterLesson";

export const dynamic = "force-dynamic";

export default async function CharacterPage({ params, searchParams }: {
  params: Promise<{ characterKey: string }>;
  searchParams: Promise<{ uiLang?: string; lang?: string; contentLang?: string; knowledgeLang?: string; levelSystem?: string; level?: string }>;
}) {
  const [{ characterKey }, query] = await Promise.all([params, searchParams]);
  const publication = await readPublishedCharacter(characterKey);
  const overview = publication && readCharacterOverview(publication.lesson.character);
  if (!publication || !overview) notFound();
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
