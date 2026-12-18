"use client";

import { useState } from "react";
import CharacterDraftLesson from "./CharacterDraftLesson";
import type { CharacterOverview, OverviewLocale } from "./characterOverview";

export default function CharacterV2FixturePreview({ character, relations = [], sources, overview, initialLanguage }: {
  character: Record<string, unknown>;
  relations?: unknown[];
  sources: { title: string; url?: string }[];
  overview: CharacterOverview;
  initialLanguage: OverviewLocale;
}) {
  const [locale, setLocale] = useState(initialLanguage);

  return <CharacterDraftLesson draft={{ character, relations, sources }} overview={overview}
    locale={locale} onLocaleChange={setLocale} fixturePreview />;
}
