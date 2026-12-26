import Link from "next/link";
import type { LibraryLocale } from "@/lib/knowledgeLibrary";
import { practiceHref } from "@/lib/practice/session";
import { libraryCopy } from "./copy";
import type { LearnerContext } from "./context";
import { openFamilies } from "./families";
import FamilyTabs from "./FamilyTabs";
import { Band, Hero, LibraryPage, LibrarySearch, PracticeBanner, SectionHead } from "./parts";
import styles from "./Library.module.css";

/** The front page of the library, shown at /knowledge until something is searched. */
export default async function KnowledgeLanding({ locale, context }: { locale: LibraryLocale; context: LearnerContext }) {
  const copy = libraryCopy(locale);
  const { hero, panel, families, practice } = copy.landing;
  return <LibraryPage locale={locale} tabs={<FamilyTabs locale={locale} context={context} current="all" />}>
    <Hero head={hero} title={panel.title} body={panel.body}>
      <LibrarySearch context={context} placeholder={panel.placeholder} submit={copy.search} suggestions={panel.suggestions} />
    </Hero>
    <Band tone="warm">
      <SectionHead {...families} />
      <div className={styles.families}>
        {(await openFamilies()).map(({ key, glyph, chinese, path }) => {
          const { name, body, cta } = copy.families[key];
          const content = <>
            <span className={styles.familyGlyph} lang="zh" aria-hidden="true">{glyph}</span>
            <h3>{name} · <span lang="zh">{chinese}</span></h3>
            <p>{body}</p>
          </>;
          return path
            ? <Link key={key} href={{ pathname: path, query: context }} className={styles.family}>{content}<b>{cta} →</b></Link>
            : <div key={key} className={styles.familySoon}>{content}<em>{copy.tabs.soon}</em></div>;
        })}
      </div>
    </Band>
    <PracticeBanner title={copy.practiceTitle} {...practice} href={practiceHref(context)} />
  </LibraryPage>;
}
