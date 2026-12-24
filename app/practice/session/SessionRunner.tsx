"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { FEEDBACK_OPEN_EVENT } from "@/components/FeedbackButton";
import { accountHref, type AccountLocale } from "@/lib/auth/accountLocale";
import { recordAnswer } from "@/lib/practice/bankBrowser";
import type { Exercise, Localized } from "@/lib/practice/exercises";
import { practiceHref, shuffled, targetHref, type LearnerContext } from "@/lib/practice/session";
import styles from "../Practice.module.css";

type Option = Exercise["answer"];
type Question = { exercise: Exercise; options: Option[] };
/** The chosen option, or null for a skipped question. */
type Reply = Option | null;

/** Short words, characters and syllables sit side by side; meanings and sentences are listed. */
const isShort = (option: Option) => typeof option === "string" && option.length <= (isChinese(option) ? 3 : 8);
const isChinese = (option: Option) => typeof option === "string" && /\p{Script=Han}/u.test(option);

/** The sentence to translate into Chinese, or the Chinese one with its blank or marked word. Once answered, the blank shows
 * the right word. */
function Sentence({ exercise, locale, answered, blank }: { exercise: Exercise; locale: AccountLocale; answered: boolean; blank: string }) {
  if (exercise.source) return <p className={styles.sentence}>{exercise.source[locale]}</p>;
  if (!exercise.sentence) return null;
  const parts = exercise.sentence.split(/(___|\[[^\]]+\])/);
  return <p className={`${styles.sentence} chinese-text`} lang="zh-CN">{parts.map((part, index) => {
    if (part === "___") return answered && typeof exercise.answer === "string"
      ? <strong key={index}>{exercise.answer}</strong>
      : <span key={index} className={styles.blank} role="img" aria-label={blank} />;
    return part.startsWith("[") ? <strong key={index}>{part.slice(1, -1)}</strong> : part;
  })}</p>;
}

