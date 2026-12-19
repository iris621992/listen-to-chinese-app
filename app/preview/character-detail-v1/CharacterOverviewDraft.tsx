"use client";

import { useEffect, useState } from "react";
import { readCharacterOverview, type CharacterOverview, type OverviewLocale } from "./characterOverview";
import CharacterDraftLesson from "./CharacterDraftLesson";
import styles from "./CharacterDesignPreview.module.css";

const TIMEOUT_MS = 12000;
const HANDOFF = /^[a-f0-9-]{36}$/u;

function trustedAdminOrigin(origin: string) {
  return origin === "https://admin.yunchinese.com"
    || origin === "https://listen-to-chinese-staging.vercel.app"
    || /^https:\/\/listen-to-chinese-staging-[a-z0-9]+-listening-chinese-with-me\.vercel\.app$/u.test(origin)
    || (process.env.NODE_ENV === "development" && origin === "http://127.0.0.1:3087");
}

export default function CharacterOverviewDraft({ handoff, sourceOrigin, initialLanguage }: {
  handoff: string;
  sourceOrigin: string;
  initialLanguage: OverviewLocale;
}) {
  const [lesson, setLesson] = useState<{ draft: Record<string, unknown>; overview: CharacterOverview } | null>(null);
  const [failed, setFailed] = useState(false);
  const [locale, setLocale] = useState<OverviewLocale>(initialLanguage);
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
        || event.data?.type !== "YUNCHINESE_CHARACTER_DRAFT_DATA_V2" || event.data.handoff !== handoff) return;
      window.removeEventListener("message", receive);
      window.clearTimeout(timer);
      const draft: unknown = event.data.draft;
      if (!draft || typeof draft !== "object" || Array.isArray(draft)) { setFailed(true); return; }
      const packageData = draft as Record<string, unknown>;
      const overview = readCharacterOverview(packageData.character);
      if (overview && packageData.schema_version === "yunchinese.character.knowledge.v2") setLesson({ draft: packageData, overview });
      else setFailed(true);
      window.opener = null;
    };

    window.addEventListener("message", receive);
    opener.postMessage({ type: "YUNCHINESE_CHARACTER_DRAFT_READY_V2", handoff }, sourceOrigin);
    return () => {
      window.removeEventListener("message", receive);
      window.clearTimeout(timer);
    };
  }, [handoff, sourceOrigin, valid]);

  if (lesson && !failed) {
    return <CharacterDraftLesson draft={lesson.draft} overview={lesson.overview} locale={locale} onLocaleChange={setLocale} />;
  }

  return (
    <main className={styles.page}>
      <p className={styles.panel} role={failed || !valid ? "alert" : "status"}>
        {failed || !valid ? "Không mở được bản xem trước. Hãy mở lại từ Admin Hán tự."
          : "Đang nhận bản nháp từ Admin…"}
      </p>
    </main>
  );
}
