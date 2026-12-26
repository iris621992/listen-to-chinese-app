"use client";

import { useState } from "react";
import type { GrammarPattern } from "@/lib/grammarPage";
import type { LibraryLocale } from "@/lib/knowledgeLibrary";
import { inLanguage } from "@/lib/grammarText";
import { Example, Formula, Mixed, wordsIn } from "../ChineseText";
import { lessonCopy } from "./lessonCopy";
import styles from "./GrammarLesson.module.css";

/** The patterns, the common ones first and the others behind a second button. */
export default function PatternList({ title, patterns, words, locale }: {
  title: string; patterns: readonly GrammarPattern[]; words: readonly string[]; locale: LibraryLocale;
}) {
  const copy = lessonCopy(locale);
  const ordered = [...patterns.filter(pattern => pattern.common), ...patterns.filter(pattern => !pattern.common)];
  const split = ordered[0].common && !ordered[ordered.length - 1].common;
  const [common, setCommon] = useState(true);
  return <>
    <div className={styles.titleRow}>
      <h2>{title}</h2>
      {split && <div className={styles.choice}>
        <button type="button" aria-pressed={common} onClick={() => setCommon(true)}>{copy.common}</button>
        <button type="button" aria-pressed={!common} onClick={() => setCommon(false)}>{copy.lessCommon}</button>
      </div>}
    </div>
    {ordered.map((pattern, index) => (!split || pattern.common === common) && <section key={index} className={styles.pattern}>
      <h3><span>{index + 1}. <Mixed>{inLanguage(pattern.name, locale)}</Mixed></span>
        <span><Formula>{inLanguage(pattern.formula, locale)}</Formula></span></h3>
      {pattern.note.vi && <p><Mixed>{inLanguage(pattern.note, locale)}</Mixed></p>}
      <ul>{pattern.examples.map(({ text, pinyin, translation }, place) => <li key={place}>
        <b lang="zh"><Example text={text} words={[...words, ...wordsIn(pattern.formula.vi)]} /></b>
        <span><em>{pinyin}</em>{inLanguage(translation, locale)}</span>
      </li>)}</ul>
    </section>)}
  </>;
}
