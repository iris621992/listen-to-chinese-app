import "lxgw-wenkai-gb-web/lxgwwenkaigb-regular/result.min.css";
import surface from "@/app/knowledge/vocabulary/[publicId]/VocabularyDetailSurface.module.css";
import { readLibraryContext, type LibrarySearchParams } from "@/app/knowledge/_library/context";
import GrammarDraft from "./GrammarDraft";

// Opened by the Admin to show a page that is still being written.
export const metadata = { title: "Ngữ pháp | YunChinese", robots: { index: false, follow: false } };

export default async function GrammarPreviewPage({ searchParams }: { searchParams: LibrarySearchParams }) {
  const { locale, context, one } = await readLibraryContext(searchParams);
  return <div className={surface.surface}>
    <GrammarDraft handoff={one("handoff") ?? ""} sourceOrigin={one("sourceOrigin") ?? ""} locale={locale} query={context} />
  </div>;
}
