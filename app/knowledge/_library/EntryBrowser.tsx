import Link from "next/link";
import type { ReactNode } from "react";
import type { LibraryLocale } from "@/lib/knowledgeLibrary";
import { pageNumbers } from "./browse";
import { libraryCopy } from "./copy";
import type { LearnerContext } from "./context";
import FamilyTabs from "./FamilyTabs";
import { Band, LibraryPage, Notice } from "./parts";
import styles from "./Library.module.css";

const PAGE_SIZE = 40;

/** One way to browse a list: the values an entry falls under, how they are named and in which order they stand. */
export type Mode<T> = {
  by: string;
  name: string;
  values: (item: T) => readonly string[];
  label?: (value: string) => string;
  order?: (left: string, right: string) => number;
};

/** A whole family on numbered pages. The view lives in the address, so it can be shared and works without scripts. */
export default function EntryBrowser<T>({ family, locale, context, items, modes, view, gridClass, children }: {
  family: "characters" | "vocabulary";
  locale: LibraryLocale;
  context: LearnerContext;
  items: readonly T[] | null;
  modes: readonly Mode<T>[];
  view: { by?: string; value?: string; page?: string };
  gridClass: string;
  children: (item: T) => ReactNode;
}) {
  const copy = libraryCopy(locale);
  const { list } = copy[family];
  const path = `/knowledge/${family}`;
  const mode = modes.find(({ by }) => by === view.by) ?? modes[0];
  const label = mode.label ?? ((value: string) => value);
  const values = [...new Set((items ?? []).flatMap(mode.values))].sort(mode.order);
  const value = values.find(candidate => candidate === view.value);
  const found = (items ?? []).filter(item => !value || mode.values(item).includes(value));
  const pages = Math.max(1, Math.ceil(found.length / PAGE_SIZE));
  const page = Math.min(pages, Math.max(1, Math.trunc(Number(view.page)) || 1));
  const link = (query: { by: string; value?: string; page?: number }) => ({
    pathname: `${path}/all`,
    query: { ...context, by: query.by, ...(query.value ? { value: query.value } : {}), ...(query.page && query.page > 1 ? { page: query.page } : {}) },
  });

  return <LibraryPage locale={locale} tabs={<FamilyTabs locale={locale} context={context} current={family} />}>
    <Band>
      <nav className={styles.breadcrumb} aria-label={copy.breadcrumb}>
        <Link href={{ pathname: path, query: context }}>{copy.families[family].name}</Link>
        <span aria-hidden="true">/</span><span aria-current="page">{list.all}</span>
      </nav>
      <div className={styles.browserHead}>
        <h1>{list.title}</h1>
        <nav className={styles.modes} aria-label={list.modes}>
          {modes.map(({ by, name }) => <Link key={by} href={link({ by })} scroll={false}
            aria-current={by === mode.by ? "true" : undefined}>{name}</Link>)}
        </nav>
      </div>
      {!items ? <Notice>{copy.unavailable}</Notice> : !items.length ? <Notice>{copy.empty}</Notice> : <>
        <nav className={styles.values} aria-label={mode.name}>
          <Link href={link({ by: mode.by })} scroll={false} aria-current={value ? undefined : "true"}>{list.all}</Link>
          {values.map(candidate => <Link key={candidate} href={link({ by: mode.by, value: candidate })} scroll={false}
            aria-current={candidate === value ? "true" : undefined}>{label(candidate)}</Link>)}
        </nav>
        <div className={styles.found}>
          <h2>{value ? `${mode.name}: ${label(value)}` : list.all}</h2>
          <span>{list.count(found.length)}</span>
        </div>
        <div className={gridClass}>{found.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map(children)}</div>
        {pages > 1 && <nav className={styles.pages} aria-label={list.pages}>
          {pageNumbers(page, pages).map((number, index) => number === null
            ? <span key={`gap-${index}`} aria-hidden="true">…</span>
            : <Link key={number} href={link({ by: mode.by, value, page: number })}
              aria-current={number === page ? "page" : undefined}>{number}</Link>)}
        </nav>}
      </>}
    </Band>
  </LibraryPage>;
}