export default function SessionRunner({ locale, context, title, titleIsChinese, signedIn, questions: first }: {
  locale: AccountLocale; context: LearnerContext; title: string; titleIsChinese: boolean; signedIn: boolean; questions: Question[];
}) {
  const vi = locale === "vi";
  const [questions, setQuestions] = useState(first);
  const [replies, setReplies] = useState<Reply[]>([]);
  const [chosen, setChosen] = useState<Option | null>(null);
  const [step, setStep] = useState(0);
  const promptRef = useRef<HTMLHeadingElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const moved = useRef(false);
  /** Names this set in the learner's results; made with its first answer. */
  const setId = useRef<string | null>(null);
  const [unsaved, setUnsaved] = useState(false);

  const current = questions.at(step);

  const choose = useCallback((option: Option) => {
    if (!current) return;
    moved.current = true;
    setChosen(option);
    if (!signedIn) return;
    setId.current ??= crypto.randomUUID();
    recordAnswer({ id: setId.current, total: questions.length }, current.exercise, option === current.exercise.answer)
      .catch(() => setUnsaved(true));
  }, [current, questions.length, signedIn]);

  // Focus follows the learner: to the next button once answered, then to the next question.
  useEffect(() => {
    if (!moved.current) return;
    if (chosen !== null) {
      nextRef.current?.focus({ preventScroll: true });
      // Show the next button, but never at the cost of the start of the explanation.
      nextRef.current?.scrollIntoView({ block: "nearest", behavior: "instant" });
      resultRef.current?.scrollIntoView({ block: "nearest", behavior: "instant" });
    } else {
      promptRef.current?.focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  }, [chosen, step]);

  // The number beside each option also chooses it.
  useEffect(() => {
    if (!current || chosen !== null) return;
    function pick(event: KeyboardEvent) {
      if (event.ctrlKey || event.metaKey || event.altKey || document.querySelector("dialog[open]")) return;
      if (event.target instanceof Element && event.target.closest("input, textarea, select")) return;
      const option = /^[1-9]$/.test(event.key) ? current?.options[Number(event.key) - 1] : undefined;
      if (option !== undefined) choose(option);
    }
    window.addEventListener("keydown", pick);
    return () => window.removeEventListener("keydown", pick);
  }, [current, chosen, choose]);

  const localized = (value: string | Localized) => typeof value === "string" ? value : value[locale];

  function next(reply: Reply) {
    moved.current = true;
    setReplies([...replies, reply]);
    setChosen(null);
    setStep(step + 1);
  }
  function start(chosenQuestions: Question[]) {
    moved.current = true;
    setId.current = null;
    setUnsaved(false);
    setQuestions(shuffled(chosenQuestions).map(({ exercise, options }) => ({ exercise, options: shuffled(options) })));
    setReplies([]);
    setChosen(null);
    setStep(0);
  }

  const outcome = (index: number, reply: Reply | undefined) =>
    reply === undefined ? undefined : reply === null ? "skipped" : reply === questions[index].exercise.answer ? "right" : "wrong";
  const track = <ol className={styles.track} aria-hidden="true">{questions.map(({ exercise }, index) =>
    <li key={exercise.id} data-current={index === step}
      data-outcome={outcome(index, index === step && chosen !== null ? chosen : replies[index])} />)}</ol>;

  if (!current) {
    const missed = questions.flatMap((question, index) =>
      replies[index] === question.exercise.answer ? [] : [{ question, reply: replies[index] }]);
    const right = questions.length - missed.length;
    return <div className={styles.summary} data-missed={missed.length > 0}>
      <section className={styles.score}>
        <h1 ref={promptRef} tabIndex={-1}><strong>{right}/{questions.length}</strong> {vi ? "câu đúng" : "correct"}</h1>
        {track}
        <p>{missed.length
          ? vi ? "Xem lại các câu chưa đúng rồi làm lại riêng những câu đó." : "Go over the ones you missed, then try just those again."
          : vi ? "Bạn đã trả lời đúng tất cả." : "You answered everything correctly."}</p>
        {missed.length ? <button type="button" className={styles.primary} onClick={() => start(missed.map(({ question }) => question))}>
          {vi ? `Làm lại ${missed.length} câu` : `Retry ${missed.length}`}</button> : null}
        <Link className={missed.length ? styles.secondary : styles.primary} href={practiceHref(context)}>{vi ? "Chọn bài khác" : "Choose another set"}</Link>
        <p className={styles.kept}>{!signedIn ? <><Link href={accountHref("/login", locale)}>{vi ? "Đăng nhập" : "Sign in"}</Link>
          {vi ? " để lưu kết quả và luyện lại câu làm sai." : " to keep your results and practise missed questions again."}</>
          : unsaved ? vi ? "Một số câu chưa lưu được vào kết quả của bạn." : "Some answers could not be added to your results."
          : <>{vi ? "Kết quả đã được lưu. " : "Your result is saved. "}<Link href={accountHref("/account/practice", locale)}>{vi ? "Xem kết quả luyện tập" : "See your practice"}</Link></>}</p>
      </section>
      {missed.length ? <section className={styles.review} aria-labelledby="practice-review">
        <h2 id="practice-review">{vi ? "Câu cần xem lại" : "Questions to review"}</h2>
        <ul>{missed.map(({ question: { exercise }, reply }) => <li key={exercise.id}>
          <p className={styles.reviewPrompt}>{exercise.prompt[locale]}</p>
          <Sentence exercise={exercise} locale={locale} answered blank="" />
          <dl>
            <div data-state="right"><dt>{vi ? "Đáp án" : "Answer"}</dt>
              <dd lang={isChinese(exercise.answer) ? "zh-CN" : undefined}>{localized(exercise.answer)}</dd></div>
            <div data-state={reply === null ? undefined : "wrong"}><dt>{vi ? "Bạn chọn" : "You chose"}</dt>
              <dd lang={reply !== null && isChinese(reply) ? "zh-CN" : undefined}>{reply === null ? vi ? "Bỏ qua" : "Skipped" : localized(reply)}</dd></div>
          </dl>
          <p>{exercise.note[locale]}</p>
          <TargetLink exercise={exercise} vi={vi} context={context} />
        </li>)}</ul>
      </section> : null}
    </div>;
  }

  const { exercise, options } = current;
  const answered = chosen !== null;
  const correct = chosen === exercise.answer;
  const report = () => window.dispatchEvent(new CustomEvent(FEEDBACK_OPEN_EVENT, {
    detail: `${exercise.id}: ${exercise.sentence ?? (exercise.source ?? exercise.prompt)[locale]}`,
  }));

  return <div className={styles.session}>
    <div className={styles.sessionHead}>
      <Link className={styles.exit} href={practiceHref(context)}>{vi ? "Thoát" : "Exit"}</Link>
      <p className={titleIsChinese ? "chinese-text" : undefined} lang={titleIsChinese ? "zh-CN" : undefined}>{title}</p>
      <p>{vi ? `Câu ${step + 1}/${questions.length}` : `${step + 1} of ${questions.length}`}</p>
    </div>
    {track}

    <section className={styles.card}>
      <div className={styles.question}>
        <h1 ref={promptRef} tabIndex={-1} data-alone={!exercise.sentence && !exercise.source}>{exercise.prompt[locale]}</h1>
        <Sentence exercise={exercise} locale={locale} answered={answered} blank={vi ? "chỗ trống" : "blank"} />
      </div>
      <ul className={styles.options} data-short={options.every(isShort)}>{options.map((option, index) => {
        const state = !answered ? undefined : option === exercise.answer ? "right" : option === chosen ? "wrong" : "other";
        return <li key={localized(option)}><button type="button" disabled={answered} data-state={state}
          onClick={() => choose(option)}>
          <kbd aria-hidden="true">{index + 1}</kbd>
          <span className={isChinese(option) ? "chinese-text" : undefined} lang={isChinese(option) ? "zh-CN" : undefined}>{localized(option)}</span>
          <em>{state === "right" ? vi ? "Đáp án" : "Answer" : state === "wrong" ? vi ? "Bạn chọn" : "Your answer" : null}</em>
        </button></li>;
      })}</ul>

      <div role="status">{answered ? <div ref={resultRef} className={styles.result} data-correct={correct}>
        <h2>{correct ? vi ? "Đúng" : "Correct" : vi ? "Chưa đúng" : "Not quite"}</h2>
        <p>{exercise.note[locale]}</p>
        {exercise.pinyin || exercise.meaning ? <div className={styles.reading}>
          {exercise.pinyin ? <p lang="zh-Latn">{exercise.pinyin}</p> : null}
          {exercise.meaning ? <p>{exercise.meaning[locale]}</p> : null}
        </div> : null}
      </div> : null}</div>

      <div className={styles.footer}>
        {answered ? <div className={styles.links}>
          <TargetLink exercise={exercise} vi={vi} context={context} />
          <button type="button" className={styles.textLink} onClick={report}>{vi ? "Báo lỗi câu này" : "Report this question"}</button>
        </div> : null}
        {answered
          ? <button ref={nextRef} type="button" className={styles.primary} onClick={() => next(chosen)}>{step + 1 === questions.length
            ? vi ? "Xem kết quả" : "See results" : vi ? "Câu tiếp theo" : "Next question"}</button>
          : <button type="button" className={styles.secondary} onClick={() => next(null)}>{vi ? "Bỏ qua" : "Skip"}</button>}
      </div>
    </section>
  </div>;
}

/** Opens in a new tab so the session is not lost. */
function TargetLink({ exercise: { target }, vi, context }: { exercise: Exercise; vi: boolean; context: LearnerContext }) {
  return <a className={styles.textLink} href={targetHref(target, context)} target="_blank" rel="noreferrer">
    {target.family === "vocabulary" ? vi ? "Xem từ " : "Open the word " : vi ? "Xem chữ " : "Open the character "}
    <span lang="zh-CN">{target.text}</span>
    <span className={styles.srOnly}>{vi ? " (mở thẻ mới)" : " (opens in a new tab)"}</span>
  </a>;
}
