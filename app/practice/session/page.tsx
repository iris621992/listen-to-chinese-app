import { notFound, redirect } from "next/navigation";
import { accountHref, resolveAccountLocale } from "@/lib/auth/accountLocale";
import { getLearnerIdentity } from "@/lib/auth/learnerIdentity";
import { drawExercises } from "@/lib/practice/bank";
import { FAMILY_COPY, SKILL_COPY } from "@/lib/practice/copy";
import { practiceHref, practisedTargets, readChoice, shuffled } from "@/lib/practice/session";
import { preservedLearnerContextQuery, type LearnerContextQueryInput } from "@/lib/proficiencyContext";
import SessionRunner from "./SessionRunner";
import styles from "../Practice.module.css";

export const dynamic = "force-dynamic";

export default async function PracticeSessionPage({ searchParams }: {
  searchParams: Promise<LearnerContextQueryInput & {
    family?: string | string[]; skill?: string | string[]; target?: string | string[]; from?: string | string[]; size?: string | string[];
    uiLang?: string; lang?: string;
  }>;
}) {
  const query = await searchParams;
  const locale = resolveAccountLocale(query);
  const vi = locale === "vi";
  const context = preservedLearnerContextQuery(query);
  const choice = readChoice(query);
  if (!choice) notFound();
  const { families, skills, targets, group } = choice;
  const learner = await getLearnerIdentity();
  if (group && !learner) redirect(accountHref("/login", locale));

  const exercises = await drawExercises(choice, locale).catch(() => null);
  if (!exercises) return <main className={styles.page} lang={locale}>
    <p role="alert">{vi ? "Chưa tải được bài tập. Vui lòng tải lại trang sau ít phút." : "The questions could not be loaded. Please reload the page in a few minutes."}</p>
  </main>;
  // A learner's own group can become empty, for example once every missed question is answered.
  if (!exercises.length) { if (group) redirect(practiceHref(context)); notFound(); }

  const named = targets.length ? practisedTargets(exercises).map(({ text }) => text) : [];
  const showNames = named.length > 0 && named.length <= 4;
  const title = showNames ? named.join("、")
    : group === "review" ? vi ? "Câu cần luyện lại" : "Questions to review"
    : group === "saved" ? vi ? "Mục đã lưu" : "Saved items"
    : group ? vi ? "Bộ sưu tập" : "Collection"
    : skills.length === 1 ? SKILL_COPY[skills[0]].title[locale]
    : families.length === 1 ? FAMILY_COPY.find(({ family }) => family === families[0])!.title[locale]
    : vi ? "Luyện tổng hợp" : "Mixed practice";
  return <main className={styles.page} lang={locale}>
    <SessionRunner locale={locale} context={context} title={title} titleIsChinese={showNames} signedIn={learner !== null}
      questions={shuffled(exercises).map((exercise) => ({ exercise, options: shuffled([exercise.answer, ...exercise.others]) }))} />
  </main>;
}
