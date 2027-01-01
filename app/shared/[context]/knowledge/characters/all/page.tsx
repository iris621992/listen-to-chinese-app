import { sharedPage } from "@/lib/sharedPage";
import Page from "@/app/knowledge/characters/all/page";

// Kept for every reader; see lib/sharedPages.ts. A new publication clears it (app/api/refresh), and this is the longest wait otherwise.
export const dynamic = "force-static";
export const revalidate = 300;
export const generateStaticParams = () => [];

export default async function KeptAllCharacters({ params }: { params: Promise<{ context: string }> }) {
  return sharedPage((await params).context, (query) => Page({ searchParams: query }));
}
