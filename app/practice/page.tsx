import { resolveAccountLocale } from "@/lib/auth/accountLocale";
import { getLearnerIdentity } from "@/lib/auth/learnerIdentity";
import { practiceGroups, practiceOverview } from "@/lib/practice/bank";
import { preservedLearnerContextQuery, type LearnerContextQueryInput } from "@/lib/proficiencyContext";
import PracticeBuilder from "./PracticeBuilder";
import styles from "./Practice.module.css";
import { listMetadata } from "@/lib/listMetadata";

export const dynamic = "force-dynamic";

export const generateMetadata = listMetadata("practice");

export default async function PracticePage({ searchParams }: {
  searchParams: Promise<LearnerContextQueryInput & { uiLang?: string; lang?: string }>;
}) {
  const query = await searchParams;
  const locale = resolveAccountLocale(query);
  const context = preservedLearnerContextQuery(query);
  const vi = locale === "vi";
  const [overview, groups] = await Promise.all([
    practiceOverview(locale).catch(() => null),
    // The learner's own groups are an extra: without them the rest still works.
    getLearnerIdentity().then((learner) => learner ? practiceGroups(locale) : null).catch(() => null),
  ]);

  return <main className={styles.page} lang={locale}>
    <header className={styles.intro}>
      <h1>{vi ? "Bài tập" : "Practice"}</h1>
      <p>{vi
        ? "Chọn phần bạn cần luyện rồi bắt đầu. Trả lời xong là có giải thích ngay, không cần đăng nhập."
        : "Choose what you need to practise and start. You get an explanation right after each answer, no account needed."}</p>
    </header>

    {overview ? <PracticeBuilder locale={locale} context={context} overview={overview} groups={groups} />
      : <p role="alert">{vi ? "Chưa tải được bài tập. Vui lòng tải lại trang sau ít phút." : "The questions could not be loaded. Please reload the page in a few minutes."}</p>}
  </main>;
}
