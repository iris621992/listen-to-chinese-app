import { getBrowserAuthClient } from "@/lib/supabase/authBrowser";
import type { Exercise } from "./exercises";

/** Keeps one answer for the signed-in learner. */
export async function recordAnswer(set: { id: string; total: number }, { id, revision }: Exercise, correct: boolean): Promise<void> {
  const { error } = await getBrowserAuthClient().rpc("practice_answer_v1", {
    p_set: set.id, p_total: set.total, p_question: id, p_revision: revision, p_correct: correct,
  });
  if (error) throw error;
}
