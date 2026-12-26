"use server";

import { readCharacters } from "@/lib/knowledgeLibrary";

const MOST = 20;

/** What the published character entries say. Anyone may read those, so there is nothing to check but the input. */
export async function loadPreviewCharacters(text: string, locale: string) {
  if (typeof text !== "string") return [];
  const glyphs = [...new Set(text.match(/\p{Script=Han}/gu) ?? [])].slice(0, MOST);
  return readCharacters(glyphs, locale === "vi" ? "vi" : "en");
}
