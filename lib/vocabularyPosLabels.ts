// Vocabulary v5 display projection of merged Knowledge POS Registry PR #130
// Authority main: 9fd44e60b69e3db1bd988461ab1479b5b247a48c.
// These codes are Knowledge-owned; the Learner never assigns POS semantics.
// The mapping supplies approved labels, not a second taxonomy.
export const VOCABULARY_V5_APPROVED_POS_CODES = [
  "noun",
  "verb",
  "adjective",
  "numeral",
  "surname",
  "adverb",
  "pronoun",
  "measure_word",
  "preposition",
  "conjunction",
  "particle",
  "modal_particle",
  "interjection",
  "onomatopoeia",
  "distinguishing_word",
  "affix",
] as const;

type V5PosCode = (typeof VOCABULARY_V5_APPROVED_POS_CODES)[number];
type PosLocaleLabels = Readonly<Record<"en" | "vi" | "zh", string> & Partial<Record<"ar", string>>>;

const APPROVED_POS_LABELS = {
  noun: { zh: "名词", vi: "Danh từ", en: "Noun", ar: "اسم" },
  verb: { zh: "动词", vi: "Động từ", en: "Verb", ar: "فعل" },
  adjective: { zh: "形容词", vi: "Tính từ", en: "Adjective", ar: "صفة" },
  numeral: { zh: "数词", vi: "Số từ", en: "Numeral" },
  surname: { zh: "姓氏用法", vi: "Họ", en: "Surname", ar: "اسم عائلة" },
  adverb: { zh: "副词", vi: "Phó từ", en: "Adverb", ar: "حال" },
  pronoun: { zh: "代词", vi: "Đại từ", en: "Pronoun", ar: "ضمير" },
  measure_word: { zh: "量词", vi: "Lượng từ", en: "Measure word", ar: "كلمة قياس" },
  preposition: { zh: "介词", vi: "Giới từ", en: "Preposition", ar: "حرف جر" },
  conjunction: { zh: "连词", vi: "Liên từ", en: "Conjunction", ar: "أداة ربط" },
  particle: { zh: "助词", vi: "Trợ từ", en: "Particle", ar: "أداة" },
  modal_particle: { zh: "语气词", vi: "Trợ từ ngữ khí", en: "Modal particle" },
  interjection: { zh: "叹词", vi: "Thán từ", en: "Interjection" },
  onomatopoeia: { zh: "拟声词", vi: "Từ tượng thanh", en: "Onomatopoeia" },
  distinguishing_word: { zh: "区别词", vi: "Từ phân biệt", en: "Distinguishing word" },
  affix: { zh: "词缀（词的前缀、后缀）", vi: "Phụ tố", en: "Affix" },
} satisfies Record<V5PosCode, PosLocaleLabels>;

// Legacy-only technical/storage labels: never authorize new Vocabulary v5 codes.
const LEGACY_POS_LABELS: Record<string, PosLocaleLabels> = {
  classifier: { zh: "量词（旧码）", vi: "Lượng từ (mã cũ)", en: "Classifier (legacy)" },
  proper_noun: { zh: "专有名词（旧码）", vi: "Danh từ riêng (mã cũ)", en: "Proper noun (legacy)" },
  predicative: { zh: "谓语（旧码）", vi: "Vị ngữ (mã cũ)", en: "Predicative (legacy)" },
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
