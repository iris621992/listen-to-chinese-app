import { Suspense } from "react";
import VocabularyDetailSearch from "@/app/knowledge/vocabulary/[publicId]/VocabularyDetailSearch";
import surfaceStyles from "@/app/knowledge/vocabulary/[publicId]/VocabularyDetailSurface.module.css";
import CharacterDesignPreview from "./CharacterDesignPreview";

// Owner design review only. No Character DB/RPC, publish or Knowledge mutation.
// Global RootLayout supplies the real YunChinese Header, logo, and shared styles.
export const metadata = {
  title: "Xem trước Hán tự | YunChinese",
  robots: { index: false, follow: false },
};

export default async function CharacterDetailDesignPreviewPage({
  searchParams,
}: {
  searchParams: Promise<{ sample?: string }>;
}) {
  const { sample } = await searchParams;
  return (
    <div className={surfaceStyles.surface}>
      <Suspense fallback={null}>
        <VocabularyDetailSearch />
      </Suspense>
      <CharacterDesignPreview initialSample={sample === "ma" ? "ma" : "dong"} />
    </div>
  );
}
