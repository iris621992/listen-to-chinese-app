"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { accountHref, type AccountLocale } from "@/lib/auth/accountLocale";
import { countQuestions, findTargets } from "@/lib/practice/bankBrowser";
import { FAMILY_COPY, SKILL_COPY } from "@/lib/practice/copy";
import type { ExerciseSkill } from "@/lib/practice/exercises";
import {
  DEFAULT_SIZE, MAX_TARGETS, SIZES, SKILLS, countFor, sessionHref,
  type CountedTarget, type LearnerContext, type PracticeCount, type PracticeFamily, type PracticeGroups,
} from "@/lib/practice/session";
import styles from "./Practice.module.css";

const toggled = <T,>(items: readonly T[], item: T) =>
  items.includes(item) ? items.filter((other) => other !== item) : [...items, item];
const inFamilies = (families: readonly PracticeFamily[]) => (target: CountedTarget) => !families.length || families.includes(target.family);

/**
 * Lets the learner combine kinds of knowledge, kinds of question and a length, about particular words and characters or
 * about one of their own groups. Nothing chosen means everything. The bank can be very large, so the page only ever holds
 * what is chosen and one short list of search results.
 */
export default function PracticeBuilder({ locale, context, overview, groups }: {
  locale: AccountLocale; context: LearnerContext;
  overview: { counts: PracticeCount[]; suggestions: CountedTarget[] };
  /** Null for a visitor who is not signed in. */
  groups: PracticeGroups | null;
}) {
  const vi = locale === "vi";
  const [families, setFamilies] = useState<PracticeFamily[]>([]);
  const [skills, setSkills] = useState<ExerciseSkill[]>([]);
  const [targets, setTargets] = useState<CountedTarget[]>([]);
  const [group, setGroup] = useState<string | null>(null);
  const [size, setSize] = useState<number>(DEFAULT_SIZE);
  /** Totals for the chosen words, characters or group. */
  const [counts, setCounts] = useState(overview.counts);
  const [search, setSearch] = useState("");
  const [found, setFound] = useState<{ query: string; items: CountedTarget[] | "failed" }>({ query: "", items: overview.suggestions });

  const query = search.trim();
  const everything = !query && !families.length;
  const familyKey = families.join(",");
  const searchKey = `${familyKey}|${query}`;
  useEffect(() => {
    if (everything) return;
    let current = true;
    const wait = setTimeout(() => {
      findTargets(query, familyKey ? familyKey.split(",") as PracticeFamily[] : [], locale)
        .then((items) => { if (current) setFound({ query: searchKey, items }); })
        .catch(() => { if (current) setFound({ query: searchKey, items: "failed" }); });
    }, query ? 250 : 0);
    return () => { current = false; clearTimeout(wait); };
  }, [everything, query, familyKey, searchKey, locale]);

  const targetKey = targets.map(({ id }) => id).join(",");
  const narrowed = targetKey !== "" || group !== null;
  useEffect(() => {
    if (!narrowed) return;
    let current = true;
    countQuestions(targetKey ? targetKey.split(",") : [], group, locale)
      .then((next) => {
        if (!current) return;
        setCounts(next);
        // A kind of question that the new choice does not have cannot stay chosen.
        setSkills((chosen) => chosen.filter((skill) => countFor(next, [], [skill])));
      })
      // The totals are only a guide; the set itself is drawn from the choice.
      .catch(() => undefined);
    return () => { current = false; };
  }, [narrowed, targetKey, group, locale]);

  const shownCounts = narrowed ? counts : overview.counts;
  const amount = (value: number) => vi ? `${value.toLocaleString("vi-VN")} câu` : value === 1 ? "1 question" : `${value.toLocaleString("en")} questions`;
  const total = countFor(shownCounts, families, skills);
  const all = vi ? "Tất cả" : "All";
  const familyName = (family: PracticeFamily) => FAMILY_COPY.find((copy) => copy.family === family)!.title[locale];

  function chooseFamilies(next: PracticeFamily[]) {
    setFamilies(next);
    setTargets(targets.filter(inFamilies(next)));
    setSkills(skills.filter((skill) => countFor(shownCounts, next, [skill])));
  }
  function chooseTarget(target: CountedTarget) {
    setGroup(null);
    setTargets(targets.some(({ id }) => id === target.id) ? targets.filter(({ id }) => id !== target.id) : [...targets, target]);
  }
  function chooseGroup(next: string | null) {
    setTargets([]);
    setGroup(next);
  }

  const items = everything ? overview.suggestions : found.items;
  const searching = !everything && found.query !== searchKey;
  // Results of the previous search stay until the new ones arrive, so the list does not flicker.
  const results = items === "failed" ? [] : items.filter(inFamilies(families)).filter(({ id }) => !targets.some((target) => target.id === id));
  const collection = groups?.collections.find(({ id }) => id === group);
  const groupName = group === "saved" ? vi ? "Mục đã lưu" : "Saved items"
    : group === "review" ? vi ? "Câu làm sai" : "Missed questions" : collection?.name;
  const familyNames = families.map(familyName);
  const skillNames = SKILLS.filter((skill) => skills.includes(skill)).map((skill) => SKILL_COPY[skill].title[locale]);
  const tile = (target: CountedTarget, chosen: boolean) => <button key={target.id} type="button" aria-pressed={chosen}
    disabled={!chosen && targets.length >= MAX_TARGETS} onClick={() => chooseTarget(target)}>
    <span className="chinese-text" lang="zh-CN">{target.text}</span>
    <span lang="zh-Latn">{target.pinyin}</span>
    <small>{amount(target.count)}</small>
  </button>;

  return <section className={styles.builder} aria-label={vi ? "Chọn bài tập" : "Choose your practice"}>
    <div className={styles.choices}>
      <fieldset>
        <legend>{vi ? "Bạn muốn luyện gì?" : "What do you want to practise?"}</legend>
        <p>{vi ? "Có thể chọn nhiều loại cùng lúc." : "You can choose more than one."}</p>
        <div className={styles.families}>
          <button type="button" aria-pressed={!families.length} onClick={() => chooseFamilies([])}>
            <span className="chinese-text" lang="zh-CN" aria-hidden="true">全</span>
            <strong>{all}</strong><small>{amount(countFor(overview.counts))}</small>
          </button>
          {FAMILY_COPY.map(({ family, mark, title }) => {
            const count = family ? countFor(overview.counts, [family]) : 0;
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
        {groups ? <div className={styles.groups} role="group" aria-label={vi ? "Chọn nhanh từ mục của bạn" : "Choose from your own items"}>
          <button type="button" aria-pressed={group === "saved"} disabled={!groups.saved}
            onClick={() => chooseGroup(group === "saved" ? null : "saved")}>
            {vi ? "Mục đã lưu" : "Saved items"} <small>{amount(groups.saved)}</small></button>
          <button type="button" aria-pressed={group === "review"} disabled={!groups.review}
            onClick={() => chooseGroup(group === "review" ? null : "review")}>
            {vi ? "Câu làm sai" : "Missed questions"} <small>{amount(groups.review)}</small></button>
          {groups.collections.length ? <select value={collection?.id ?? ""} data-chosen={collection !== undefined}
            aria-label={vi ? "Bộ sưu tập" : "Collection"} onChange={(event) => chooseGroup(event.target.value || null)}>
            <option value="">{vi ? "Bộ sưu tập" : "Collection"}</option>
            {groups.collections.map(({ id, name, count }) => <option key={id} value={id} disabled={!count}>{`${name} (${amount(count)})`}</option>)}
          </select> : null}
        </div> : <p className={styles.groupsHint}><Link href={accountHref("/login", locale)}>{vi ? "Đăng nhập" : "Sign in"}</Link>
          {vi ? " để luyện từ mục đã lưu, bộ sưu tập và những câu làm sai." : " to practise from your saved items, collections and missed questions."}</p>}
        <div className={styles.find}>
          <input type="search" value={search} maxLength={40} onChange={(event) => setSearch(event.target.value)}
            placeholder={vi ? "Tìm bằng chữ Hán hoặc pinyin" : "Find by Chinese or pinyin"}
            aria-label={vi ? "Tìm từ hoặc chữ" : "Find a word or character"} />
          {targets.length ? <button type="button" onClick={() => setTargets([])}>
            {vi ? `Bỏ chọn ${targets.length} mục` : `Clear ${targets.length} chosen`}</button> : null}
        </div>
        <div className={styles.targets} aria-busy={searching}>
          {targets.length ? <div role="group" aria-label={vi ? "Đã chọn" : "Chosen"}>
            <h3>{vi ? "Đã chọn" : "Chosen"}</h3>
            <div>{targets.map((target) => tile(target, true))}</div>
          </div> : null}
          {(["vocabulary", "character"] as const).map((family) => {
            const members = results.filter((target) => target.family === family);
            return members.length ? <div key={family} role="group" aria-label={familyName(family)}>
              <h3>{familyName(family)}</h3>
              <div>{members.map((target) => tile(target, false))}</div>
            </div> : null;
          })}
          <p role="status">{searching ? null
            : items === "failed" ? vi ? "Chưa tìm được. Vui lòng thử lại." : "The search did not work. Please try again."
            : query && !items.length ? vi ? "Chưa có bài tập cho từ hoặc chữ này." : "No questions for that word or character yet."
            : null}</p>
        </div>
      </fieldset>
      <fieldset>
        <legend>{vi ? "Dạng bài" : "Kind of question"}</legend>
        <div className={styles.kinds}>
          <button type="button" aria-pressed={!skills.length} onClick={() => setSkills([])}>
            <strong>{all}</strong><small>{vi ? "Trộn các dạng bài" : "A mix of every kind"}</small>
          </button>
          {SKILLS.map((skill) => <button key={skill} type="button" disabled={!countFor(shownCounts, families, [skill])}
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
          <dd lang={targets.length ? "zh-CN" : undefined}>{targets.map(({ text }) => text).join("、") || groupName || all}</dd></div>
        <div><dt>{vi ? "Dạng bài" : "Questions"}</dt><dd>{skillNames.join(", ") || all}</dd></div>
        <div><dt>{vi ? "Hiện có" : "Available"}</dt><dd>{amount(total)}</dd></div>
      </dl>
      <div className={styles.sizes} role="group" aria-label={vi ? "Số câu mỗi lần" : "Questions per set"}>
        {SIZES.map((value) => <button key={value} type="button" aria-pressed={size === value}
          onClick={() => setSize(value)}>{amount(value)}</button>)}
      </div>
      {total ? <Link prefetch={false} href={sessionHref({ families, targets: targets.map(({ id }) => id), group, skills, size }, context)}>
        {vi ? `Bắt đầu ${amount(Math.min(size, total))}` : `Start ${amount(Math.min(size, total))}`}
      </Link> : <p>{vi ? "Chưa có câu nào hợp với lựa chọn này." : "No questions match this choice yet."}</p>}
    </div></div>
  </section>;
}
