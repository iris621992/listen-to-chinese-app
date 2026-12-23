import Link from "next/link";
import { resolveAccountLocale } from "@/lib/auth/accountLocale";
import { availableExercises } from "@/lib/practice/availableExercises";
import { SKILL_COPY } from "@/lib/practice/copy";
import { SESSION_SIZE, SKILLS, exercisesFor, practisedTargets, sessionHref } from "@/lib/practice/session";
import styles from "./Practice.module.css";

export const dynamic = "force-dynamic";

export default async function PracticePage({ searchParams }: {
  searchParams: Promise<{ uiLang?: string; lang?: string }>;
}) {
  const locale = resolveAccountLocale(await searchParams);
  const vi = locale === "vi";
  const available = await availableExercises();
  const targets = practisedTargets(available);
  const count = (value: number) => vi ? `${value} câu` : value === 1 ? "1 question" : `${value} questions`;
  const mixed = Math.min(SESSION_SIZE, available.length);

  return <main className={styles.page} lang={locale}>
    <header className={styles.intro}>
      <div>
        <h1 className={styles.title}>{vi ? "Bài tập" : "Practice"}</h1>
        <p className={styles.lead}>{vi
          ? "Trả lời xong là có giải thích ngay. Không cần đăng nhập."
          : "You get an explanation right after each answer. No account needed."}</p>
      </div>
      {mixed ? <Link className={styles.primary} href={sessionHref({}, vi)}>
        {vi ? `Làm ${mixed} câu bất kỳ` : `Start ${mixed} mixed questions`}
      </Link> : null}
    </header>

    <section className={styles.section} aria-labelledby="practice-skills">
      <h2 id="practice-skills" className={styles.heading}>{vi ? "Chọn phần muốn luyện" : "Choose what to practise"}</h2>
      <ul className={styles.skills}>
        {SKILLS.flatMap((skill) => {
          const exercises = exercisesFor({ skill }, available);
          return exercises ? [<li key={skill}><Link href={sessionHref({ skill }, vi)}>
            <strong>{SKILL_COPY[skill].title[locale]}</strong>
            <span>{SKILL_COPY[skill].body[locale]}</span>
            <small>{count(exercises.length)}</small>
          </Link></li>] : [];
        })}
      </ul>
    </section>

    {(["vocabulary", "character"] as const).map((family) => {
      const items = targets.filter(({ target }) => target.family === family);
      return items.length ? <section key={family} className={styles.section} aria-labelledby={`practice-${family}`}>
        <h2 id={`practice-${family}`} className={styles.heading}>{family === "vocabulary"
          ? vi ? "Luyện theo từ vựng" : "Practise a word"
          : vi ? "Luyện theo Hán tự" : "Practise a character"}</h2>
        <ul className={styles.targets}>
          {items.map(({ target, count: total }) => <li key={target.id}><Link href={sessionHref({ target: target.id }, vi)}>
            <span className="chinese-text" lang="zh-CN">{target.text}</span>
            <small>{count(total)}</small>
          </Link></li>)}
        </ul>
      </section> : null;
    })}
  </main>;
}
