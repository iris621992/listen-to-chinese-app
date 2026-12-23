import Link from "next/link";
import { resolveAccountLocale } from "@/lib/auth/accountLocale";
import { availableExercises } from "@/lib/practice/availableExercises";
import { practisedTargets, sessionHref } from "@/lib/practice/session";
import { preservedLearnerContextQuery, type LearnerContextQueryInput } from "@/lib/proficiencyContext";
import PracticeBuilder from "./PracticeBuilder";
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

  return <main className={styles.page} lang={locale}>
    <header className={styles.intro}>
      <h1>{vi ? "Bài tập" : "Practice"}</h1>
      <p>{vi
        ? "Chọn phần bạn cần luyện rồi bắt đầu. Trả lời xong là có giải thích ngay, không cần đăng nhập."
        : "Choose what you need to practise and start. You get an explanation right after each answer, no account needed."}</p>
    </header>

    {available.length ? <PracticeBuilder locale={locale} context={context}
      questions={available.map(({ skill, target }) => ({ skill, target }))} /> : null}

    <div className={styles.pickers}>
      {(["vocabulary", "character"] as const).map((family) => {
        const items = targets.filter(({ target }) => target.family === family);
        return items.length ? <section key={family} aria-labelledby={`practice-${family}`}>
          <h2 id={`practice-${family}`}>{family === "vocabulary"
            ? vi ? "Hoặc luyện riêng một từ" : "Or practise one word"
            : vi ? "Hoặc luyện riêng một chữ" : "Or practise one character"}</h2>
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
