import { Suspense } from "react";
import VocabularyDetailSearch from "@/app/knowledge/vocabulary/[publicId]/VocabularyDetailSearch";
import surfaceStyles from "@/app/knowledge/vocabulary/[publicId]/VocabularyDetailSurface.module.css";
import CharacterDesignPreview from "./CharacterDesignPreview";

// Owner design review only. No Character DB/RPC, publish or Knowledge mutation.
// Global RootLayout supplies the real YunChinese Header, logo, and shared styles.
export default function CharacterDetailDesignPreviewPage() {
  return (
    <div className={surfaceStyles.surface}>
      <Suspense fallback={null}>
        <VocabularyDetailSearch />
      </Suspense>
      <CharacterDesignPreview />
    </div>
  );
}
