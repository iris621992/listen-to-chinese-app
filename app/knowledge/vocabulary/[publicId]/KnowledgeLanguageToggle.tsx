"use client";

import { useRouter } from "next/navigation";
import { usePagePath, usePageQuery } from "@/components/usePageAddress";
import {
  KNOWLEDGE_LANGUAGE_PARAM,
  VOCABULARY_LOCALE_CHANGE_EVENT,
  type KnowledgeLanguage,
} from "@/lib/knowledgeLanguage";
import styles from "./VocabularyDetail.module.css";

type Props = {
  value: KnowledgeLanguage;
  userLanguageLabel: string;
  compact?: boolean;
};

export default function KnowledgeLanguageToggle({
  value,
  userLanguageLabel,
  compact = false,
}: Props) {
  const pathname = usePagePath();
  const router = useRouter();
  const searchParams = usePageQuery();

  function select(nextValue: KnowledgeLanguage) {
    if (nextValue === value) return;
    const next = new URLSearchParams(searchParams.toString());
    next.set(KNOWLEDGE_LANGUAGE_PARAM, nextValue);
    const query = next.toString();
    const hash = window.location.hash;
    window.dispatchEvent(new Event(VOCABULARY_LOCALE_CHANGE_EVENT));
    router.replace(`${pathname}${query ? `?${query}` : ""}${hash}`, { scroll: false });
  }

  return (
    <span
      className={styles.contentToggle}
      data-knowledge-language-toggle="true"
      data-compact={compact ? "true" : "false"}
      role="group"
      aria-label="Knowledge content language"
    >
      <button
        type="button"
        className={styles.contentToggleButton}
        aria-pressed={value === "user"}
        onClick={() => select("user")}
      >
        {userLanguageLabel}
      </button>
      <button
        type="button"
        className={styles.contentToggleButton}
        aria-pressed={value === "zh"}
        onClick={() => select("zh")}
      >
        中文
      </button>
    </span>
  );
}
