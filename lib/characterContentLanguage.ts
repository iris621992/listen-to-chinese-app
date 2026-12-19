import { resolveInterfaceLocale } from "./interfaceLocaleRegistry";

export type CharacterUserLanguage = "vi" | "en";
export type CharacterContentLanguage = { user: CharacterUserLanguage; active: CharacterUserLanguage | "zh" };

type Query = {
  uiLang?: string | null;
  lang?: string | null;
  contentLang?: string | null;
  knowledgeLang?: string | null;
};

// Same rule as Vocabulary: the site language decides the learner's language, and
// `knowledgeLang` switches the lesson between that language and Chinese.
// `contentLang` is the older preview parameter and only fills what those two leave open.
export function resolveCharacterContentLanguage({ uiLang, lang, contentLang, knowledgeLang }: Query): CharacterContentLanguage {
  const site = resolveInterfaceLocale(uiLang, lang);
  const user = site.source === "default" && (contentLang === "vi" || contentLang === "en")
    ? contentLang : site.code === "vi" ? "vi" : "en";
  const chinese = knowledgeLang === "zh" || (knowledgeLang !== "user" && contentLang === "zh");
  return { user, active: chinese ? "zh" : user };
}
