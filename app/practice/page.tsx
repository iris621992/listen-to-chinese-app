import { resolveAccountLocale } from "@/lib/auth/accountLocale";
import { availableExercises } from "@/lib/practice/availableExercises";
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

  return <main className={styles.page} lang={locale}>
    <header className={styles.intro}>
      <h1>{vi ? "Bài tập" : "Practice"}</h1>
      <p>{vi
        ? "Chọn phần bạn cần luyện rồi bắt đầu. Trả lời xong là có giải thích ngay, không cần đăng nhập."
        : "Choose what you need to practise and start. You get an explanation right after each answer, no account needed."}</p>
    </header>

    {available.length ? <PracticeBuilder locale={locale} context={context}
      questions={available.map(({ skill, target }) => ({ skill, target }))} /> : null}
  </main>;
}
