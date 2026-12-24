export type Localized = Readonly<{ vi: string; en: string }>;
export type ExerciseSkill = "meaning" | "context" | "structure" | "from_chinese" | "to_chinese" | "sound" | "form";
export type ExerciseTarget = Readonly<{
  family: "vocabulary" | "character";
  text: string;
  pinyin: string;
  /** Permanent identifier used in the lesson's address: a Vocabulary public id or a character key. */
  id: string;
}>;
/** One question as the database gives it. Its rules are enforced there (practice_questions). */
export type Exercise = Readonly<{
  /** Never reused: learners' results and error reports refer to it. */
  id: string;
  /** Raised whenever the question, an option or the answer changes. */
  revision: number;
  skill: ExerciseSkill;
  target: ExerciseTarget;
  /** Texts of a question for one language are written in that language only, and only its learners get the question. */
  prompt: Localized;
  /** "___" is the blank to fill; [brackets] mark the word being asked about. */
  sentence?: string;
  /** The sentence to put into Chinese. */
  source?: Localized;
  answer: string | Localized;
  others: readonly (string | Localized)[];
  note: Localized;
  pinyin?: string;
  meaning?: Localized;
}>;
