// The browser downloads only the small slices of this font that hold the characters on the page.
import "lxgw-wenkai-gb-web/lxgwwenkaigb-regular/result.min.css";
import Link from "next/link";
import { Suspense } from "react";
import {
  listCharacters, readLookalikeContrast, readReadingContrast, type LibraryCharacter, type LibraryLocale,
} from "@/lib/knowledgeLibrary";
import { lessonPath } from "@/lib/lessonAddress";
import { sessionHref } from "@/lib/practice/session";
import { readLibraryContext, type LearnerContext, type LibrarySearchParams } from "../_library/context";
import { libraryCopy } from "../_library/copy";
import FamilyTabs from "../_library/FamilyTabs";
import {
  Band, ContrastPair, EntryCards, Hero, LibraryPage, LibrarySearch, Notice, PracticeBanner, SectionHead, Shortcuts,
} from "../_library/parts";
import styles from "../_library/Library.module.css";
import { listMetadata } from "@/lib/listMetadata";

export const dynamic = "force-dynamic";

const LIST_PATH = "/knowledge/characters/all";
const SHOWN = 7;
// Lessons chosen for the "easy to mix up" section. What it says comes from the lessons themselves.
const TWO_READINGS = "好";
const LOOKALIKE = "天";

async function Contrasts({ characters, locale, context }: {
  characters: readonly LibraryCharacter[]; locale: LibraryLocale; context: LearnerContext;
}) {
  const copy = libraryCopy(locale).characters;
  const keyOf = (glyph: string) => characters.find(character => character.glyph === glyph)?.key;
  const [readingKey, lookalikeKey] = [keyOf(TWO_READINGS), keyOf(LOOKALIKE)];
  const [reading, lookalike] = await Promise.all([
    readingKey ? readReadingContrast(readingKey, locale) : null,
    lookalikeKey ? readLookalikeContrast(lookalikeKey, locale) : null,
  ]);
  if (!reading && !lookalike) return null;
  const source = (glyph: string) => ({
    label: copy.contrast.source(glyph), href: { pathname: lessonPath("characters", glyph), query: context },
  });
  return <Band tone="wash">
    <SectionHead {...copy.contrast} />
    {reading && <ContrastPair contrast={reading} source={source(TWO_READINGS)}
      question={copy.readingQuestion(TWO_READINGS, reading.sides.map(side => side.form))} />}
    {lookalike && <ContrastPair contrast={lookalike} source={source(LOOKALIKE)}
      question={copy.lookalikeQuestion(LOOKALIKE, lookalike.sides[1].form)} />}
  </Band>;
}

export const generateMetadata = listMetadata("characters");

export default async function CharactersPage({ searchParams }: { searchParams: LibrarySearchParams }) {
  const { locale, context } = await readLibraryContext(searchParams);
  const copy = libraryCopy(locale);
  const { hero, panel, shortcuts, entries, practice } = copy.characters;
  const characters = await listCharacters(locale);
  return <LibraryPage locale={locale} tabs={<FamilyTabs locale={locale} context={context} current="characters" />}>
    <Hero head={hero} title={panel.title} body={panel.body}>
      <LibrarySearch context={context} family="characters" placeholder={panel.placeholder} submit={copy.search}
        suggestions={panel.suggestions} />
      <Shortcuts path={LIST_PATH} context={context} items={shortcuts} />
    </Hero>
    <Band tone="warm">
      <SectionHead {...entries} />
      {!characters ? <Notice>{copy.unavailable}</Notice> : !characters.length ? <Notice>{copy.empty}</Notice> : <>
        <EntryCards context={context} first={entries.first} read={entries.read} glyphClass={styles.glyph}
          entries={characters.slice(0, SHOWN).map(character => ({
            id: character.key,
            href: lessonPath("characters", character.glyph),
            form: character.glyph,
            reading: character.pinyin.join(", "),
            extra: locale === "vi" ? character.hanViet.join(", ") : undefined,
            meaning: character.meanings.join("\n"),
          }))} />
        <Link href={{ pathname: LIST_PATH, query: context }} className={styles.button}>{entries.all}</Link>
      </>}
    </Band>
    {characters && <Suspense fallback={null}><Contrasts characters={characters} locale={locale} context={context} /></Suspense>}
    <PracticeBanner title={copy.practiceTitle} {...practice} href={sessionHref({ families: ["character"] }, context)} />
  </LibraryPage>;
}
