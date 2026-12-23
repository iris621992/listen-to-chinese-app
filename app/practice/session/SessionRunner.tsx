"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { FEEDBACK_OPEN_EVENT } from "@/components/FeedbackButton";
import { accountHref, type AccountLocale } from "@/lib/auth/accountLocale";
import type { Exercise, Localized } from "@/lib/practice/exercises";
import { shuffled, targetHref } from "@/lib/practice/session";
import styles from "../Practice.module.css";

type Option = Exercise["answer"];
type Question = { exercise: Exercise; options: Option[] };
/** The chosen option, or null for a skipped question. */
type Reply = Option | null;

const isChinese = (option: Option) => typeof option === "string" && /\p{Script=Han}/u.test(option);

/** The sentence with its blank or marked word. Once answered, the blank shows the right word. */
function Sentence({ exercise, answered, blank }: { exercise: Exercise; answered: boolean; blank: string }) {
  if (!exercise.sentence) return null;
  const parts = exercise.sentence.split(/(___|\[[^\]]+\])/);
  return <p className={`${styles.sentence} chinese-text`} lang="zh-CN">{parts.map((part, index) => {
    if (part === "___") return answered && typeof exercise.answer === "string"
      ? <strong key={index}>{exercise.answer}</strong>
      : <span key={index} className={styles.blank} role="img" aria-label={blank} />;
    return part.startsWith("[") ? <strong key={index}>{part.slice(1, -1)}</strong> : part;
  })}</p>;
}

