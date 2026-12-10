import { Suspense } from "react";
import VocabularyDetailSearch from "../../knowledge/vocabulary/[publicId]/VocabularyDetailSearch";
import surfaceStyles from "../../knowledge/vocabulary/[publicId]/VocabularyDetailSurface.module.css";
import CharacterPreview from "./CharacterPreview";

// Owner visual-review route only: no Character runtime, save, publication or staging calls.
export default async function Page({searchParams}:{searchParams:Promise<{uiLang?:string;lang?:string}>}) {
  const q=await searchParams;
  const locale=(q.uiLang??q.lang)==="en"?"en":"vi";
  return <div className={surfaceStyles.surface}>
    <Suspense fallback={null}><VocabularyDetailSearch /></Suspense>
    <CharacterPreview locale={locale}/>
  </div>;
}
