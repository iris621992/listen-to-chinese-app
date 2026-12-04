// Vocabulary v5 controlled POS/category authority:
// iris621992/yunchinese-knowledge-authority
// authority/VOCABULARY_V5_CONTROLLED_SERIALIZATION_VOCABULARY_v1.md
// authoring/VOCABULARY_LEARNER_SURFACE_MODULE_LABEL_CONTRACT_v1.md
// Current authority: Knowledge main 49bc4b3a2db8829b0d0e687f7b83ed905f991380 (PR #129).
//
// The codes are Knowledge-owned. This file is a bounded Learner display
// projection, not a second semantic taxonomy or permission to author new codes.
// Keep the approved set and labels in sync during every approved POS extension.
export const VOCABULARY_V5_APPROVED_POS_CODES = [
  "noun",
  "verb",
  "adjective",
  "numeral",
  "surname",
] as const;

type V5PosCode = (typeof VOCABULARY_V5_APPROVED_POS_CODES)[number];
type PosLocaleLabels = Readonly<
  Record<"en" | "vi", string> & Partial<Record<"zh" | "ar", string>>
>;

const APPROVED_POS_LABELS = {
  noun: { en: "Noun", vi: "Danh từ", ar: "اسم" },
  verb: { en: "Verb", vi: "Động từ", ar: "فعل" },
  adjective: { en: "Adjective", vi: "Tính từ", ar: "صفة" },
  numeral: { zh: "数词", en: "Numeral", vi: "Số từ" },
  surname: { en: "Surname", vi: "Họ", ar: "اسم عائلة" },
} satisfies Record<V5PosCode, PosLocaleLabels>;

// Display-only legacy support for existing learner data. These codes are not
// new Vocabulary v5 authoring permissions.
const LEGACY_POS_LABELS: Record<string, PosLocaleLabels> = {
  adverb: { en: "Adverb", vi: "Phó từ", ar: "حال" },
  pronoun: { en: "Pronoun", vi: "Đại từ", ar: "ضمير" },
  preposition: { en: "Preposition", vi: "Giới từ", ar: "حرف جر" },
  conjunction: { en: "Conjunction", vi: "Liên từ", ar: "أداة ربط" },
  particle: { en: "Particle", vi: "Trợ từ", ar: "أداة" },
  measure_word: { en: "Measure word", vi: "Lượng từ", ar: "كلمة قياس" },
};

const POS_LABELS: Readonly<Record<string, PosLocaleLabels>> = {
  ...APPROVED_POS_LABELS,
  ...LEGACY_POS_LABELS,
};

// Never invent a linguistic label, map an unknown code to another POS, or
// create an invisible navigation link. Unknown codes remain visibly identifiable
// until a Knowledge-approved category receives its localized projection.
export function posLabel(code: string | null, localeCode: string): string | null {
  const value = code?.trim();
  if (!value) return null;
  if (!Object.hasOwn(POS_LABELS, value)) return value;
  const labels = POS_LABELS[value];
  return labels[localeCode as keyof PosLocaleLabels] ?? labels.en;
}