export default function SessionRunner({ locale, title, titleIsChinese, questions: first }: {
  locale: AccountLocale; title: string; titleIsChinese: boolean; questions: Question[];
}) {
  const vi = locale === "vi";
  const [questions, setQuestions] = useState(first);
  const [replies, setReplies] = useState<Reply[]>([]);
  const [chosen, setChosen] = useState<Option | null>(null);
  const [step, setStep] = useState(0);
  const promptRef = useRef<HTMLHeadingElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const actionsRef = useRef<HTMLDivElement>(null);
  const moved = useRef(false);

  // Keyboard and screen reader users follow along: to the explanation, then to the next question.
  useEffect(() => {
    if (!moved.current) return;
    if (chosen !== null) {
      resultRef.current?.focus({ preventScroll: true });
      // Show the next button, but never at the cost of the start of the explanation.
      actionsRef.current?.scrollIntoView({ block: "nearest", behavior: "instant" });
      resultRef.current?.scrollIntoView({ block: "nearest", behavior: "instant" });
    } else {
      promptRef.current?.focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  }, [chosen, step]);

  const localized = (value: string | Localized) => typeof value === "string" ? value : value[locale];
  const practiceHref = accountHref("/practice", locale);

  function next(reply: Reply) {
    moved.current = true;
    setReplies([...replies, reply]);
    setChosen(null);
    setStep(step + 1);
  }
  function start(chosenQuestions: Question[]) {
    moved.current = true;
    setQuestions(shuffled(chosenQuestions).map(({ exercise, options }) => ({ exercise, options: shuffled(options) })));
    setReplies([]);
    setChosen(null);
    setStep(0);
  }

  if (step >= questions.length) {
    const missed = questions.flatMap((question, index) =>
      replies[index] === question.exercise.answer ? [] : [{ question, reply: replies[index] }]);
    const right = questions.length - missed.length;
    return <>
      <h1 ref={promptRef} tabIndex={-1} className={styles.title}>{vi
        ? `Bạn đúng ${right} trên ${questions.length} câu` : `You got ${right} of ${questions.length} right`}</h1>
      <div className={styles.actions}>
        {missed.length ? <button type="button" className={styles.primary} onClick={() => start(missed.map(({ question }) => question))}>
          {vi ? `Làm lại ${missed.length} câu chưa đúng` : missed.length === 1 ? "Retry the 1 you missed" : `Retry the ${missed.length} you missed`}</button> : null}
        <Link className={missed.length ? styles.secondary : styles.primary} href={practiceHref}>{vi ? "Chọn bài khác" : "Choose another set"}</Link>
      </div>
      {missed.length ? <section className={styles.section} aria-labelledby="practice-review">
        <h2 id="practice-review" className={styles.heading}>{vi ? "Xem lại câu chưa đúng" : "Review what you missed"}</h2>
        <ul className={styles.review}>{missed.map(({ question: { exercise }, reply }) => <li key={exercise.id}>
          <p className={styles.reviewPrompt}>{exercise.prompt[locale]}</p>
          <Sentence exercise={exercise} answered blank="" />
          <p>{vi ? "Đáp án: " : "Answer: "}<strong lang={isChinese(exercise.answer) ? "zh-CN" : undefined}>{localized(exercise.answer)}</strong>
            {" · "}{reply === null ? vi ? "Bạn đã bỏ qua" : "You skipped it"
              : <>{vi ? "Bạn chọn: " : "You chose: "}<span lang={isChinese(reply) ? "zh-CN" : undefined}>{localized(reply)}</span></>}</p>
          <p className={styles.muted}>{exercise.note[locale]}</p>
          <TargetLink exercise={exercise} vi={vi} />
        </li>)}</ul>
      </section> : null}
    </>;
  }

  const { exercise, options } = questions[step];
  const answered = chosen !== null;
  const correct = chosen === exercise.answer;
  const report = () => window.dispatchEvent(new CustomEvent(FEEDBACK_OPEN_EVENT, {
    detail: `${exercise.id}: ${exercise.sentence ?? exercise.prompt[locale]}`,
  }));

  return <>
    <div className={styles.sessionHead}>
      <Link className={styles.textLink} href={practiceHref}>{vi ? "Thoát" : "Exit"}</Link>
      <p className={titleIsChinese ? "chinese-text" : undefined} lang={titleIsChinese ? "zh-CN" : undefined}>{title}</p>
      <p>{vi ? `Câu ${step + 1}/${questions.length}` : `${step + 1} of ${questions.length}`}</p>
    </div>
    <div className={styles.progress} aria-hidden="true"><span style={{ width: `${((step + (answered ? 1 : 0)) / questions.length) * 100}%` }} /></div>

    <section className={styles.card}>
      <h1 ref={promptRef} tabIndex={-1} className={styles.prompt}>{exercise.prompt[locale]}</h1>
      <Sentence exercise={exercise} answered={answered} blank={vi ? "chỗ trống" : "blank"} />
      <ul className={styles.options}>{options.map((option) => {
        const state = !answered ? undefined : option === exercise.answer ? "right" : option === chosen ? "wrong" : "other";
        return <li key={localized(option)}><button type="button" disabled={answered} data-state={state} data-chinese={isChinese(option)}
          lang={isChinese(option) ? "zh-CN" : undefined} className={isChinese(option) ? "chinese-text" : undefined}
          onClick={() => { moved.current = true; setChosen(option); }}>
          <span>{localized(option)}</span>
          {state === "right" ? <em lang={locale}>{vi ? "Đáp án đúng" : "Correct answer"}</em>
            : state === "wrong" ? <em lang={locale}>{vi ? "Bạn chọn" : "Your answer"}</em> : null}
        </button></li>;
      })}</ul>

      {answered ? <div ref={resultRef} tabIndex={-1} className={styles.result} data-correct={correct}>
        <p className={styles.verdict}>{correct ? vi ? "Đúng" : "Correct" : vi ? "Chưa đúng" : "Not quite"}</p>
        <p>{exercise.note[locale]}</p>
        {exercise.pinyin ? <p className={styles.pinyin} lang="zh-Latn">{exercise.pinyin}</p> : null}
        {exercise.meaning ? <p className={styles.muted}>{exercise.meaning[locale]}</p> : null}
        <div className={styles.links}>
          <TargetLink exercise={exercise} vi={vi} />
          <button type="button" className={styles.textLink} onClick={report}>{vi ? "Báo lỗi câu này" : "Report this question"}</button>
        </div>
      </div> : null}
    </section>

    <div ref={actionsRef} className={styles.actions} data-running="true">
      {answered
        ? <button type="button" className={styles.primary} onClick={() => next(chosen)}>{step + 1 === questions.length
          ? vi ? "Xem kết quả" : "See results" : vi ? "Câu tiếp theo" : "Next question"}</button>
        : <button type="button" className={styles.secondary} onClick={() => next(null)}>{vi ? "Bỏ qua" : "Skip"}</button>}
    </div>
  </>;
}

/** Opens in a new tab so the session is not lost. */
function TargetLink({ exercise: { target }, vi }: { exercise: Exercise; vi: boolean }) {
  return <a className={styles.textLink} href={targetHref(target, vi)} target="_blank" rel="noreferrer">
    {target.family === "vocabulary" ? vi ? "Xem từ " : "Open the word " : vi ? "Xem chữ " : "Open the character "}
    <span lang="zh-CN">{target.text}</span>
    <span className={styles.srOnly}>{vi ? " (mở thẻ mới)" : " (opens in a new tab)"}</span>
  </a>;
}
