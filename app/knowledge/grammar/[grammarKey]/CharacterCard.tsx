"use client";

import Link from "next/link";
import { useState } from "react";
import CharacterWritingPreview from "@/app/knowledge/vocabulary/[publicId]/CharacterWritingPreview";
import type { LibraryCharacter, LibraryLocale } from "@/lib/knowledgeLibrary";
import { lessonPath } from "@/lib/lessonAddress";
import { buildCharacterWritingAsset } from "@/lib/vocabularyCharacterDelivery";
import { lessonCopy } from "./lessonCopy";
import styles from "./GrammarLesson.module.css";

/** How each character is written, with what its own published entry says about it. */
export default function CharacterCard({ glyphs, characters, locale, query }: {
  glyphs: readonly string[]; characters: readonly LibraryCharacter[]; locale: LibraryLocale; query: Record<string, string>;
}) {
  const copy = lessonCopy(locale);
  const [glyph, setGlyph] = useState(glyphs[0]);
  const entry = characters.find(character => character.glyph === glyph);
  const facts = entry ? [
    ["Pinyin", entry.pinyin.join(", ")],
    [copy.hanViet, locale === "vi" ? entry.hanViet.join(", ") : ""],
    [copy.strokes, entry.strokes ?? ""],
  ].filter(([, value]) => value) : [];
  return <section className={styles.side}>
    <h2>{copy.characters}</h2>
    <p>{copy.charactersBody}</p>
    {glyphs.length > 1 && <div className={styles.glyphs}>
      {glyphs.map(item => <button key={item} type="button" lang="zh" aria-pressed={item === glyph} onClick={() => setGlyph(item)}>{item}</button>)}
    </div>}
    <CharacterWritingPreview key={glyph} glyph={glyph} writing={buildCharacterWritingAsset(glyph)}
      labels={{ replay: copy.replay, unavailable: copy.noWriting }} />
    {facts.length > 0 && <dl>{facts.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>}
    {entry && <Link href={{ pathname: lessonPath("characters", entry.glyph), query }} prefetch={false}>{copy.openCharacter(glyph)} →</Link>}
    <small>{copy.source}: Hanzi Writer Data · Arphic Public License</small>
  </section>;
}
