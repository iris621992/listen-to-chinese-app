import Link from "next/link";
import type { ReactNode } from "react";
import type { GrammarPage, Localized } from "@/lib/grammarPage";
import { inLanguage } from "@/lib/grammarText";
import type { LibraryCharacter, LibraryLocale } from "@/lib/knowledgeLibrary";
import { Formula, Mixed, wordsIn } from "../ChineseText";
import CharacterCard from "./CharacterCard";
import { lessonCopy } from "./lessonCopy";
import PatternList from "./PatternList";
import SectionNav from "./SectionNav";
import styles from "./GrammarLesson.module.css";

export type RelatedGrammar = { key?: string; formula: string; title: Localized };

const NUMERALS = ["I", "II", "III", "IV"];
/** More parts than this no longer fit beside each other on a phone. */
const SHORT_FORMULA = 3;

/** One Grammar page. The published page and the Admin preview both show it. */
export default function GrammarLesson({ page, related, characters, locale, query }: {
  page: GrammarPage; related: readonly RelatedGrammar[]; characters: readonly LibraryCharacter[];
  locale: LibraryLocale; query: Record<string, string>;
}) {
  const copy = lessonCopy(locale);
  const say = (value: Localized) => inLanguage(value, locale);
  const { comparison, sentence, tiles } = page;
  const foundation = page.kind === "foundation";
  const title = say(page.title);
  const name = page.glyph || foundation ? copy.named(title) : page.formula;
  const words = page.glyph ? [page.glyph] : wordsIn(page.formula);
  const glyphs = [...new Set(page.characters.match(/\p{Script=Han}/gu) ?? [])];
  const patternsTitle = foundation ? copy.cases : copy.patterns;

  const sections: { id: string; name: string; title: string | null; content: ReactNode }[] = [{
    id: "overview", name: copy.overview, title: copy.overviewOf(name),
    content: <>
      {page.meaning.vi && <><h3>{copy.meaning}</h3><p><Mixed>{say(page.meaning)}</Mixed></p></>}
      {(tiles.length > 0 || sentence.text) && <>
        {!foundation && <h3>{copy.parts}</h3>}
        <div className={styles.formula}>
          {tiles.length > 0 && <div className={styles.tiles} data-long={tiles.some(tile => tile.text.length > SHORT_FORMULA) || undefined}>
            {tiles.map((tile, index) => <div key={index} className={styles.tile} data-tone={tile.tone || undefined}>
              <div><b lang="zh">{tile.text}</b><small>{tile.pinyin}</small></div>
              <strong><Mixed>{say(tile.role)}</Mixed></strong>
              <small><Mixed>{say(tile.note)}</Mixed></small>
            </div>)}
          </div>}
          {sentence.text && <p><span lang="zh">{sentence.text}</span> <em>{sentence.pinyin}</em> {say(sentence.translation)}</p>}
        </div>
      </>}
      {page.choices.length > 0 && <>
        <h3>{copy.choices}</h3>
        <div className={styles.choices}>{page.choices.map((choice, index) => <div key={index}>
          <strong><Mixed>{say(choice.title)}</Mixed></strong>
          <p><Mixed>{say(choice.when)}</Mixed></p>
          <p lang="zh">{choice.example}</p>
        </div>)}</div>
      </>}
      {page.tip.vi && <div className={styles.tip}><b>{copy.tip}</b><p><Mixed>{say(page.tip)}</Mixed></p></div>}
    </>,
  }];
  if (page.patterns.length) sections.push({
    id: "patterns", name: patternsTitle, title: null,
    content: <PatternList title={`${NUMERALS[sections.length]}. ${patternsTitle}`} patterns={page.patterns} words={words} locale={locale} />,
  });
  if (page.mistakes.length || page.mistake_note.vi) sections.push({
    id: "mistakes", name: copy.mistakes, title: copy.mistakes,
    content: <>
      {page.mistakes.length > 0 && <table className={styles.mistakes}>
        <thead><tr><th scope="col">{copy.rule}</th><th scope="col">{copy.wrong}</th><th scope="col">{copy.right}</th></tr></thead>
        <tbody>{page.mistakes.map((mistake, index) => <tr key={index}>
          <td><Mixed>{say(mistake.rule)}</Mixed></td>
          <td lang="zh"><s>{mistake.wrong}</s></td>
          <td lang="zh"><b>{mistake.right}</b></td>
        </tr>)}</tbody>
      </table>}
      {page.mistake_note.vi && <p><Mixed>{say(page.mistake_note)}</Mixed></p>}
    </>,
  });
  if (comparison.shown && comparison.rows.length) sections.push({
    id: "comparison", name: copy.comparison(comparison.right), title: copy.comparison(comparison.right),
    content: <>
      {comparison.intro.vi && <p><Mixed>{say(comparison.intro)}</Mixed></p>}
      <table className={styles.comparison}>
        <thead><tr><th scope="col">{copy.difference}</th><th scope="col" lang="zh">{comparison.left}</th><th scope="col" lang="zh">{comparison.right}</th></tr></thead>
        <tbody>{comparison.rows.map((row, index) => <tr key={index}>
          <th scope="row"><Mixed>{say(row.aspect)}</Mixed></th>
          <td><Mixed>{say(row.left)}</Mixed></td><td><Mixed>{say(row.right)}</Mixed></td>
        </tr>)}</tbody>
      </table>
    </>,
  });

  return <main className={styles.page} lang={locale}>
    <nav className={styles.breadcrumb} aria-label={copy.breadcrumb}>
      <Link href={{ pathname: "/knowledge", query }}>{copy.knowledge}</Link><span aria-hidden="true">/</span>
      <Link href={{ pathname: "/knowledge/grammar", query }}>{copy.family}</Link><span aria-hidden="true">/</span>
      <strong aria-current="page"><Mixed>{page.glyph || foundation ? title : page.formula}</Mixed></strong>
    </nav>
    <div className={styles.workspace}>
      <article>
        <header className={`${styles.card} ${styles.header}`}>
          <p className={styles.eyebrow}>{copy.eyebrow}</p>
          <div className={styles.identity}>
            {page.glyph && <span className={styles.glyph} lang="zh" aria-hidden="true">{page.glyph}</span>}
            <div>
              {page.glyph || foundation ? <h1><Mixed>{title}</Mixed></h1> : <h1 className={styles.large}><Formula>{page.formula}</Formula></h1>}
              {page.pinyin && <p className={styles.pinyin}>{page.pinyin}</p>}
              {!page.glyph && !foundation && <p><b><Mixed>{title}</Mixed></b></p>}
              {page.use.vi && page.use.vi !== page.title.vi && <p><Mixed>{say(page.use)}</Mixed></p>}
            </div>
          </div>
        </header>
        {sections.length > 1 && <SectionNav label={copy.sections}
          sections={sections.map((section, index) => ({ id: section.id, name: `${NUMERALS[index]}. ${section.name}` }))} />}
        {sections.map((section, index) => <section key={section.id} id={section.id} className={`${styles.card} ${styles.section}`}>
          {section.title && <h2>{NUMERALS[index]}. <Mixed>{section.title}</Mixed></h2>}
          {section.content}
        </section>)}
      </article>
      <aside className={styles.rail}>
        {glyphs.length > 0 && <CharacterCard glyphs={glyphs} characters={characters} locale={locale} query={query} />}
        {related.length > 0 && <section className={styles.side}>
          <h2>{copy.related}</h2>
          <ul>{related.map((item, index) => {
            const text = <><b><Formula>{item.formula}</Formula></b><span><Mixed>{say(item.title)}</Mixed></span></>;
            return <li key={index}>{item.key
              ? <Link href={{ pathname: `/knowledge/grammar/${item.key}`, query }}>{text}</Link> : text}</li>;
          })}</ul>
        </section>}
      </aside>
    </div>
  </main>;
}
