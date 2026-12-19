import { Suspense } from "react";
import { notFound } from "next/navigation";
import VocabularyDetailSearch from "@/app/knowledge/vocabulary/[publicId]/VocabularyDetailSearch";
import surface from "@/app/knowledge/vocabulary/[publicId]/VocabularyDetailSurface.module.css";
import { readCharacterOverview } from "@/app/preview/character-detail-v1/characterOverview";
import { loadCharacterVocabularyLinks } from "@/lib/characterVocabularyLinks";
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
  const requested = query.contentLang ?? query.knowledgeLang ?? query.uiLang ?? query.lang;
  const language = requested === "en" || requested === "zh" ? requested : "vi";
  const learnerContext = preservedLearnerContextQuery(query);
  const vocabularyLinks = await loadCharacterVocabularyLinks({
    glyphs: overview.forms.map(form => form.glyph), relations: publication.lesson.relations,
    locale: language, query: learnerContext,
  });
  const catalog = new URLSearchParams({ ...learnerContext, family: "characters" });
  return <div className={surface.surface} data-character-revision={publication.revision}>
    <Suspense fallback={null}><VocabularyDetailSearch /></Suspense>
    <PublishedCharacterLesson lesson={publication.lesson} overview={overview} initialLanguage={language} vocabularyLinks={vocabularyLinks}
      catalogHref={`/knowledge?${catalog}`} />
  </div>;
}
