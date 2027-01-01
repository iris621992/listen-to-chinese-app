import { sharedPage } from "@/lib/sharedPage";
import Page from "@/app/knowledge/vocabulary/[publicId]/page";

// Kept for every reader; see lib/sharedPages.ts. A new publication clears it (app/api/refresh), and this is the longest wait otherwise.
export const dynamic = "force-static";
export const revalidate = 300;
export const generateStaticParams = () => [];

export default async function KeptWord({ params }: { params: Promise<{ context: string; publicId: string }> }) {
  return sharedPage((await params).context, (query) => Page({ params, searchParams: query }));
}
