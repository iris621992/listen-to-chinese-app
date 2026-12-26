import Link from "next/link";
import { libraryCopy, type FamilyKey } from "./copy";
import type { LearnerContext } from "./context";
import { openFamilies } from "./families";
import type { LibraryLocale } from "@/lib/knowledgeLibrary";
import styles from "./Library.module.css";

/** The second menu of the library: one tab for each kind of knowledge. */
export default async function FamilyTabs({ locale, context, current }: {
  locale: LibraryLocale; context: LearnerContext; current?: FamilyKey | "all";
}) {
  const copy = libraryCopy(locale);
  return <nav className={styles.tabs} aria-label={copy.tabs.label}>
    <ul>
      <li>
        <Link href={{ pathname: "/knowledge", query: context }} aria-current={current === "all" ? "page" : undefined}>
          {copy.tabs.all}
        </Link>
      </li>
      {(await openFamilies()).map(({ key, path }) => <li key={key}>
        {path
          ? <Link href={{ pathname: path, query: context }} aria-current={current === key ? "page" : undefined}>
            {copy.families[key].name}
          </Link>
          : <span>{copy.families[key].name} <small>{copy.tabs.soon}</small></span>}
      </li>)}
    </ul>
  </nav>;
}
