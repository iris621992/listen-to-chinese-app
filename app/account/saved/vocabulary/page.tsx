import { redirect } from "next/navigation";
import { accountHref, resolveAccountLocale } from "@/lib/auth/accountLocale";

type Props = { searchParams: Promise<{ uiLang?: string; lang?: string }> };

/** Former address of the saved-vocabulary page; kept for bookmarks. */
export default async function SavedVocabularyPage({ searchParams }: Props) {
  redirect(accountHref("/account/saved", resolveAccountLocale(await searchParams)));
}
