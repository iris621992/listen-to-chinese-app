import CharacterDraftLesson from "@/app/preview/character-detail-v1/CharacterDraftLesson";
import PracticeLink from "@/components/PracticeLink";
import SavedItemButton from "@/components/SavedItemButton";
import type { LearnerContext } from "@/lib/practice/session";
import type { CharacterOverview } from "@/app/preview/character-detail-v1/characterOverview";

export default function PublishedCharacterLesson({ characterKey, locale, lesson, overview, catalogHref, vocabularyLinks, learnerContext }: {
  characterKey: string;
  locale: string;
  lesson: Record<string, unknown>;
  overview: CharacterOverview;
  catalogHref: string;
  vocabularyLinks: Record<string, string>;
  learnerContext: LearnerContext;
}) {
  return <CharacterDraftLesson draft={lesson} overview={overview}
    characterCatalogHref={catalogHref} vocabularyLinks={vocabularyLinks}
    headerAction={<><PracticeLink id={characterKey} locale={locale} context={learnerContext} /><SavedItemButton kind="character" publicId={characterKey} locale={locale}
      headword={overview.forms[0]?.glyph} /></>} />;
}
