import type { Localized } from "@/lib/grammarPage";

/** The text in the page language. Vietnamese is always written; English may follow later. */
export const inLanguage = (value: Localized, locale: "vi" | "en") => value[locale] || value.vi;
