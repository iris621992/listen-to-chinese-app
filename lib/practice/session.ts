import type { Exercise, ExerciseSkill, ExerciseTarget } from "./exercises.ts";

export const SKILLS: readonly ExerciseSkill[] = ["meaning", "context", "structure", "from_chinese", "to_chinese", "sound", "form"];
export const SIZES = [5, 10, 20] as const;
export const DEFAULT_SIZE = 10;
/** Keeps the address of a set to a length every browser accepts. The database holds the same limit. */
export const MAX_TARGETS = 20;

export type PracticeFamily = ExerciseTarget["family"];
const FAMILIES: readonly PracticeFamily[] = ["vocabulary", "character"];

/** An empty list means everything. */
export type SessionChoice = Readonly<{
  families: readonly PracticeFamily[];
  skills: readonly ExerciseSkill[];
  /** Permanent ids of particular words and characters. */
  targets: readonly string[];
  /** Something of the signed-in learner: "saved", "review" (missed questions) or a collection's id. */
  group: string | null;
  size: number;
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

/** Reads a choice back from the address written by sessionHref. Null when it names something unknown. */
export function readChoice(query: Readonly<Record<string, string | string[] | null | undefined>>): SessionChoice | null {
  const one = (name: string) => typeof query[name] === "string" && query[name] ? query[name] : null;
  const families = one("family")?.split(",") ?? [];
  const skills = one("skill")?.split(",") ?? [];
  const targets = one("target")?.split(",").slice(0, MAX_TARGETS) ?? [];
  const group = one("from");
  const size = Number(one("size"));
  if (families.some((family) => !FAMILIES.includes(family as PracticeFamily))) return null;
  if (skills.some((skill) => !SKILLS.includes(skill as ExerciseSkill))) return null;
  if (targets.some((id) => !/^(vocab|character)_[0-9a-f-]{36,64}$/.test(id))) return null;
  if (group && !/^(saved|review|[0-9a-f-]{36})$/.test(group)) return null;
  return {
    families: families as PracticeFamily[], skills: skills as ExerciseSkill[], targets, group,
    size: SIZES.find((allowed) => allowed === size) ?? DEFAULT_SIZE,
  };
}

/** Number of questions for one kind of knowledge and one kind of question. */
export type PracticeCount = { family: PracticeFamily; skill: ExerciseSkill; count: number };
/** A word or character with its number of questions. */
export type CountedTarget = ExerciseTarget & { count: number };
/** What a signed-in learner can practise from, with the number of questions in each. */
export type PracticeGroups = { saved: number; review: number; collections: { id: string; name: string; count: number }[] };

export function countFor(counts: readonly PracticeCount[], families: readonly PracticeFamily[] = [], skills: readonly ExerciseSkill[] = []): number {
  return counts.reduce((sum, row) => (!families.length || families.includes(row.family))
    && (!skills.length || skills.includes(row.skill)) ? sum + row.count : sum, 0);
}

/** The words and characters of a set, each once. */
export function practisedTargets(exercises: readonly Pick<Exercise, "target">[]): ExerciseTarget[] {
  return [...new Map(exercises.map(({ target }) => [target.id, target])).values()];
}

/** The language and level a learner arrived with, carried from link to link. */
export type LearnerContext = Readonly<Record<string, string>>;

const withQuery = (path: string, query: URLSearchParams) => query.size ? `${path}?${query}` : path;

export function practiceHref(context: LearnerContext): string {
  return withQuery("/practice", new URLSearchParams(context));
}

export function sessionHref(choice: Partial<SessionChoice>, context: LearnerContext): string {
  const query = new URLSearchParams();
  if (choice.families?.length) query.set("family", choice.families.join(","));
  if (choice.skills?.length) query.set("skill", choice.skills.join(","));
  if (choice.targets?.length) query.set("target", choice.targets.join(","));
  if (choice.group) query.set("from", choice.group);
  if (choice.size && choice.size !== DEFAULT_SIZE) query.set("size", String(choice.size));
  for (const [name, value] of Object.entries(context)) query.set(name, value);
  // A comma is safe in an address, and keeps it readable.
  return withQuery("/practice/session", query).replaceAll("%2C", ",");
}

export function targetHref(target: Pick<ExerciseTarget, "family" | "id">, context: LearnerContext): string {
  return withQuery(`/knowledge/${target.family === "vocabulary" ? "vocabulary" : "characters"}/${target.id}`, new URLSearchParams(context));
}
