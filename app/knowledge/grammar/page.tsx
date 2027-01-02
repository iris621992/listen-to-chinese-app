// The browser downloads only the small slices of this font that hold the characters on the page.
import "lxgw-wenkai-gb-web/lxgwwenkaigb-regular/result.min.css";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { GRAMMAR_GROUPS } from "@/lib/grammarPage";
import { inLanguage } from "@/lib/grammarText";
import type { LibraryLocale } from "@/lib/knowledgeLibrary";
import { practiceHref } from "@/lib/practice/session";
import { grammarContrast, listGrammar, readPublishedGrammar, searchGrammar, type GrammarEntry } from "@/lib/publishedGrammar";
import { readLibraryContext, type LearnerContext, type LibrarySearchParams } from "../_library/context";
import { libraryCopy } from "../_library/copy";
import FamilyTabs from "../_library/FamilyTabs";
import {
  Band, ContrastPair, EntryCards, Hero, LibraryPage, LibrarySearch, Notice, PracticeBanner, SectionHead, Shortcuts,
} from "../_library/parts";
import styles from "../_library/Library.module.css";
import { Mixed } from "./ChineseText";
import { listMetadata } from "@/lib/listMetadata";

export const dynamic = "force-dynamic";

const LIST_PATH = "/knowledge/grammar/all";
const SHOWN = 7;
const SHOWN_FOUNDATIONS = 8;
const LONGEST_SAMPLE = 9;

const pageHref = (key: string) => `/knowledge/grammar/${key}`;

function Groups({ structures, locale, context }: {
  structures: readonly GrammarEntry[]; locale: LibraryLocale; context: LearnerContext;
}) {
  const copy = libraryCopy(locale).grammar.groups;
  return <div className={styles.groups}>
    {GRAMMAR_GROUPS.flatMap(group => {
      const members = structures.filter(entry => entry.group === group.key);
      const samples = members.map(entry => entry.glyph || entry.formula).filter(form => form.length <= LONGEST_SAMPLE).slice(0, 3);
      return members.length ? [<Link key={group.key} className={styles.group}
        href={{ pathname: LIST_PATH, query: { ...context, by: "group", value: group.key } }}>
        <h3>{group[locale]}</h3>
        <p><Mixed>{copy.bodies[group.key]}</Mixed></p>
        <div className={styles.patterns}>{samples.map(form => <span key={form} lang="zh">{form}</span>)}</div>
        <b>{copy.see(members.length)} →</b>
      </Link>] : [];
    })}
  </div>;
}

async function GrammarContrast({ entry, locale, context }: {
  entry: GrammarEntry; locale: LibraryLocale; context: LearnerContext;
}) {
  const copy = libraryCopy(locale).grammar;
  const page = await readPublishedGrammar(entry.key).catch(() => null);
  const contrast = page && grammarContrast(page, locale);
  return contrast && <Band tone="wash">
    <SectionHead {...copy.contrast} />
    <ContrastPair contrast={contrast} question={copy.question(contrast.sides[0].form, contrast.sides[1].form)}
      source={{ label: copy.contrast.source(inLanguage(entry.title, locale)), href: { pathname: pageHref(entry.key), query: context } }} />
  </Band>;
}

export const generateMetadata = listMetadata("grammar");

export default async function GrammarPage({ searchParams }: { searchParams: LibrarySearchParams }) {
  const { locale, context } = await readLibraryContext(searchParams);
  const pages = await listGrammar();
  // The family opens with its first published page.
  if (pages?.length === 0) notFound();
  const copy = libraryCopy(locale);
  const { hero, panel, shortcuts, groups, entries, foundations, practice } = copy.grammar;
  const structures = (pages ?? []).filter(entry => !entry.foundation);
  const basics = (pages ?? []).filter(entry => entry.foundation);
  const newest = [...structures].sort((left, right) => right.publishedAt.localeCompare(left.publishedAt));
  const compared = newest.find(entry => entry.compared);
  return <LibraryPage locale={locale} tabs={<FamilyTabs locale={locale} context={context} current="grammar" />}>
    <Hero head={hero} title={panel.title} body={panel.body}>
      <LibrarySearch context={context} family="grammar" placeholder={panel.placeholder} submit={copy.search}
        suggestions={panel.suggestions.filter(query => searchGrammar(pages ?? [], query).length > 0)} />
      <Shortcuts path={LIST_PATH} context={context} items={shortcuts} />
    </Hero>
    {!pages && <Band tone="warm"><Notice>{copy.unavailable}</Notice></Band>}
    {structures.length > 0 && <>
      <Band tone="warm">
        <SectionHead eyebrow={groups.eyebrow} title={groups.title} body={groups.body} />
        <Groups structures={structures} locale={locale} context={context} />
      </Band>
      <Band>
        <SectionHead {...entries} />
        <EntryCards context={context} first={entries.first} read={entries.read} glyphClass={styles.pattern}
          entries={newest.slice(0, SHOWN).map(entry => ({
            id: entry.key,
            href: pageHref(entry.key),
            form: entry.glyph || entry.formula,
            glyphClass: entry.glyph ? styles.glyph : undefined,
            reading: inLanguage(entry.title, locale),
            meaning: inLanguage(entry.use, locale),
          }))} />
        <Link href={{ pathname: LIST_PATH, query: context }} className={styles.button}>{entries.all}</Link>
      </Band>
    </>}
    {compared && <Suspense fallback={null}><GrammarContrast entry={compared} locale={locale} context={context} /></Suspense>}
    {basics.length > 0 && <Band>
      <SectionHead {...foundations} />
      <div className={styles.foundations}>{basics.slice(0, SHOWN_FOUNDATIONS).map(entry =>
        <Link key={entry.key} href={{ pathname: pageHref(entry.key), query: context }}><Mixed>{inLanguage(entry.title, locale)}</Mixed></Link>)}
      </div>
    </Band>}
    <PracticeBanner title={copy.practiceTitle} {...practice} href={practiceHref(context)} />
  </LibraryPage>;
}
