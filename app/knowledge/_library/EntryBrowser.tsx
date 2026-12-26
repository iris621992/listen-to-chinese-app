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
  /** The part of the family this way of browsing covers. Without it, everything. */
  includes?: (item: T) => boolean;
  /** Long names stand in one row that scrolls on a phone, each with how many entries it holds. */
  counted?: boolean;
};

/** A whole family on numbered pages. The view lives in the address, so it can be shared and works without scripts. */
export default function EntryBrowser<T>({ family, locale, context, items, modes, view, search, children }: {
  family: "characters" | "vocabulary" | "grammar";
  locale: LibraryLocale;
  context: LearnerContext;
  items: readonly T[] | null;
  modes: readonly Mode<T>[];
  view: { by?: string; value?: string; page?: string };
  search?: ReactNode;
  children: (items: readonly T[], by: string) => ReactNode;
}) {
  const copy = libraryCopy(locale);
  const { list } = copy[family];
  const path = `/knowledge/${family}`;
  const mode = modes.find(({ by }) => by === view.by) ?? modes[0];
  const label = mode.label ?? ((value: string) => value);
  const covered = (items ?? []).filter(item => !mode.includes || mode.includes(item));
  const values = [...new Set(covered.flatMap(mode.values))].sort(mode.order);
  const value = values.find(candidate => candidate === view.value);
  const found = covered.filter(item => !value || mode.values(item).includes(value));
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
      {search}
      {!items ? <Notice>{copy.unavailable}</Notice> : !items.length ? <Notice>{copy.empty}</Notice> : <>
        {values.length > 0 && <nav className={mode.counted ? `${styles.values} ${styles.valuesRow}` : styles.values} aria-label={mode.name}>
          <Link href={link({ by: mode.by })} scroll={false} aria-current={value ? undefined : "true"}>{list.all}</Link>
          {values.map(candidate => <Link key={candidate} href={link({ by: mode.by, value: candidate })} scroll={false}
            aria-current={candidate === value ? "true" : undefined}>{label(candidate)}
            {mode.counted && <small>{covered.filter(item => mode.values(item).includes(candidate)).length}</small>}</Link>)}
        </nav>}
        <div className={styles.found}>
          <h2>{value ? mode.counted ? label(value) : `${mode.name}: ${label(value)}` : mode.includes ? mode.name : list.all}</h2>
          <span>{list.count(found.length)}</span>
        </div>
        {children(found.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE), mode.by)}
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
