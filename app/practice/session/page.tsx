import { notFound } from "next/navigation";
import { resolveAccountLocale } from "@/lib/auth/accountLocale";
import { availableExercises } from "@/lib/practice/availableExercises";
import { SKILL_COPY } from "@/lib/practice/copy";
import type { ExerciseSkill } from "@/lib/practice/exercises";
import { SESSION_SIZE, exercisesFor, shuffled } from "@/lib/practice/session";
import { preservedLearnerContextQuery, type LearnerContextQueryInput } from "@/lib/proficiencyContext";
import SessionRunner from "./SessionRunner";
import styles from "../Practice.module.css";

export const dynamic = "force-dynamic";

const one = (value: string | string[] | undefined) => typeof value === "string" && value ? value : undefined;

export default async function PracticeSessionPage({ searchParams }: {
  searchParams: Promise<LearnerContextQueryInput & {
    skill?: string | string[]; target?: string | string[]; uiLang?: string; lang?: string;
  }>;
}) {
  const query = await searchParams;
  const locale = resolveAccountLocale(query);
  const choice = { skill: one(query.skill), target: one(query.target) };
  const exercises = exercisesFor(choice, await availableExercises());
  if (!exercises) notFound();

  const mixed = locale === "vi" ? "Luyện tổng hợp" : "Mixed practice";
  const title = choice.target ? exercises[0].target.text
    : choice.skill ? SKILL_COPY[choice.skill as ExerciseSkill].title[locale] : mixed;
  return <main className={styles.page} lang={locale}>
    <SessionRunner locale={locale} context={preservedLearnerContextQuery(query)} title={title} titleIsChinese={Boolean(choice.target)}
      questions={shuffled(exercises).slice(0, SESSION_SIZE).map((exercise) =>
        ({ exercise, options: shuffled([exercise.answer, ...exercise.others]) }))} />
  </main>;
}
