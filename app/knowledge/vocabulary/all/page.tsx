import Link from "next/link";
import { listWords } from "@/lib/knowledgeLibrary";
import { wordPath } from "@/lib/lessonAddress";
import { posLabel } from "@/lib/vocabularyPosLabels";
import type { VocabularySearchItem } from "@/lib/vocabularySearch";
import { readLibraryContext, type LibrarySearchParams } from "../../_library/context";
import { pinyinLetter } from "../../_library/browse";
import EntryBrowser, { type Mode } from "../../_library/EntryBrowser";
import styles from "../../_library/Library.module.css";
import { listMetadata } from "@/lib/listMetadata";

export const dynamic = "force-dynamic";

export const generateMetadata = listMetadata("allWords");

export default async function AllWordsPage({ searchParams }: { searchParams: LibrarySearchParams }) {
  const { locale, context, one } = await readLibraryContext(searchParams);
  const vi = locale === "vi";
  const modes: Mode<VocabularySearchItem>[] = [
    { by: "pinyin", name: vi ? "Chữ cái" : "Letter", values: word => [pinyinLetter(word.pronunciation)] },
    {
      by: "pos", name: vi ? "Từ loại" : "Part of speech",
      values: word => word.partOfSpeechCode ? [word.partOfSpeechCode] : [],
      label: code => posLabel(code, locale) ?? code,
    },
  ];
  const words = await listWords(locale);
  const byPinyin = new Intl.Collator("en");
  return <EntryBrowser family="vocabulary" locale={locale} context={context} modes={modes}
    items={words && [...words].sort((left, right) => byPinyin.compare(left.pronunciation, right.pronunciation))}
    view={{ by: one("by"), value: one("value"), page: one("page") }}>
    {shown => <div className={styles.wordGrid}>{shown.map(word => <Link key={word.publicId} href={{ pathname: wordPath(word, words ?? []), query: context }} prefetch={false}
      className={styles.wordCard}>
      <span className={styles.wordHead}>
        <span lang="zh" className={styles.word}>{word.displayForm}</span><strong>{word.pronunciation}</strong>
      </span>
      <span>{word.learnerSummary}</span>
      <small>{posLabel(word.partOfSpeechCode, locale)}</small>
    </Link>)}</div>}
  </EntryBrowser>;
}
