import { isGrammarOpen } from "@/lib/publishedGrammar";
import { FAMILIES } from "./copy";

/** The families, where one that has nothing published yet stands without its page. */
export async function openFamilies(): Promise<typeof FAMILIES> {
  const grammarOpen = await isGrammarOpen();
  return FAMILIES.map(family => family.key === "grammar" && !grammarOpen ? { ...family, path: undefined } : family);
}
