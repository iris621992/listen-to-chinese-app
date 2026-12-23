import type { ExerciseSkill, Localized } from "./exercises";

export const SKILL_COPY: Record<ExerciseSkill, {
  title: Localized;
  body: Localized;
  /** A glimpse of what the questions look like. */
  sample: string;
}> = {
  meaning: { title: { vi: "Nghĩa trong câu", en: "Meaning in a sentence" },
    body: { vi: "Một từ có nhiều nghĩa. Chọn nghĩa đúng với câu.", en: "A word can have several meanings. Choose the one that fits." },
    sample: "一累就喜欢哭" },
  context: { title: { vi: "Chọn từ theo ngữ cảnh", en: "The right word for the context" },
    body: { vi: "Phân biệt những từ gần nghĩa, dễ dùng lẫn.", en: "Tell apart words with similar meanings." },
    sample: "知道 · 认识 · 懂" },
  structure: { title: { vi: "Cấu trúc và lỗi hay gặp", en: "Structures and common mistakes" },
    body: { vi: "Đặt từ đúng chỗ, dùng đúng lượng từ.", en: "Word order, measure words and typical errors." },
    sample: "两个半小时" },
  sound: { title: { vi: "Âm đọc", en: "Pronunciation" },
    body: { vi: "Chọn đúng thanh điệu và thanh nhẹ.", en: "Choose the correct tone, including the neutral tone." },
    sample: "qīng · qíng · qǐng" },
  form: { title: { vi: "Chữ dễ nhầm", en: "Look-alike characters" },
    body: { vi: "Nhận ra khác biệt nhỏ giữa các chữ giống nhau.", en: "Spot the small differences between similar characters." },
    sample: "天 · 夫 · 无" },
};
