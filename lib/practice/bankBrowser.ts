import { getBrowserAuthClient } from "@/lib/supabase/authBrowser";
import type { AccountLocale } from "@/lib/auth/accountLocale";
import type { Exercise } from "./exercises";
import type { CountedTarget, PracticeCount, PracticeFamily } from "./session";

export async function findTargets(query: string, families: readonly PracticeFamily[], locale: AccountLocale): Promise<CountedTarget[]> {
  const { data, error } = await getBrowserAuthClient().rpc("practice_find_v1", { p_query: query, p_families: families, p_locale: locale });
  if (error) throw error;
  return data;
}

export async function countQuestions(targets: readonly string[], group: string | null, locale: AccountLocale): Promise<PracticeCount[]> {
  const { data, error } = await getBrowserAuthClient().rpc("practice_count_v1", { p_subjects: targets, p_group: group, p_locale: locale });
  if (error) throw error;
  return data;
}

/** Keeps one answer for the signed-in learner. */
export async function recordAnswer(set: { id: string; total: number }, { id, revision }: Exercise, correct: boolean): Promise<void> {
  const { error } = await getBrowserAuthClient().rpc("practice_answer_v1", {
    p_set: set.id, p_total: set.total, p_question: id, p_revision: revision, p_correct: correct,
  });
  if (error) throw error;
}
