import { CharacterMarkdown, CharacterMarkdownInline } from "./CharacterLearnerReview";
import { toneName } from "./CharacterOverviewTable";
import type { OverviewLocale } from "./characterOverview";
import type { ReadingComparison, ReadingGroup } from "./readingGroups";
import styles from "./CharacterReadings.module.css";

const copy = {
  vi: { hanViet: "Hán Việt", tip: "Mẹo chọn âm", question: (word: string) => `Cùng viết là ${word}, đọc thế nào?` },
  zh: { hanViet: "汉越音", tip: "怎样选读音", question: (word: string) => `同样写作“${word}”，怎么读？` },
  en: { hanViet: "Sino-Vietnamese", tip: "Choosing the reading", question: (word: string) => `Both are written ${word}. How is it read?` },
};

/** The readings keep the same colour everywhere on the page; the pinyin is always written out too. */
export function ReadingLabel({ index, pinyin }: { index: number; pinyin: string }) {
  return <span className={styles.label} data-reading={index % 4} lang="zh-Latn">{pinyin}</span>;
}

export function ReadingCards({ groups, notes, words, locale, labels }: {
  groups: readonly ReadingGroup[]; notes: readonly string[][]; words: readonly string[][];
  locale: OverviewLocale; labels: OverviewLocale;
}) {
  return <div className={styles.cards}>{groups.map((group, index) => <div key={group.key} className={styles.card} data-reading={index % 4}>
    <p className={styles.heading}><strong lang="zh-Latn">{group.pinyin}</strong>
      <span lang={labels}>{[toneName(group.pinyin, labels),
        locale === "vi" && group.hanViet.length ? `${copy[labels].hanViet}: ${group.hanViet.join(", ")}` : ""].filter(Boolean).join(" · ")}</span></p>
    {notes[index].map((note, line) => <CharacterMarkdown key={line} markdown={note} />)}
    {words[index].length > 0 && <p className={styles.words} lang="zh">{words[index].join(" · ")}</p>}
  </div>)}</div>;
}

function Example({ sentence, word }: { sentence: string; word: string }) {
  const at = sentence.indexOf(word);
  return <span className={styles.example} lang="zh">{at < 0 ? sentence
    : <>{sentence.slice(0, at)}<b>{word}</b>{sentence.slice(at + word.length)}</>}</span>;
}

export function ReadingComparisonBlock({ comparison, labels }: { comparison: ReadingComparison; labels: OverviewLocale }) {
  const ui = copy[labels];
  return <>
    {comparison.tip && <aside className={styles.tip}><b lang={labels}>{ui.tip}</b>
      <p><CharacterMarkdownInline text={comparison.tip} /></p></aside>}
    {comparison.pairs.map(pair => <div key={pair.word} className={styles.pair}>
      <h4 lang={labels}>{ui.question(pair.word)}</h4>
      <ul>{pair.lines.map(line => <li key={line.pinyin} data-reading={line.group % 4}>
        {line.example && <Example sentence={line.example} word={pair.word} />}
        <span><strong lang="zh-Latn">{line.pinyin}</strong> — <CharacterMarkdownInline text={line.meaning} /></span>
      </li>)}</ul>
    </div>)}
  </>;
}
