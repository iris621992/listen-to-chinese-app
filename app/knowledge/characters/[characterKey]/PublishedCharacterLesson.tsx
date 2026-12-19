"use client";

import { useState } from "react";
import CharacterDraftLesson from "@/app/preview/character-detail-v1/CharacterDraftLesson";
import type { CharacterOverview, OverviewLocale } from "@/app/preview/character-detail-v1/characterOverview";

export default function PublishedCharacterLesson({ lesson, overview, initialLanguage, catalogHref, vocabularyLinks }: {
  lesson: Record<string, unknown>;
  overview: CharacterOverview;
  initialLanguage: OverviewLocale;
  catalogHref: string;
  vocabularyLinks: Record<string, string>;
}) {
  const [locale, setLocale] = useState(initialLanguage);
  return <CharacterDraftLesson draft={lesson} overview={overview} locale={locale} onLocaleChange={setLocale}
    characterCatalogHref={catalogHref} vocabularyLinks={vocabularyLinks} />;
}
