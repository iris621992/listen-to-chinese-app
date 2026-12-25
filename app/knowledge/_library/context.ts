import type { LibraryLocale } from "@/lib/knowledgeLibrary";
import { resolveInterfaceLocale } from "@/lib/interfaceLocaleRegistry";
import { preservedLearnerContextQuery, type LearnerContextQueryInput } from "@/lib/proficiencyContext";

export type LibrarySearchParams = Promise<Record<string, string | string[] | undefined>>;
export type LearnerContext = Record<string, string>;

const single = (value: string | string[] | undefined) => typeof value === "string" ? value : undefined;

/** The page language and the learner settings that every link on the page carries on. */
export async function readLibraryContext(searchParams: LibrarySearchParams) {
  const params = await searchParams;
  const one = (name: string) => single(params[name]);
  const input: LearnerContextQueryInput = {
    uiLang: one("uiLang"), lang: one("lang"), knowledgeLang: one("knowledgeLang"),
    levelSystem: one("levelSystem"), level: one("level"),
  };
  const locale: LibraryLocale = resolveInterfaceLocale(input.uiLang, input.lang).code === "vi" ? "vi" : "en";
  return { locale, context: preservedLearnerContextQuery(input), one };
}
