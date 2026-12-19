import CharacterDraftLesson from "@/app/preview/character-detail-v1/CharacterDraftLesson";
import type { CharacterOverview } from "@/app/preview/character-detail-v1/characterOverview";

export default function PublishedCharacterLesson({ lesson, overview, catalogHref, vocabularyLinks }: {
  lesson: Record<string, unknown>;
  overview: CharacterOverview;
  catalogHref: string;
  vocabularyLinks: Record<string, string>;
}) {
  return <CharacterDraftLesson draft={lesson} overview={overview}
    characterCatalogHref={catalogHref} vocabularyLinks={vocabularyLinks} />;
}
