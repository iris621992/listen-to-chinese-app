import { notFound } from "next/navigation";
import { resolveAccountLocale } from "@/lib/auth/accountLocale";
import { availableExercises } from "@/lib/practice/availableExercises";
import { FAMILY_COPY, SKILL_COPY } from "@/lib/practice/copy";
import type { ExerciseSkill } from "@/lib/practice/exercises";
import { exercisesFor, readChoice, shuffled } from "@/lib/practice/session";
import { preservedLearnerContextQuery, type LearnerContextQueryInput } from "@/lib/proficiencyContext";
import SessionRunner from "./SessionRunner";
import styles from "../Practice.module.css";

export const dynamic = "force-dynamic";

export default async function PracticeSessionPage({ searchParams }: {
  searchParams: Promise<LearnerContextQueryInput & {
    family?: string | string[]; skill?: string | string[]; target?: string | string[]; size?: string | string[];
    uiLang?: string; lang?: string;
  }>;
}) {
  const query = await searchParams;
  const locale = resolveAccountLocale(query);
  const choice = readChoice(query);
  const exercises = exercisesFor(choice, await availableExercises());
  if (!exercises) notFound();

  const { families = [], skills = [], target, size } = choice;
  const title = target ? exercises[0].target.text
    : skills.length === 1 ? SKILL_COPY[skills[0] as ExerciseSkill].title[locale]
    : families.length === 1 ? FAMILY_COPY.find(({ family }) => family === families[0])!.title[locale]
    : locale === "vi" ? "Luyện tổng hợp" : "Mixed practice";
  return <main className={styles.page} lang={locale}>
    <SessionRunner locale={locale} context={preservedLearnerContextQuery(query)} title={title} titleIsChinese={Boolean(target)}
      questions={shuffled(exercises).slice(0, size).map((exercise) =>
        ({ exercise, options: shuffled([exercise.answer, ...exercise.others]) }))} />
  </main>;
}
