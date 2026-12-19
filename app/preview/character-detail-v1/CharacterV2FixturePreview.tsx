"use client";

import { useState } from "react";
import CharacterDraftLesson from "./CharacterDraftLesson";
import type { CharacterOverview, OverviewLocale } from "./characterOverview";

export default function CharacterV2FixturePreview({ character, relations = [], sources, overview, initialLanguage, vocabularyLinks }: {
  character: Record<string, unknown>;
  relations?: unknown[];
  sources: { title: string; url?: string }[];
  overview: CharacterOverview;
  initialLanguage: OverviewLocale;
  vocabularyLinks?: Record<string, string>;
}) {
  const [locale, setLocale] = useState(initialLanguage);

  return <CharacterDraftLesson draft={{ character, relations, sources }} overview={overview}
    locale={locale} onLocaleChange={setLocale} vocabularyLinks={vocabularyLinks} fixturePreview />;
}
