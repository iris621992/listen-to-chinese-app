import type { ExerciseSkill, Localized } from "./exercises";
import type { PracticeFamily } from "./session";

/** The kinds of knowledge in the library. Those without questions yet are shown as coming soon. */
export const FAMILY_COPY: readonly { family: PracticeFamily | null; mark: string; title: Localized }[] = [
  { family: "vocabulary", mark: "词", title: { vi: "Từ vựng", en: "Vocabulary" } },
  { family: "character", mark: "字", title: { vi: "Hán tự", en: "Characters" } },
  { family: null, mark: "法", title: { vi: "Ngữ pháp", en: "Grammar" } },
  { family: null, mark: "辨", title: { vi: "So sánh", en: "Comparisons" } },
  { family: null, mark: "成", title: { vi: "Thành ngữ", en: "Idioms" } },
];

export const SKILL_COPY: Record<ExerciseSkill, {
  title: Localized;
  /** A glimpse of what the questions look like. */
  sample: string;
}> = {
  meaning: { title: { vi: "Nghĩa trong câu", en: "Meaning in a sentence" },
    sample: "一累就喜欢哭" },
  context: { title: { vi: "Chọn từ theo ngữ cảnh", en: "The right word for the context" },
    sample: "知道 · 认识 · 懂" },
  structure: { title: { vi: "Cấu trúc và lỗi hay gặp", en: "Structures and common mistakes" },
    sample: "两个半小时" },
  from_chinese: { title: { vi: "Dịch từ tiếng Trung", en: "Translate from Chinese" },
    sample: "这句话是什么意思？" },
  to_chinese: { title: { vi: "Dịch sang tiếng Trung", en: "Translate into Chinese" },
    sample: "用汉语怎么说？" },
  sound: { title: { vi: "Âm đọc", en: "Pronunciation" },
    sample: "qīng · qíng · qǐng" },
  form: { title: { vi: "Chữ dễ nhầm", en: "Look-alike characters" },
    sample: "天 · 夫 · 无" },
};
