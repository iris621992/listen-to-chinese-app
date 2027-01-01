"use client";

import { usePageQuery } from "@/components/usePageAddress";
import { resolveCharacterContentLanguage } from "@/lib/characterContentLanguage";
import { preservedLearnerContextQuery } from "@/lib/proficiencyContext";
import { KNOWLEDGE_LANGUAGE_PARAM, type KnowledgeLanguage } from "@/lib/knowledgeLanguage";

// Every language is already in the lesson, so switching only rewrites the address.
// A server navigation is not needed, and an unsaved Admin draft stays on the page.
export function useCharacterContentLanguage() {
  const params = usePageQuery();
  const language = resolveCharacterContentLanguage({
    uiLang: params.get("uiLang"), lang: params.get("lang"),
    contentLang: params.get("contentLang"), knowledgeLang: params.get(KNOWLEDGE_LANGUAGE_PARAM),
  });
  const select = (value: KnowledgeLanguage) => {
    const url = new URL(window.location.href);
    url.searchParams.set(KNOWLEDGE_LANGUAGE_PARAM, value);
    window.history.replaceState(null, "", url);
  };
  const context = new URLSearchParams(preservedLearnerContextQuery(Object.fromEntries(params))).toString();
  return { ...language, select, knowledgeHref: context ? `/knowledge?${context}` : "/knowledge" };
}
