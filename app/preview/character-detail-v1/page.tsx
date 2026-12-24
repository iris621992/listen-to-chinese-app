import { Suspense } from "react";
import VocabularyDetailSearch from "@/app/knowledge/vocabulary/[publicId]/VocabularyDetailSearch";
import surfaceStyles from "@/app/knowledge/vocabulary/[publicId]/VocabularyDetailSurface.module.css";
import CharacterDesignPreview from "./CharacterDesignPreview";
import CharacterOverviewDraft from "./CharacterOverviewDraft";
import CharacterV2FixturePreview from "./CharacterV2FixturePreview";
import { loadCharacterVocabularyLinks } from "@/lib/characterVocabularyLinks";
import { resolveCharacterContentLanguage } from "@/lib/characterContentLanguage";
import { characterFrameLabels } from "./characterFrameLabels";
import { readCharacterOverview } from "./characterOverview";

// Owner design review only. No Character DB/RPC, publish or Knowledge mutation.
// Global RootLayout supplies the real YunChinese Header, logo, and shared styles.
type PageProps = {
  searchParams: Promise<{ sample?: string; contentLang?: string; uiLang?: string; lang?: string; knowledgeLang?: string; handoff?: string; sourceOrigin?: string }>;
};

export async function generateMetadata({ searchParams }: PageProps) {
  const { user } = resolveCharacterContentLanguage(await searchParams);
  return {
    title: `${characterFrameLabels(user).previewTitle} | YunChinese`,
    robots: { index: false, follow: false },
  };
}

export default async function CharacterDetailDesignPreviewPage({ searchParams }: PageProps) {
  const { sample, contentLang, uiLang, lang, knowledgeLang, handoff, sourceOrigin } = await searchParams;
  const language = resolveCharacterContentLanguage({ uiLang, lang, contentLang, knowledgeLang }).active;
  const fixture = sample === "dong-v2" && !handoff && !sourceOrigin
    ? (await import("./dong-v6.character-v2.fixture.json")).default
    : sample === "qing-v2" && !handoff && !sourceOrigin
      ? (await import("./qing-demo.character-v2.fixture.json")).default
      : sample === "hao-v2" && !handoff && !sourceOrigin
        ? (await import("./hao-demo.character-v2.fixture.json")).default
        : undefined;
  const overview = readCharacterOverview(fixture?.character);
  const relations = fixture && "relations" in fixture && Array.isArray(fixture.relations) ? fixture.relations : [];
  const vocabularyLinks = overview
    ? await loadCharacterVocabularyLinks({ glyphs: overview.forms.map(form => form.glyph), relations, locale: language })
    : undefined;
  return (
    <div className={surfaceStyles.surface}>
      <Suspense fallback={null}>
        <VocabularyDetailSearch />
      </Suspense>
      {handoff || sourceOrigin ? (
        <CharacterOverviewDraft handoff={typeof handoff === "string" ? handoff : ""}
          sourceOrigin={typeof sourceOrigin === "string" ? sourceOrigin : ""} />
      ) : fixture && overview ? (
        <CharacterV2FixturePreview
          character={fixture.character}
          relations={relations}
          vocabularyLinks={vocabularyLinks}
          sources={fixture.sources.map(source => ({ title: source.title, url: "url" in source ? source.url : undefined }))}
          overview={overview}
        />
      ) : (
        <CharacterDesignPreview initialSample={sample === "ma" ? "ma" : "dong"} />
      )}
    </div>
  );
}
