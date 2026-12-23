"use client";

import Link from "next/link";
import { useState } from "react";
import type { AccountLocale } from "@/lib/auth/accountLocale";
import { FAMILY_COPY, SKILL_COPY } from "@/lib/practice/copy";
import type { Exercise, ExerciseSkill } from "@/lib/practice/exercises";
import {
  DEFAULT_SIZE, MAX_TARGETS, SIZES, SKILLS, exercisesFor, practisedTargets, sessionHref, type LearnerContext, type PracticeFamily,
} from "@/lib/practice/session";
import { plainText } from "@/lib/savedLibrary";
import styles from "./Practice.module.css";

const toggled = <T,>(items: readonly T[], item: T) =>
  items.includes(item) ? items.filter((other) => other !== item) : [...items, item];

/** Lets the learner combine kinds of knowledge, particular words and characters, kinds of question and a length. Nothing chosen means everything. */
export default function PracticeBuilder({ locale, context, questions }: {
  locale: AccountLocale; context: LearnerContext; questions: Pick<Exercise, "skill" | "target">[];
}) {
  const vi = locale === "vi";
  const [families, setFamilies] = useState<PracticeFamily[]>([]);
  const [skills, setSkills] = useState<ExerciseSkill[]>([]);
  const [targets, setTargets] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [size, setSize] = useState<number>(DEFAULT_SIZE);

  const matching = (choice: { families?: PracticeFamily[]; targets?: string[]; skills?: ExerciseSkill[] }) => exercisesFor(choice, questions)?.length ?? 0;
  const amount = (value: number) => vi ? `${value} câu` : value === 1 ? "1 question" : `${value} questions`;
  const total = matching({ families, targets, skills });
  const all = vi ? "Tất cả" : "All";

  function chooseFamilies(next: PracticeFamily[]) {
    setFamilies(next);
    chooseTargets(targets.filter((id) => matching({ families: next, targets: [id] })), next);
  }
  function chooseTargets(next: string[], within = families) {
    setTargets(next);
    // A kind of question that the new choice does not have cannot stay chosen.
    setSkills(skills.filter((skill) => matching({ families: within, targets: next, skills: [skill] })));
  }
  const practised = practisedTargets(questions);
  const needle = plainText(search);
  const listed = practised.filter(({ target }) => (!families.length || families.includes(target.family))
    && (target.text.includes(search.trim()) || plainText(target.pinyin).startsWith(needle)));
  const targetNames = practised.filter(({ target }) => targets.includes(target.id)).map(({ target }) => target.text);
  const familyNames = FAMILY_COPY.flatMap(({ family, title }) => family && families.includes(family) ? [title[locale]] : []);
  const skillNames = SKILLS.filter((skill) => skills.includes(skill)).map((skill) => SKILL_COPY[skill].title[locale]);

  return <section className={styles.builder} aria-label={vi ? "Chọn bài tập" : "Choose your practice"}>
    <div className={styles.choices}>
      <fieldset>
        <legend>{vi ? "Bạn muốn luyện gì?" : "What do you want to practise?"}</legend>
        <p>{vi ? "Có thể chọn nhiều loại cùng lúc." : "You can choose more than one."}</p>
        <div className={styles.families}>
          <button type="button" aria-pressed={!families.length} onClick={() => chooseFamilies([])}>
            <span className="chinese-text" lang="zh-CN" aria-hidden="true">全</span>
            <strong>{all}</strong><small>{amount(questions.length)}</small>
          </button>
          {FAMILY_COPY.map(({ family, mark, title }) => {
            const count = family ? matching({ families: [family] }) : 0;
            return <button key={mark} type="button" disabled={!count} aria-pressed={family !== null && families.includes(family)}
              onClick={() => family && chooseFamilies(toggled(families, family))}>
              <span className="chinese-text" lang="zh-CN" aria-hidden="true">{mark}</span>
              <strong>{title[locale]}</strong><small>{count ? amount(count) : vi ? "Sắp có" : "Coming soon"}</small>
            </button>;
          })}
        </div>
      </fieldset>
      <fieldset>
        <legend>{vi ? "Từ và chữ cụ thể" : "Particular words and characters"}</legend>
        <p>{vi ? `Không chọn thì luyện tất cả. Chọn được tối đa ${MAX_TARGETS}.` : `Choose none to practise them all, or up to ${MAX_TARGETS}.`}</p>
        <div className={styles.find}>
          <input type="search" value={search} onChange={(event) => setSearch(event.target.value)}
            placeholder={vi ? "Tìm bằng chữ Hán hoặc pinyin" : "Find by Chinese or pinyin"}
            aria-label={vi ? "Tìm từ hoặc chữ" : "Find a word or character"} />
          {targets.length ? <button type="button" onClick={() => chooseTargets([])}>
            {vi ? `Bỏ chọn ${targets.length} mục` : `Clear ${targets.length} chosen`}</button> : null}
        </div>
        <div className={styles.targets}>
          {(["vocabulary", "character"] as const).map((family) => {
            const items = listed.filter(({ target }) => target.family === family);
            const name = FAMILY_COPY.find((copy) => copy.family === family)!.title[locale];
            return items.length ? <div key={family} role="group" aria-label={name}>
              <h3>{name}</h3>
              <div>{items.map(({ target, count }) => <button key={target.id} type="button" aria-pressed={targets.includes(target.id)}
                disabled={targets.length >= MAX_TARGETS && !targets.includes(target.id)}
                onClick={() => chooseTargets(toggled(targets, target.id))}>
                <span className="chinese-text" lang="zh-CN">{target.text}</span>
                <span lang="zh-Latn">{target.pinyin}</span>
                <small>{amount(count)}</small>
              </button>)}</div>
            </div> : null;
          })}
          {listed.length ? null : <p>{vi ? "Chưa có bài tập cho từ hoặc chữ này." : "No questions for that word or character yet."}</p>}
        </div>
      </fieldset>
      <fieldset>
        <legend>{vi ? "Dạng bài" : "Kind of question"}</legend>
        <div className={styles.kinds}>
          <button type="button" aria-pressed={!skills.length} onClick={() => setSkills([])}>
            <strong>{all}</strong><small>{vi ? "Trộn các dạng bài" : "A mix of every kind"}</small>
          </button>
          {SKILLS.map((skill) => <button key={skill} type="button" disabled={!matching({ families, targets, skills: [skill] })}
            aria-pressed={skills.includes(skill)} onClick={() => setSkills(toggled(skills, skill))}>
            <strong>{SKILL_COPY[skill].title[locale]}</strong>
            <small className={skill === "sound" ? undefined : "chinese-text"} lang={skill === "sound" ? "zh-Latn" : "zh-CN"}>{SKILL_COPY[skill].sample}</small>
          </button>)}
        </div>
      </fieldset>
    </div>

    <div className={styles.start}><div>
      <h2>{vi ? "Bài của bạn" : "Your set"}</h2>
      <dl aria-live="polite">
        <div><dt>{vi ? "Kiến thức" : "Knowledge"}</dt><dd>{familyNames.join(", ") || all}</dd></div>
        <div><dt>{vi ? "Từ và chữ" : "Words and characters"}</dt>
          <dd lang={targetNames.length ? "zh-CN" : undefined}>{targetNames.join("、") || all}</dd></div>
        <div><dt>{vi ? "Dạng bài" : "Questions"}</dt><dd>{skillNames.join(", ") || all}</dd></div>
        <div><dt>{vi ? "Hiện có" : "Available"}</dt><dd>{amount(total)}</dd></div>
      </dl>
      <div className={styles.sizes} role="group" aria-label={vi ? "Số câu mỗi lần" : "Questions per set"}>
        {SIZES.map((value) => <button key={value} type="button" aria-pressed={size === value}
          onClick={() => setSize(value)}>{amount(value)}</button>)}
      </div>
      <Link href={sessionHref({ families, targets, skills, size }, context)}>
        {vi ? `Bắt đầu ${amount(Math.min(size, total))}` : `Start ${amount(Math.min(size, total))}`}
      </Link>
    </div></div>
  </section>;
}
