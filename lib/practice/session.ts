import { EXERCISES, type Exercise, type ExerciseSkill, type ExerciseTarget } from "./exercises.ts";

export const SKILLS: readonly ExerciseSkill[] = ["meaning", "context", "structure", "sound", "form"];
export const SIZES = [5, 10, 20] as const;
export const DEFAULT_SIZE = 10;

export type PracticeFamily = ExerciseTarget["family"];
const FAMILIES: readonly PracticeFamily[] = ["vocabulary", "character"];

/** An empty or missing list means everything. */
export type SessionChoice = Readonly<{
  families?: readonly string[];
  skills?: readonly string[];
  target?: string;
  size?: number;
}>;

/** A Fisher–Yates shuffle that leaves its input alone. */
export function shuffled<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const other = Math.floor(random() * (index + 1));
    [result[index], result[other]] = [result[other], result[index]];
  }
  return result;
}

/** The questions that match a choice. Null when it names something unknown or matches nothing. */
export function exercisesFor<T extends Pick<Exercise, "skill" | "target">>(
  { families = [], skills = [], target }: SessionChoice,
  available: readonly T[],
): T[] | null {
  if (families.some((family) => !FAMILIES.includes(family as PracticeFamily))) return null;
  if (skills.some((skill) => !SKILLS.includes(skill as ExerciseSkill))) return null;
  const found = available.filter((exercise) =>
    (!families.length || families.includes(exercise.target.family))
    && (!skills.length || skills.includes(exercise.skill))
    && (target === undefined || exercise.target.id === target));
  return found.length ? found : null;
}

/** Reads a choice back from the address written by sessionHref. */
export function readChoice(query: Readonly<Record<string, string | string[] | null | undefined>>): SessionChoice {
  const one = (name: string) => typeof query[name] === "string" && query[name] ? query[name] : undefined;
  const size = Number(one("size"));
  return {
    families: one("family")?.split(",") ?? [],
    skills: one("skill")?.split(",") ?? [],
    target: one("target"),
    size: SIZES.find((allowed) => allowed === size) ?? DEFAULT_SIZE,
  };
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
  if (choice.families?.length) query.set("family", choice.families.join(","));
  if (choice.skills?.length) query.set("skill", choice.skills.join(","));
  if (choice.target) query.set("target", choice.target);
  if (choice.size && choice.size !== DEFAULT_SIZE) query.set("size", String(choice.size));
  for (const [name, value] of Object.entries(context)) query.set(name, value);
  // A comma is safe in an address, and keeps it readable.
  return withQuery("/practice/session", query).replaceAll("%2C", ",");
}

export function targetHref(target: Pick<ExerciseTarget, "family" | "id">, context: LearnerContext): string {
  return withQuery(`/knowledge/${target.family === "vocabulary" ? "vocabulary" : "characters"}/${target.id}`, new URLSearchParams(context));
}
