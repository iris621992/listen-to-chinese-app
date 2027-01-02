import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { listWords, readWordContrast, type LibraryLocale } from "@/lib/knowledgeLibrary";
import { wordPath } from "@/lib/lessonAddress";
import { sessionHref } from "@/lib/practice/session";
import type { VocabularySearchItem } from "@/lib/vocabularySearch";
import { readLibraryContext, type LearnerContext, type LibrarySearchParams } from "../_library/context";
import { libraryCopy } from "../_library/copy";
import FamilyTabs from "../_library/FamilyTabs";
import {
  Band, ContrastPair, EntryCards, Hero, LibraryPage, LibrarySearch, Notice, PracticeBanner, SectionHead, Shortcuts,
} from "../_library/parts";
import styles from "../_library/Library.module.css";
import { listMetadata } from "@/lib/listMetadata";

export const dynamic = "force-dynamic";

const LIST_PATH = "/knowledge/vocabulary/all";
const SHOWN = 7;
// The words the page opens with, in this order. Other published words fill the places of any that are missing.
const FIRST_WORDS = ["喜欢", "知道", "懂", "爱", "本", "吧", "杯子"];
// The word whose comparison is shown. What it says comes from the published entry.
const COMPARED_WORD = "喜欢";

const SEARCH_PARAMS = ["q", "family", "searchBy"];

/** This address used to be the search page, so old search links keep leading to their results. */
async function redirectOldSearch(searchParams: LibrarySearchParams) {
  const query = await searchParams;
  if (!SEARCH_PARAMS.some((name) => query[name])) return;
  const params = new URLSearchParams();
  Object.entries(query).forEach(([key, value]) => {
    if (Array.isArray(value)) {
      value.forEach((item) => params.append(key, item));
    } else if (value) {
      params.set(key, value);
    }
  });
  redirect(`/knowledge?${params}`);
}

function openingWords(words: readonly VocabularySearchItem[]) {
  const chosen = FIRST_WORDS.flatMap(form => words.find(word => word.displayForm === form) ?? []);
  return [...chosen, ...words.filter(word => !chosen.includes(word))].slice(0, SHOWN);
}

async function WordContrast({ word, locale, context }: {
  word: VocabularySearchItem; locale: LibraryLocale; context: LearnerContext;
}) {
  const { contrast: head } = libraryCopy(locale).vocabulary;
  const contrast = await readWordContrast(word, locale);
  return contrast && <Band tone="wash">
    <SectionHead {...head} />
    <ContrastPair contrast={contrast} source={{
      label: head.source(word.displayForm), href: { pathname: wordPath(word), query: context },
    }} />
  </Band>;
}

export const generateMetadata = listMetadata("vocabulary");

export default async function VocabularyPage({ searchParams }: { searchParams: LibrarySearchParams }) {
  await redirectOldSearch(searchParams);
  const { locale, context } = await readLibraryContext(searchParams);
  const copy = libraryCopy(locale);
  const { hero, panel, shortcuts, entries, practice } = copy.vocabulary;
  const words = await listWords(locale);
  const compared = words?.find(word => word.displayForm === COMPARED_WORD);
  return <LibraryPage locale={locale} tabs={<FamilyTabs locale={locale} context={context} current="vocabulary" />}>
    <Hero head={hero} title={panel.title} body={panel.body}>
      <LibrarySearch context={context} family="vocabulary" placeholder={panel.placeholder} submit={copy.search}
        suggestions={panel.suggestions} />
      <Shortcuts path={LIST_PATH} context={context} items={shortcuts} />
    </Hero>
    <Band tone="warm">
      <SectionHead {...entries} />
      {!words ? <Notice>{copy.unavailable}</Notice> : !words.length ? <Notice>{copy.empty}</Notice> : <>
        <EntryCards context={context} first={entries.first} read={entries.read} glyphClass={styles.word}
          entries={openingWords(words).map(word => ({
            id: word.publicId,
            href: wordPath(word, words),
            form: word.displayForm,
            reading: word.pronunciation,
            meaning: word.learnerSummary,
          }))} />
        <Link href={{ pathname: LIST_PATH, query: context }} className={styles.button}>{entries.all}</Link>
      </>}
    </Band>
    {compared && <Suspense fallback={null}><WordContrast word={compared} locale={locale} context={context} /></Suspense>}
    <PracticeBanner title={copy.practiceTitle} {...practice} href={sessionHref({ families: ["vocabulary"] }, context)} />
  </LibraryPage>;
}
