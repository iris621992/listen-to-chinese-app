import { sharedMetadata, sharedPage } from "@/lib/sharedPage";
import Page, { generateMetadata as ordinaryMetadata } from "@/app/knowledge/characters/[characterKey]/page";

// Kept for every reader; see lib/sharedPages.ts. A new publication clears it (app/api/refresh), and this is the longest wait otherwise.
export const dynamic = "force-static";
export const revalidate = 300;
export const generateStaticParams = () => [];

export async function generateMetadata({ params }: { params: Promise<{ context: string; characterKey: string }> }) {
  return sharedMetadata((await params).context, (query) => ordinaryMetadata({ params, searchParams: query }));
}

export default async function KeptCharacter({ params }: { params: Promise<{ context: string; characterKey: string }> }) {
  return sharedPage((await params).context, (query) => Page({ params, searchParams: query }));
}
