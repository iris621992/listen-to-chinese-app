import Link from "next/link";
import type { ReactNode } from "react";
import type { Contrast, ContrastSide, LibraryLocale } from "@/lib/knowledgeLibrary";
import type { LearnerContext } from "./context";
import styles from "./Library.module.css";

type Head = { eyebrow: string; title: string; body: string };

export function LibraryPage({ locale, tabs, children }: { locale: LibraryLocale; tabs: ReactNode; children: ReactNode }) {
  return <main className={styles.page} lang={locale} dir="ltr">{tabs}{children}</main>;
}

export function Band({ tone, children }: { tone?: "warm" | "wash"; children: ReactNode }) {
  return <section className={tone ? styles[tone] : undefined}><div className={styles.shell}>{children}</div></section>;
}

export function Hero({ head, title, body, children }: { head: Head; title: string; body: string; children: ReactNode }) {
  return <section className={styles.hero}>
    <div className={styles.shell}>
      <div>
        <p className={styles.eyebrow}>{head.eyebrow}</p>
        <h1>{head.title}</h1>
        <p className={styles.lead}>{head.body}</p>
      </div>
      <div className={styles.panel}>
        <h2>{title}</h2>
        <p>{body}</p>
        {children}
      </div>
    </div>
  </section>;
}

export function SectionHead({ eyebrow, title, body }: Head) {
  return <div className={styles.head}>
    <div><p className={styles.eyebrow}>{eyebrow}</p><h2>{title}</h2></div>
    <p>{body}</p>
  </div>;
}

/** Searches the library. Results open on the Knowledge search page, limited to one family when it is given. */
export function LibrarySearch({ context, family, placeholder, submit, suggestions }: {
  context: LearnerContext; family?: "vocabulary" | "characters" | "grammar";
  placeholder: string; submit: string; suggestions: readonly string[];
}) {
  const scope = family ? { ...context, family } : context;
  return <>
    <form action="/knowledge" method="get" role="search" className={styles.search}>
      {Object.entries(scope).map(([name, value]) => <input key={name} type="hidden" name={name} value={value} />)}
      <svg aria-hidden="true" viewBox="0 0 20 20"><circle cx="8.7" cy="8.7" r="5.4" /><path d="m13 13 4 4" /></svg>
      <input type="search" name="q" maxLength={80} autoComplete="off" enterKeyHint="search"
        placeholder={placeholder} aria-label={placeholder} />
      <button type="submit">{submit}</button>
    </form>
    <div className={styles.suggestions}>
      {suggestions.map(q => <Link key={q} href={{ pathname: "/knowledge", query: { ...scope, q } }}>{q}</Link>)}
    </div>
  </>;
}

export function Shortcuts({ path, context, items }: {
  path: string; context: LearnerContext; items: readonly { by: string; title: string; body: string }[];
}) {
  return <div className={styles.shortcuts}>
    {items.map(({ by, title, body }) => <Link key={by} href={{ pathname: path, query: { ...context, by } }}>
      <strong>{title}</strong><span>{body}</span>
    </Link>)}
  </div>;
}

export type Entry = { id: string; href: string; form: string; reading: string; extra?: string; meaning: string; glyphClass?: string };

/** A few entries to start from, the first one large. Lessons are not loaded ahead: see lib/sharedPages.ts. */
export function EntryCards({ entries, context, first, read, glyphClass }: {
  entries: readonly Entry[]; context: LearnerContext; first: string; read: (form: string) => string; glyphClass: string;
}) {
  return <div className={styles.entries}>
    {entries.map((entry, index) => {
      const lead = index === 0;
      const form = entry.glyphClass ?? glyphClass;
      return <Link key={entry.id} href={{ pathname: entry.href, query: context }} prefetch={false} className={lead ? styles.leadEntry : styles.entry}>
        {lead && <span aria-hidden="true" lang="zh" className={`${styles.shade} ${form}`}>{entry.form}</span>}
        {lead && <span className={styles.leadLabel}>{first}</span>}
        <span lang="zh" className={`${styles.form} ${form}`}>{entry.form}</span>
        <strong className={styles.reading}>{entry.reading}</strong>
        {entry.extra && <strong className={styles.extra}>{entry.extra}</strong>}
        <span className={styles.meaning}>{entry.meaning}</span>
        {lead && <span className={styles.leadAction}>{read(entry.form)} →</span>}
      </Link>;
    })}
  </div>;
}

function Side({ side }: { side: ContrastSide }) {
  return <div>
    <p className={styles.sideHead}><strong lang="zh">{side.form}</strong>{side.reading && <span>{side.reading}</span>}</p>
    <p>{side.note}</p>
    <p className={styles.sideExample}><span lang="zh">{side.example}</span>{side.exampleMeaning && <small>{side.exampleMeaning}</small>}</p>
  </div>;
}

export function ContrastPair({ contrast, question, source }: {
  contrast: Contrast; question?: string; source: { label: string; href: { pathname: string; query: LearnerContext } };
}) {
  return <div className={styles.contrast}>
    {question && <h3>{question}</h3>}
    <div className={styles.pair}><Side side={contrast.sides[0]} /><Side side={contrast.sides[1]} /></div>
    <Link href={source.href} prefetch={false} className={styles.textLink}>{source.label} →</Link>
  </div>;
}

export function PracticeBanner({ title, body, cta, href }: { title: string; body: string; cta: string; href: string }) {
  return <Band><div className={styles.practice}>
    <div><h2>{title}</h2><p>{body}</p></div>
    <Link href={href}>{cta}</Link>
  </div></Band>;
}

export function Notice({ children }: { children: ReactNode }) {
  return <p className={styles.notice}>{children}</p>;
}
