import Link from "next/link";
import { notFound } from "next/navigation";
import { GRAMMAR_GROUPS } from "@/lib/grammarPage";
import { inLanguage } from "@/lib/grammarText";
import type { LibraryLocale } from "@/lib/knowledgeLibrary";
import { listGrammar, type GrammarEntry } from "@/lib/publishedGrammar";
import { readLibraryContext, type LearnerContext, type LibrarySearchParams } from "../../_library/context";
import { libraryCopy } from "../../_library/copy";
import EntryBrowser, { type Mode } from "../../_library/EntryBrowser";
import { LibrarySearch } from "../../_library/parts";
import styles from "../../_library/Library.module.css";
import { Formula, Mixed } from "../ChineseText";
import { listMetadata } from "@/lib/listMetadata";

export const dynamic = "force-dynamic";

// Learners meet a pattern through its small words, so only those are offered, the most common ones first.
const CHARACTERS = [..."把被让比是有在从给跟对了着过的得地就才都也还再又不没来去上下起出一越连为因如虽只"];
const groupOrder = (key: string) => GRAMMAR_GROUPS.findIndex(group => group.key === key);

function Rows({ entries, locale, context }: {
  entries: readonly GrammarEntry[]; locale: LibraryLocale; context: LearnerContext;
}) {
  return <div className={styles.rows}>
    {entries.map(entry => {
      const title = inLanguage(entry.title, locale);
      const { text, translation } = entry.sentence;
      return <Link key={entry.key} href={{ pathname: `/knowledge/grammar/${entry.key}`, query: context }} className={styles.row}>
        <span className={styles.rowForm}>{entry.foundation ? <Mixed>{title}</Mixed> : <Formula>{entry.formula}</Formula>}</span>
        <span className={styles.rowText}>
          <strong><Mixed>{entry.foundation ? inLanguage(entry.use, locale) : title}</Mixed></strong>
          {text && <span><span lang="zh">{text}</span> {inLanguage(translation, locale)}</span>}
        </span>
        <span className={styles.rowGo} aria-hidden="true">→</span>
      </Link>;
    })}
  </div>;
}

/** Neighbours that share a topic stand under its name. */
function Topics({ entries, locale, context }: {
  entries: readonly GrammarEntry[]; locale: LibraryLocale; context: LearnerContext;
}) {
  const topics = new Map<string, GrammarEntry[]>();
  for (const entry of entries) {
    const key = `${entry.group}/${entry.topic.vi}`;
    topics.set(key, [...topics.get(key) ?? [], entry]);
  }
  return [...topics].map(([key, members]) => <section key={key} className={styles.topic}>
    <h3><Mixed>{inLanguage(members[0].topic, locale)}</Mixed></h3>
    <Rows entries={members} locale={locale} context={context} />
  </section>);
}

export const generateMetadata = listMetadata("allGrammar");

export default async function AllGrammarPage({ searchParams }: { searchParams: LibrarySearchParams }) {
  const { locale, context, one } = await readLibraryContext(searchParams);
  const pages = await listGrammar();
  if (pages?.length === 0) notFound();
  const { search, grammar: copy } = libraryCopy(locale);
  const structure = (entry: GrammarEntry) => !entry.foundation;
  const modes: Mode<GrammarEntry>[] = [
    {
      by: "group", name: copy.modes.group, includes: structure, counted: true,
      values: entry => [entry.group],
      label: key => GRAMMAR_GROUPS[groupOrder(key)]?.[locale] ?? key,
      order: (left, right) => groupOrder(left) - groupOrder(right),
    },
    {
      by: "character", name: copy.modes.character, includes: structure,
      values: entry => CHARACTERS.filter(character => entry.formula.includes(character)),
      order: (left, right) => CHARACTERS.indexOf(left) - CHARACTERS.indexOf(right),
    },
    { by: "foundation", name: copy.modes.foundation, includes: entry => entry.foundation, values: () => [] },
  ];
  const offered = modes.filter(mode => !pages || pages.some(entry => mode.includes?.(entry)));
  return <EntryBrowser family="grammar" locale={locale} context={context} items={pages} modes={offered}
    view={{ by: one("by"), value: one("value"), page: one("page") }}
    search={<div className={styles.listSearch}>
      <LibrarySearch context={context} family="grammar" placeholder={copy.panel.placeholder} submit={search} suggestions={[]} />
    </div>}>
    {(shown, by) => <>
      {by !== "foundation" && <p className={styles.legend}>
        {copy.legend.map(([letter, name], index) => <span key={letter}>{index > 0 && ", "}<b>{letter}</b> {name}</span>)}.</p>}
      {by === "character" ? <Rows entries={shown} locale={locale} context={context} />
        : <Topics entries={shown} locale={locale} context={context} />}
    </>}
  </EntryBrowser>;
}
