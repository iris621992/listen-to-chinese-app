import { unstable_cache } from "next/cache";
import { createServerAuthClient } from "@/lib/supabase/authServer";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { AccountLocale } from "@/lib/auth/accountLocale";
import type { Exercise } from "./exercises";
import type { CountedTarget, PracticeCount, PracticeFamily, PracticeGroups, SessionChoice } from "./session";

/** Every function here throws when the database cannot answer, so a failure is never cached or shown as "no questions". */
async function answer<T>(request: PromiseLike<{ data: unknown; error: unknown }>): Promise<T> {
  const { data, error } = await request;
  if (error) throw new Error("The question bank could not be read.");
  return data as T;
}

/** Some questions are only for learners of one language, so every request names the language of the page. Visitors share one
 * answer per language for five minutes. */
export const practiceOverview = unstable_cache(async (locale: AccountLocale) => {
  const client = createServerSupabaseClient();
  const [counts, suggestions] = await Promise.all([
    answer<PracticeCount[]>(client.rpc("practice_count_v1", { p_locale: locale })),
    answer<CountedTarget[]>(client.rpc("practice_find_v1", { p_locale: locale })),
  ]);
  return { counts, suggestions };
}, ["practice-overview.v2"], { revalidate: 300 });

export const practiceTotal = unstable_cache(async (id: string, locale: AccountLocale) => {
  const counts = await answer<PracticeCount[]>(createServerSupabaseClient().rpc("practice_count_v1", { p_subjects: [id], p_locale: locale }));
  return counts.reduce((sum, { count }) => sum + count, 0);
}, ["practice-total.v2"], { revalidate: 300 });

/** A set drawn at random. It is read with the learner's session, if any, so that questions they have not answered come first. */
export async function drawExercises({ families, skills, targets, group, size }: SessionChoice, locale: AccountLocale): Promise<Exercise[]> {
  const client = await createServerAuthClient({ content: true });
  return answer(client.rpc("practice_draw_v1", {
    p_families: families, p_skills: skills, p_subjects: targets, p_group: group, p_size: size, p_locale: locale,
  }));
}

/** Words and characters that have questions. What the learner types is not kept. */
export async function findTargets(query: string, families: readonly PracticeFamily[], locale: AccountLocale): Promise<CountedTarget[]> {
  return answer(createServerSupabaseClient().rpc("practice_find_v1", { p_query: query, p_families: families, p_locale: locale }));
}

/** Totals for a choice. A group belongs to the learner, so it is counted with their session. */
export async function countQuestions(targets: readonly string[], group: string | null, locale: AccountLocale): Promise<PracticeCount[]> {
  const client = await createServerAuthClient({ content: true });
  return answer(client.rpc("practice_count_v1", { p_subjects: targets, p_group: group, p_locale: locale }));
}

export async function practiceGroups(locale: AccountLocale): Promise<PracticeGroups> {
  return answer((await createServerAuthClient()).rpc("practice_groups_v1", { p_locale: locale }));
}

export type PracticeHistory = {
  answered: number;
  correct: number;
  sets: { id: string; total: number; answered: number; correct: number; subjects: string[]; started_at: string }[];
  review: (Exercise & { wrong_count: number; answered_at: string })[];
};
export async function practiceHistory(locale: AccountLocale): Promise<PracticeHistory> {
  return answer((await createServerAuthClient()).rpc("practice_history_v1", { p_locale: locale }));
}
