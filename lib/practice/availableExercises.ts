import { unstable_cache } from "next/cache";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { loadVocabularySearch } from "@/lib/vocabularySearch";
import { EXERCISES, type Exercise } from "./exercises";
import { practisedTargets } from "./session";

/** Ids of practised words and characters that are no longer published. Throws when that cannot be checked. */
const readUnpublished = unstable_cache(async (): Promise<string[]> => {
  const targets = practisedTargets().map(({ target }) => target);
  const words = targets.filter((target) => target.family === "vocabulary");
  const characters = targets.filter((target) => target.family === "character").map((target) => target.id);
  const [found, published] = await Promise.all([
    Promise.all(words.map((word) => loadVocabularySearch(word.text, "vi", "written"))),
    createServerSupabaseClient().from("hanzi_character_current_publications_v2")
      .select("character_key").in("character_key", characters),
  ]);
  if (published.error || found.some((result) => result.status !== "FOUND")) throw new Error("Could not check published lessons.");
  const keys = new Set(published.data.map((row) => row.character_key));
  return [
    ...words.filter((word, index) => !found[index].items.some((item) => item.publicId === word.id)).map((word) => word.id),
    ...characters.filter((key) => !keys.has(key)),
  ];
}, ["practice-unpublished-targets.v1"], { revalidate: 300 });

/** Questions whose word or character learners can still open. A failed check hides nothing. */
export async function availableExercises(): Promise<Exercise[]> {
  try {
    const unpublished = new Set(await readUnpublished());
    return EXERCISES.filter((exercise) => !unpublished.has(exercise.target.id));
  } catch {
    return [...EXERCISES];
  }
}
