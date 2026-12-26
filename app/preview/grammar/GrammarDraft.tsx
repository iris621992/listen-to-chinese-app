"use client";

import { useEffect, useState } from "react";
import GrammarLesson, { type RelatedGrammar } from "@/app/knowledge/grammar/[grammarKey]/GrammarLesson";
import { readGrammarPage, type GrammarPage } from "@/lib/grammarPage";
import type { LibraryCharacter, LibraryLocale } from "@/lib/knowledgeLibrary";
import { trustedAdminOrigin } from "../trustedAdminOrigin";
import { loadPreviewCharacters } from "./actions";
import styles from "@/app/knowledge/grammar/[grammarKey]/GrammarLesson.module.css";

const TIMEOUT_MS = 12000;
const HANDOFF = /^[a-f0-9-]{36}$/u;
const NOTICE = {
  vi: { loading: "Đang nhận bản nháp từ Admin…", failed: "Chưa nhận được bản nháp. Hãy mở lại trang xem trước từ Admin." },
  en: { loading: "Receiving the draft from Admin…", failed: "The draft did not arrive. Please open the preview from Admin again." },
};

function readRelated(value: unknown): RelatedGrammar[] {
  return Array.isArray(value) ? value.flatMap(item => typeof item?.formula === "string" && typeof item.title?.vi === "string"
    ? [{ formula: item.formula, title: { vi: item.title.vi, en: String(item.title.en ?? "") } }] : []) : [];
}

/** Shows the page the Admin has open, saved or not. Nothing here is stored. */
export default function GrammarDraft({ handoff, sourceOrigin, locale, query }: {
  handoff: string; sourceOrigin: string; locale: LibraryLocale; query: Record<string, string>;
}) {
  const [draft, setDraft] = useState<{ page: GrammarPage; related: RelatedGrammar[] } | null>(null);
  const [characters, setCharacters] = useState<LibraryCharacter[]>([]);
  const [failed, setFailed] = useState(false);
  const valid = HANDOFF.test(handoff) && trustedAdminOrigin(sourceOrigin);

  useEffect(() => {
    const opener = window.opener;
    if (!valid || !opener) {
      const timer = window.setTimeout(() => setFailed(true), 0);
      return () => window.clearTimeout(timer);
    }
    const timer = window.setTimeout(() => setFailed(true), TIMEOUT_MS);
    const receive = (event: MessageEvent) => {
      if (event.origin !== sourceOrigin || event.source !== opener
        || event.data?.type !== "YUNCHINESE_GRAMMAR_DRAFT_DATA_V1" || event.data.handoff !== handoff) return;
      window.removeEventListener("message", receive);
      window.clearTimeout(timer);
      window.opener = null;
      const page = readGrammarPage(event.data.page);
      if (!page) { setFailed(true); return; }
      setDraft({ page, related: readRelated(event.data.related) });
      // The page is complete without these facts, so it does not wait for them.
      loadPreviewCharacters(page.characters, locale).then(setCharacters, () => undefined);
    };
    window.addEventListener("message", receive);
    opener.postMessage({ type: "YUNCHINESE_GRAMMAR_DRAFT_READY_V1", handoff }, sourceOrigin);
    return () => {
      window.removeEventListener("message", receive);
      window.clearTimeout(timer);
    };
  }, [handoff, locale, sourceOrigin, valid]);

  if (draft) return <GrammarLesson {...draft} characters={characters} locale={locale} query={query} />;
  const lost = failed || !valid;
  return <main className={styles.page}><p className={`${styles.card} ${styles.section}`} role={lost ? "alert" : "status"}>
    {lost ? NOTICE[locale].failed : NOTICE[locale].loading}
  </p></main>;
}
