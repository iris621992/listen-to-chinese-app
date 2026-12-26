import type { LibraryLocale } from "@/lib/knowledgeLibrary";

const lowered = (title: string) => title.charAt(0).toLocaleLowerCase("vi") + title.slice(1);

const COPY = {
  vi: {
    knowledge: "Kiến thức", family: "Ngữ pháp", eyebrow: "Thư viện ngữ pháp", breadcrumb: "Đường dẫn", sections: "Các phần",
    overview: "Tổng quan", overviewOf: (name: string) => `Tổng quan về ${name}`, named: lowered,
    meaning: "Ý nghĩa khái quát", parts: "Cấu trúc câu", choices: "Khi nào chọn cách nói này?", tip: "Mẹo nhớ",
    patterns: "Các mẫu câu", cases: "Các trường hợp", common: "Thường gặp", lessCommon: "Ít gặp hơn",
    mistakes: "Lưu ý và lỗi thường gặp", rule: "Cần nhớ", wrong: "Chưa đúng", right: "Nên nói",
    comparison: (right: string) => `Phân biệt với ${right}`, difference: "Khác biệt chính",
    characters: "Hán tự trong mục này", charactersBody: "Xem cách viết và cách đọc từng chữ.",
    hanViet: "Hán Việt", strokes: "Số nét", openCharacter: (glyph: string) => `Đọc bài chữ ${glyph}`,
    replay: "Viết lại", noWriting: "Chưa có hoạt họa cho chữ này.", source: "Nguồn hoạt họa",
    related: "Cấu trúc liên quan",
  },
  en: {
    knowledge: "Knowledge", family: "Grammar", eyebrow: "Grammar library", breadcrumb: "Breadcrumb", sections: "Sections",
    overview: "Overview", overviewOf: (name: string) => `Overview of ${name}`, named: (title: string) => title,
    meaning: "What it means", parts: "Sentence pattern", choices: "When to choose it", tip: "Remember",
    patterns: "Patterns", cases: "Cases", common: "Common", lessCommon: "Less common",
    mistakes: "Notes and common mistakes", rule: "Remember", wrong: "Not quite", right: "Say instead",
    comparison: (right: string) => `Compared with ${right}`, difference: "Main difference",
    characters: "Characters in this entry", charactersBody: "See how each character is written and read.",
    hanViet: "Sino-Vietnamese", strokes: "Strokes", openCharacter: (glyph: string) => `Read about ${glyph}`,
    replay: "Write it again", noWriting: "No animation for this character yet.", source: "Animation source",
    related: "Related patterns",
  },
};

export const lessonCopy = (locale: LibraryLocale) => COPY[locale];
