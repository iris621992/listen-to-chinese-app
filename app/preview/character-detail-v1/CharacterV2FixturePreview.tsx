import CharacterDraftLesson from "./CharacterDraftLesson";
import type { CharacterOverview } from "./characterOverview";

export default function CharacterV2FixturePreview({ character, relations = [], sources, overview, vocabularyLinks }: {
  character: Record<string, unknown>;
  relations?: unknown[];
  sources: { title: string; url?: string }[];
  overview: CharacterOverview;
  vocabularyLinks?: Record<string, string>;
}) {
  return <CharacterDraftLesson draft={{ character, relations, sources }} overview={overview}
    vocabularyLinks={vocabularyLinks} fixturePreview />;
}
