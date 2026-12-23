import { unstable_cache } from "next/cache";
import { createServerAuthClient } from "@/lib/supabase/authServer";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { Exercise } from "./exercises";
import type { CountedTarget, PracticeCount, PracticeGroups, SessionChoice } from "./session";

/** Every function here throws when the database cannot answer, so a failure is never cached or shown as "no questions". */
async function answer<T>(request: PromiseLike<{ data: unknown; error: unknown }>): Promise<T> {
  const { data, error } = await request;
  if (error) throw new Error("The question bank could not be read.");
  return data as T;
}

/** The same for everyone, so visitors share one answer for five minutes. */
export const practiceOverview = unstable_cache(async () => {
  const client = createServerSupabaseClient();
  const [counts, suggestions] = await Promise.all([
    answer<PracticeCount[]>(client.rpc("practice_count_v1")),
    answer<CountedTarget[]>(client.rpc("practice_find_v1")),
  ]);
  return { counts, suggestions };
}, ["practice-overview.v1"], { revalidate: 300 });

export const practiceTotal = unstable_cache(async (id: string) => {
  const counts = await answer<PracticeCount[]>(createServerSupabaseClient().rpc("practice_count_v1", { p_subjects: [id] }));
  return counts.reduce((sum, { count }) => sum + count, 0);
}, ["practice-total.v1"], { revalidate: 300 });

/** A set in random order. Groups belong to the signed-in learner, so those are read with their session. */
export async function drawExercises({ families, skills, targets, group, size }: SessionChoice): Promise<Exercise[]> {
  const client = group ? await createServerAuthClient() : createServerSupabaseClient();
  return answer(client.rpc("practice_draw_v1", {
    p_families: families, p_skills: skills, p_subjects: targets, p_group: group, p_size: size,
  }));
}

export async function practiceGroups(): Promise<PracticeGroups> {
  return answer((await createServerAuthClient()).rpc("practice_groups_v1"));
}

export type PracticeHistory = {
  answered: number;
  correct: number;
  sets: { id: string; total: number; answered: number; correct: number; subjects: string[]; started_at: string }[];
  review: (Exercise & { wrong_count: number; answered_at: string })[];
};
export async function practiceHistory(): Promise<PracticeHistory> {
  return answer((await createServerAuthClient()).rpc("practice_history_v1"));
}
