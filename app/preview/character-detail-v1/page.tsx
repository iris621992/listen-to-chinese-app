import { Suspense } from "react";
import VocabularyDetailSearch from "@/app/knowledge/vocabulary/[publicId]/VocabularyDetailSearch";
import surfaceStyles from "@/app/knowledge/vocabulary/[publicId]/VocabularyDetailSurface.module.css";
import CharacterDesignPreview from "./CharacterDesignPreview";
import CharacterOverviewDraft from "./CharacterOverviewDraft";
import CharacterV2FixturePreview from "./CharacterV2FixturePreview";
import { loadCharacterVocabularyLinks } from "@/lib/characterVocabularyLinks";
import { readCharacterOverview } from "./characterOverview";

// Owner design review only. No Character DB/RPC, publish or Knowledge mutation.
// Global RootLayout supplies the real YunChinese Header, logo, and shared styles.
export const metadata = {
  title: "Xem trước Hán tự | YunChinese",
  robots: { index: false, follow: false },
};

export default async function CharacterDetailDesignPreviewPage({
  searchParams,
}: {
  searchParams: Promise<{ sample?: string; contentLang?: string; uiLang?: string; knowledgeLang?: string; handoff?: string; sourceOrigin?: string }>;
}) {
  const { sample, contentLang, uiLang, knowledgeLang, handoff, sourceOrigin } = await searchParams;
  const initialLanguage = contentLang === "zh" || contentLang === "vi" || contentLang === "en"
    ? contentLang
    : knowledgeLang === "zh" ? "zh" : uiLang === "en" ? "en" : "vi";
  const fixture = sample === "dong-v2" && !handoff && !sourceOrigin
    ? (await import("./dong-v6.character-v2.fixture.json")).default
    : sample === "qing-v2" && !handoff && !sourceOrigin
      ? (await import("./qing-demo.character-v2.fixture.json")).default
      : undefined;
  const overview = readCharacterOverview(fixture?.character);
  const relations = fixture && "relations" in fixture && Array.isArray(fixture.relations) ? fixture.relations : [];
  const vocabularyLinks = overview
    ? await loadCharacterVocabularyLinks({ glyphs: overview.forms.map(form => form.glyph), relations, locale: initialLanguage })
    : undefined;
  return (
    <div className={surfaceStyles.surface}>
      <Suspense fallback={null}>
        <VocabularyDetailSearch />
      </Suspense>
      {handoff || sourceOrigin ? (
        <CharacterOverviewDraft handoff={typeof handoff === "string" ? handoff : ""}
          sourceOrigin={typeof sourceOrigin === "string" ? sourceOrigin : ""} initialLanguage={initialLanguage} />
      ) : fixture && overview ? (
        <CharacterV2FixturePreview
          character={fixture.character}
          relations={relations}
          vocabularyLinks={vocabularyLinks}
          sources={fixture.sources.map(({ title, url }) => ({ title, url }))}
          overview={overview}
          initialLanguage={initialLanguage}
        />
      ) : (
        <CharacterDesignPreview initialSample={sample === "ma" ? "ma" : "dong"} />
      )}
    </div>
  );
}
