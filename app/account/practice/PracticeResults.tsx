"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import type { AccountLocale } from "@/lib/auth/accountLocale";
import { PAGE_SIZE } from "@/lib/pages";
import type { PracticeHistory } from "@/lib/practice/bank";
import { targetHref } from "@/lib/practice/session";
import Pager from "../Pager";
import styles from "../Account.module.css";

const onPage = <T,>(items: T[], page: number) => items.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

export default function PracticeResults({ locale, history }: { locale: AccountLocale; history: PracticeHistory }) {
  const vi = locale === "vi";
  const { answered, correct, sets, review } = history;
  const [view, setView] = useState<"review" | "sets">(review.length ? "review" : "sets");
  const [page, setPage] = useState(1);
  const top = useRef<HTMLDivElement>(null);
  const show = (next: typeof view) => { setView(next); setPage(1); };
  const day = (value: string) => new Date(value).toLocaleString(vi ? "vi-VN" : "en",
    { timeZone: "Asia/Ho_Chi_Minh", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });

  return <>
    <dl className={styles.figures}>
      <div><dt>{vi ? "Câu đã trả lời" : "Questions answered"}</dt><dd>{answered.toLocaleString(vi ? "vi-VN" : "en")}</dd></div>
      <div><dt>{vi ? "Trả lời đúng" : "Answered correctly"}</dt><dd>{answered ? Math.round(correct / answered * 100) : 0}%</dd></div>
      <div><dt>{vi ? "Câu cần luyện lại" : "Questions to review"}</dt><dd>{review.length}</dd></div>
    </dl>
    <div className={styles.row} role="group" aria-label={vi ? "Nội dung hiển thị" : "What to show"}>
      <button type="button" className={styles.chip} aria-pressed={view === "review"} onClick={() => show("review")}>
        {vi ? "Câu cần luyện lại" : "To review"}</button>
      <button type="button" className={styles.chip} aria-pressed={view === "sets"} onClick={() => show("sets")}>
        {vi ? "Các bài đã làm" : "Sets you did"}</button>
    </div>
    <div ref={top} className={styles.listTop} />
    {view === "review" ? review.length ? <>
      <ul className={styles.list}>{onPage(review, page).map((question) => <li key={question.id} className={`${styles.item} ${styles.report}`}>
        <p className={styles.muted}>{question.prompt[locale]}</p>
        {question.source ? <p className={styles.practiceSentence}>{question.source[locale]}</p> : null}
        {question.sentence ? <p lang="zh-CN" className={styles.practiceSentence}>{question.sentence.split(/(___|\[[^\]]+\])/).map((part, index) =>
          part === "___" ? <strong key={index}>{typeof question.answer === "string" ? question.answer : ""}</strong>
            : part.startsWith("[") ? <strong key={index}>{part.slice(1, -1)}</strong> : part)}</p> : null}
        <p style={{ margin: 0 }}>{vi ? "Đáp án: " : "Answer: "}<strong>{typeof question.answer === "string" ? question.answer : question.answer[locale]}</strong></p>
        <p style={{ margin: 0 }}>{question.note[locale]}</p>
        <div className={styles.itemActions} style={{ alignItems: "center" }}>
          <span className={styles.muted}>{vi ? `Sai ${question.wrong_count} lần` : question.wrong_count === 1 ? "Missed once" : `Missed ${question.wrong_count} times`}</span>
          <Link className={styles.textButton} href={targetHref(question.target, vi ? { uiLang: "vi" } : {})}>
            {question.target.family === "vocabulary" ? vi ? "Xem từ" : "Open the word" : vi ? "Xem chữ" : "Open the character"}
            &nbsp;<span lang="zh-CN">{question.target.text}</span></Link>
        </div>
      </li>)}</ul>
      <Pager locale={locale} total={review.length} page={page} onPage={setPage} top={top} />
    </> : <p className={styles.muted}>{vi
      ? "Không còn câu nào cần luyện lại. Câu làm sai sẽ hiện ở đây cho đến khi bạn trả lời đúng."
      : "Nothing to review. A missed question stays here until you answer it correctly."}</p>
      : <>
        <ul className={styles.list}>{onPage(sets, page).map((set) => <li key={set.id} className={`${styles.item} ${styles.practiceSet}`}>
          <strong>{set.correct}/{set.total}</strong>
          <span lang="zh-CN" className={styles.han}>{set.subjects.join("、")}</span>
          <span className={styles.muted}>{day(set.started_at)}
            {set.answered < set.total ? vi ? `, đã làm ${set.answered} câu` : `, ${set.answered} answered` : ""}</span>
        </li>)}</ul>
        <Pager locale={locale} total={sets.length} page={page} onPage={setPage} top={top} />
      </>}
  </>;
}
