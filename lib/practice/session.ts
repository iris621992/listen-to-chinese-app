import { EXERCISES, type Exercise, type ExerciseSkill, type ExerciseTarget } from "./exercises.ts";

export const SKILLS: readonly ExerciseSkill[] = ["meaning", "context", "structure", "sound", "form"];
export const SESSION_SIZE = 10;

export type SessionChoice = Readonly<{ skill?: string; target?: string }>;

/** A Fisher–Yates shuffle that leaves its input alone. */
export function shuffled<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const other = Math.floor(random() * (index + 1));
    [result[index], result[other]] = [result[other], result[index]];
  }
  return result;
}

/** The questions for one skill, one word or character, or everything. Null when the choice does not exist. */
export function exercisesFor({ skill, target }: SessionChoice, available: readonly Exercise[] = EXERCISES): Exercise[] | null {
  if (skill !== undefined && !SKILLS.includes(skill as ExerciseSkill)) return null;
  const found = available.filter((exercise) =>
    (skill === undefined || exercise.skill === skill) && (target === undefined || exercise.target.id === target));
  return found.length ? found : null;
}

/** Each practised word or character once, in pinyin order, with its number of questions. */
export function practisedTargets(available: readonly Exercise[] = EXERCISES): { target: ExerciseTarget; count: number }[] {
  const targets = new Map<string, { target: ExerciseTarget; count: number }>();
  for (const { target } of available) {
    const known = targets.get(target.id);
    if (known) known.count += 1;
    else targets.set(target.id, { target, count: 1 });
  }
  return [...targets.values()].sort((a, b) => a.target.pinyin.localeCompare(b.target.pinyin, "en"));
}

/** The language and level a learner arrived with, carried from link to link. */
export type LearnerContext = Readonly<Record<string, string>>;

const withQuery = (path: string, query: URLSearchParams) => query.size ? `${path}?${query}` : path;

export function practiceHref(context: LearnerContext): string {
  return withQuery("/practice", new URLSearchParams(context));
}

export function sessionHref(choice: SessionChoice, context: LearnerContext): string {
  const query = new URLSearchParams();
  if (choice.skill) query.set("skill", choice.skill);
  if (choice.target) query.set("target", choice.target);
  for (const [name, value] of Object.entries(context)) query.set(name, value);
  return withQuery("/practice/session", query);
}

export function targetHref(target: Pick<ExerciseTarget, "family" | "id">, context: LearnerContext): string {
  return withQuery(`/knowledge/${target.family === "vocabulary" ? "vocabulary" : "characters"}/${target.id}`, new URLSearchParams(context));
}
