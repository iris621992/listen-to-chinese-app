import Link from "next/link";
import { resolveAccountLocale } from "@/lib/auth/accountLocale";
import { availableExercises } from "@/lib/practice/availableExercises";
import { SKILL_COPY } from "@/lib/practice/copy";
import { SESSION_SIZE, SKILLS, exercisesFor, practisedTargets, sessionHref } from "@/lib/practice/session";
import { preservedLearnerContextQuery, type LearnerContextQueryInput } from "@/lib/proficiencyContext";
import styles from "./Practice.module.css";

export const dynamic = "force-dynamic";

export default async function PracticePage({ searchParams }: {
  searchParams: Promise<LearnerContextQueryInput & { uiLang?: string; lang?: string }>;
}) {
  const query = await searchParams;
  const locale = resolveAccountLocale(query);
  const context = preservedLearnerContextQuery(query);
  const vi = locale === "vi";
  const available = await availableExercises();
  const targets = practisedTargets(available);
  const count = (value: number) => vi ? `${value} câu` : value === 1 ? "1 question" : `${value} questions`;
  const mixed = Math.min(SESSION_SIZE, available.length);

  return <main className={styles.page} lang={locale}>
    <header className={styles.intro}>
      <h1>{vi ? "Bài tập" : "Practice"}</h1>
      <p>{vi
        ? "Chọn một phần để bắt đầu. Trả lời xong là có giải thích ngay, không cần đăng nhập."
        : "Pick a set to begin. You get an explanation right after each answer, no account needed."}</p>
    </header>

    <ul className={styles.sets} aria-label={vi ? "Các phần bài tập" : "Practice sets"}>
      {mixed ? <li><Link className={styles.mixed} href={sessionHref({}, context)}>
        <strong>{vi ? "Luyện tổng hợp" : "Mixed practice"}</strong>
        <span>{vi ? "Trộn câu hỏi từ tất cả các phần, mỗi lần một bộ khác nhau." : "Questions from every set, different each time."}</span>
        <b>{vi ? `Làm ${mixed} câu` : `Start ${mixed} questions`}</b>
      </Link></li> : null}
      {SKILLS.flatMap((skill) => {
        const exercises = exercisesFor({ skill }, available);
        if (!exercises) return [];
        const { title, body, sample } = SKILL_COPY[skill];
        return [<li key={skill}><Link href={sessionHref({ skill }, context)}>
          <em className={skill === "sound" ? undefined : "chinese-text"} lang={skill === "sound" ? "zh-Latn" : "zh-CN"}>{sample}</em>
          <strong>{title[locale]}</strong>
          <span>{body[locale]}</span>
          <small>{count(exercises.length)}</small>
        </Link></li>];
      })}
    </ul>

    <div className={styles.pickers}>
      {(["vocabulary", "character"] as const).map((family) => {
        const items = targets.filter(({ target }) => target.family === family);
        return items.length ? <section key={family} aria-labelledby={`practice-${family}`}>
          <h2 id={`practice-${family}`}>{family === "vocabulary"
            ? vi ? "Luyện riêng một từ" : "Practise one word"
            : vi ? "Luyện riêng một chữ" : "Practise one character"}</h2>
          <ul>
            {items.map(({ target, count: total }) => <li key={target.id}><Link href={sessionHref({ target: target.id }, context)}>
              <span className="chinese-text" lang="zh-CN">{target.text}</span>
              <span lang="zh-Latn">{target.pinyin}</span>
              <small>{count(total)}</small>
            </Link></li>)}
          </ul>
        </section> : null;
      })}
    </div>
  </main>;
}
