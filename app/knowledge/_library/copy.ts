import type { GRAMMAR_GROUPS } from "@/lib/grammarPage";
import type { LibraryLocale } from "@/lib/knowledgeLibrary";

export type FamilyKey = "vocabulary" | "characters" | "grammar" | "comparisons" | "idioms" | "allusions";

type GrammarGroupKey = typeof GRAMMAR_GROUPS[number]["key"];
type FamilyCopy = { name: string; body: string; cta: string };
type HeadCopy = { eyebrow: string; title: string; body: string };
type LandingCopy = {
  hero: HeadCopy;
  panel: { title: string; body: string; placeholder: string; suggestions: readonly string[] };
  practice: { body: string; cta: string };
};
type FamilyPageCopy = LandingCopy & {
  shortcuts: readonly { by: string; title: string; body: string }[];
  entries: HeadCopy & { first: string; read: (form: string) => string; all: string };
  contrast: HeadCopy & { source: (form: string) => string };
  list: {
    title: string; modes: string; all: string; pages: string;
    count: (total: number) => string;
  };
};

export type LibraryCopy = {
  tabs: { label: string; all: string; soon: string };
  search: string;
  families: Record<FamilyKey, FamilyCopy>;
  practiceTitle: string;
  unavailable: string;
  empty: string;
  breadcrumb: string;
  landing: LandingCopy & { families: HeadCopy };
  characters: FamilyPageCopy & {
    readingQuestion: (glyph: string, readings: readonly string[]) => string;
    lookalikeQuestion: (glyph: string, other: string) => string;
    strokes: (count: number) => string;
  };
  vocabulary: FamilyPageCopy;
  grammar: FamilyPageCopy & {
    groups: HeadCopy & { bodies: Record<GrammarGroupKey, string>; see: (total: number) => string };
    foundations: HeadCopy;
    question: (left: string, right: string) => string;
    modes: { group: string; character: string; foundation: string };
    legend: readonly (readonly [string, string])[];
  };
};

/** Families in the order learners see them. Those without a page have no published entries yet; see `openFamilies`. */
export const FAMILIES: readonly { key: FamilyKey; glyph: string; chinese: string; path?: string }[] = [
  { key: "vocabulary", glyph: "词", chinese: "词汇", path: "/knowledge/vocabulary" },
  { key: "characters", glyph: "字", chinese: "汉字", path: "/knowledge/characters" },
  { key: "grammar", glyph: "法", chinese: "语法", path: "/knowledge/grammar" },
  { key: "comparisons", glyph: "辨", chinese: "辨析" },
  { key: "idioms", glyph: "成", chinese: "成语" },
  { key: "allusions", glyph: "典", chinese: "典故" },
];

const COPY: Record<LibraryLocale, LibraryCopy> = {
  vi: {
    tabs: { label: "Loại kiến thức", all: "Tất cả", soon: "Sắp có" },
    search: "Tìm",
    families: {
      vocabulary: { name: "Từ vựng", body: "Nghĩa, cách đọc, cách dùng, từ thường đi cùng, ví dụ và những điểm dễ nhầm.", cta: "Tra cứu Từ vựng" },
      characters: { name: "Hán tự", body: "Cấu tạo chữ, bộ thủ, cách đọc, cách viết và mối liên hệ với từ vựng.", cta: "Xem Hán tự" },
      grammar: { name: "Ngữ pháp", body: "Cấu trúc, cách dùng, ví dụ và những lỗi người học thường gặp.", cta: "Xem Ngữ pháp" },
      comparisons: { name: "So sánh", body: "Phân biệt những từ và cách diễn đạt gần nghĩa, dễ nhầm trong thực tế.", cta: "Xem So sánh" },
      idioms: { name: "Thành ngữ", body: "Nghĩa, sắc thái, cách dùng và những thành ngữ dễ dùng sai.", cta: "Xem Thành ngữ" },
      allusions: { name: "Điển cố – điển tích", body: "Câu chuyện, nhân vật và nguồn gốc đằng sau một cách nói.", cta: "Xem Điển cố – điển tích" },
    },
    practiceTitle: "Học đến đâu, luyện đến đó.",
    unavailable: "Chưa tải được danh sách. Bạn thử tải lại trang sau ít phút nhé.",
    empty: "Chưa có bài nào ở đây.",
    breadcrumb: "Đường dẫn",
    landing: {
      hero: { eyebrow: "Kiến thức", title: "Tìm đúng điều bạn cần hiểu.", body: "Bắt đầu từ một từ, một chữ Hán hay bất kỳ điều gì bạn đang chưa chắc." },
      panel: { title: "Bạn đang thắc mắc điều gì?", body: "Tìm trong toàn bộ thư viện bằng chữ Hán, pinyin hoặc ý nghĩa.", placeholder: "Nhập chữ Hán, pinyin hoặc ý nghĩa…", suggestions: ["好", "知道", "thích"] },
      families: { eyebrow: "Thư viện YunChinese", title: "Khám phá theo chuyên mục", body: "Chọn chuyên mục phù hợp với nội dung bạn muốn tra cứu hoặc tìm hiểu." },
      practice: { body: "Khi chưa chắc một điểm nào đó, bạn có thể luyện rồi quay lại phần giải thích liên quan.", cta: "Làm bài tập" },
    },
    characters: {
      hero: { eyebrow: "Thư viện Hán tự", title: "Hiểu một chữ từ hình, âm và nghĩa.", body: "Cấu tạo chữ, bộ thủ, cách đọc, cách viết và mối liên hệ với từ vựng." },
      panel: { title: "Bạn nhớ gì về chữ này?", body: "Nhớ được phần nào thì tra từ phần đó.", placeholder: "Nhập chữ, pinyin hoặc ý nghĩa…", suggestions: ["好", "tian", "bầu trời"] },
      shortcuts: [
        { by: "pinyin", title: "Âm đọc", body: "Tra theo pinyin" },
        { by: "radical", title: "Hình chữ", body: "Tra theo bộ thủ" },
        { by: "strokes", title: "Số nét", body: "Đếm nét rồi tra" },
      ],
      entries: { eyebrow: "Trong thư viện", title: "Khám phá những chữ Hán nổi bật", body: "Tìm hiểu nguồn gốc, cấu tạo và sự phát triển ý nghĩa của từng chữ Hán.", first: "Mới thêm", read: (form) => `Đọc chữ ${form}`, all: "Xem tất cả Hán tự" },
      contrast: { eyebrow: "Dễ nhầm", title: "Nhìn giống, đọc giống, nhưng khác ở đâu?", body: "Những chỗ hay lẫn, dựa trên các bài trong thư viện.", source: (form) => `Đọc bài ${form}` },
      readingQuestion: (glyph, readings) => `${glyph} đọc là ${readings.join(" hay ")}?`,
      lookalikeQuestion: (glyph, other) => `${glyph} hay ${other}?`,
      strokes: (count) => `${count} nét`,
      list: { title: "Tìm chữ theo cách bạn nhớ.", modes: "Cách xem", all: "Tất cả", pages: "Chia trang", count: (total) => `${total.toLocaleString("vi-VN")} chữ` },
      practice: { body: "Luyện âm đọc và những chữ dễ nhầm. Trả lời xong là có giải thích ngay.", cta: "Luyện Hán tự" },
    },
    vocabulary: {
      hero: { eyebrow: "Thư viện từ vựng", title: "Biết nghĩa rồi, dùng sao cho đúng?", body: "Nghĩa, cách đọc, cách dùng, từ thường đi cùng, ví dụ và những điểm dễ nhầm." },
      panel: { title: "Bạn đang gặp từ nào?", body: "Gõ chữ Hán, pinyin, hoặc điều bạn muốn nói bằng tiếng Việt.", placeholder: "Nhập từ, pinyin hoặc ý nghĩa…", suggestions: ["喜欢", "zhidao", "cốc"] },
      shortcuts: [
        { by: "pinyin", title: "Chữ cái", body: "Xem từ theo A đến Z" },
        { by: "pos", title: "Từ loại", body: "Động từ, danh từ, lượng từ…" },
      ],
      entries: { eyebrow: "Trong thư viện", title: "Khám phá những mục từ nổi bật", body: "Tìm hiểu từng mục từ, từ sắc thái ý nghĩa đến ngữ cảnh sử dụng và các từ liên quan.", first: "Bắt đầu từ đây", read: (form) => `Đọc từ ${form}`, all: "Xem tất cả từ vựng" },
      contrast: { eyebrow: "Dễ nhầm", title: "Cùng dịch là “thích”, chọn từ nào?", body: "Lấy từ phần Phân biệt từ trong bài 喜欢.", source: (form) => `Đọc bài ${form}` },
      list: { title: "Xem từ theo cách bạn cần.", modes: "Cách xem", all: "Tất cả", pages: "Chia trang", count: (total) => `${total.toLocaleString("vi-VN")} từ` },
      practice: { body: "Luyện nghĩa trong câu, chọn từ theo ngữ cảnh và những lỗi hay gặp.", cta: "Luyện từ vựng" },
    },
    grammar: {
      hero: { eyebrow: "Thư viện ngữ pháp", title: "Muốn nói ý này, dùng cấu trúc nào?", body: "Cấu trúc, cách dùng, ví dụ và những lỗi người học thường gặp." },
      panel: { title: "Bạn đang gặp cấu trúc nào?", body: "Gõ chữ Hán, pinyin, hoặc điều bạn muốn nói bằng tiếng Việt.", placeholder: "Nhập chữ Hán, pinyin hoặc ý nghĩa…", suggestions: ["把", "suiran", "so sánh", "nếu"] },
      shortcuts: [
        { by: "group", title: "Ý muốn nói", body: "Chọn theo nhóm" },
        { by: "character", title: "Chữ trong câu", body: "把, 就, 得, 了…" },
      ],
      groups: {
        eyebrow: "Tra theo ý", title: "Bạn muốn nói điều gì?", body: "Mỗi nhóm gom những cấu trúc cùng diễn đạt một loại ý.",
        see: (total) => `Xem ${total} cấu trúc`,
        bodies: {
          sentence_parts: "Chủ ngữ, định ngữ, trạng ngữ và chữ 的, 地, 得",
          sentence_types: "Câu chữ 把, câu bị động, câu nhờ ai làm gì",
          asking_negating: "Hỏi, nói không, nhờ vả, khuyên ngăn, khen chê",
          time: "Đã, đang, sắp xảy ra và kéo dài bao lâu",
          place_result: "Ở đâu, đi hướng nào, làm xong ra sao",
          quantity: "Đếm, ước chừng và chọn lượng từ",
          degree: "Hơn, kém, bằng nhau và mức độ cao",
          possibility: "Có thể, muốn, phải, có lẽ",
          people_basis: "Với ai, cho ai, đối với ai, dựa vào đâu",
          linking: "Nếu thì, tuy nhưng, vì nên, không những mà còn",
          opinion: "Theo tôi, nói cách khác, tóm lại",
          fixed: "Khuôn có sẵn, chỉ cần thay từ vào",
          paragraph: "Sắp xếp ý và nối các câu thành đoạn",
        },
      },
      entries: { eyebrow: "Trong thư viện", title: "Khám phá những cấu trúc nổi bật", body: "Từ công thức, cách dùng đến ví dụ và những lỗi thường gặp.", first: "Mới thêm", read: (form) => `Đọc bài ${form}`, all: "Xem tất cả cấu trúc" },
      contrast: { eyebrow: "Dễ nhầm", title: "Gần giống nhau, chọn cấu trúc nào?", body: "Những chỗ hay lẫn, lấy từ các bài trong thư viện.", source: (form) => `Đọc bài ${form}` },
      question: (left, right) => `Dùng ${left} hay ${right}?`,
      foundations: { eyebrow: "Kiến thức nền", title: "Chủ ngữ, bổ ngữ là gì?", body: "Những khái niệm hay xuất hiện trong các bài ngữ pháp, giải thích ngắn gọn." },
      modes: { group: "Ý muốn nói", character: "Chữ trong câu", foundation: "Kiến thức nền" },
      legend: [["S", "chủ ngữ"], ["V", "động từ"], ["O", "tân ngữ"]],
      list: { title: "Tìm cấu trúc theo cách bạn cần.", modes: "Cách xem", all: "Tất cả", pages: "Chia trang", count: (total) => `${total.toLocaleString("vi-VN")} mục` },
      practice: { body: "Khi chưa chắc một điểm nào đó, bạn có thể luyện rồi quay lại phần giải thích liên quan.", cta: "Làm bài tập" },
    },
  },
  en: {
    tabs: { label: "Kinds of knowledge", all: "All", soon: "Coming soon" },
    search: "Search",
    families: {
      vocabulary: { name: "Vocabulary", body: "Meaning, pronunciation, usage, common word partners, examples, and easy mix-ups.", cta: "Look up Vocabulary" },
      characters: { name: "Characters", body: "Structure, radicals, readings, writing, and the words each character builds.", cta: "Browse Characters" },
      grammar: { name: "Grammar", body: "Patterns, usage, examples, and the mistakes learners often make.", cta: "Browse Grammar" },
      comparisons: { name: "Comparisons", body: "Tell apart words and expressions that are close in meaning.", cta: "Browse Comparisons" },
      idioms: { name: "Idioms", body: "Meaning, tone, usage, and the idioms that are easy to misuse.", cta: "Browse Idioms" },
      allusions: { name: "Stories & allusions", body: "The story, people, and origin behind an expression.", cta: "Browse Stories" },
    },
    practiceTitle: "Practise what you have just learned.",
    unavailable: "The list could not be loaded. Please reload the page in a few minutes.",
    empty: "Nothing here yet.",
    breadcrumb: "Breadcrumb",
    landing: {
      hero: { eyebrow: "Knowledge", title: "Find exactly what you need to understand.", body: "Start with a word, a character, or anything you are not quite sure about." },
      panel: { title: "What are you wondering about?", body: "Search the whole library by Chinese characters, pinyin, or meaning.", placeholder: "Enter characters, pinyin, or meaning…", suggestions: ["好", "知道", "like"] },
      families: { eyebrow: "The YunChinese library", title: "Browse by category", body: "Choose the category that fits what you want to look up or explore." },
      practice: { body: "When something is unclear, practise it, then go back to the explanation.", cta: "Start practising" },
    },
    characters: {
      hero: { eyebrow: "Character library", title: "Know a character by shape, sound, and meaning.", body: "Structure, radicals, readings, writing, and the words each character builds." },
      panel: { title: "What do you remember about it?", body: "Look it up from whichever part you know.", placeholder: "Enter a character, pinyin, or meaning…", suggestions: ["好", "tian", "sky"] },
      shortcuts: [
        { by: "pinyin", title: "Sound", body: "Browse by pinyin" },
        { by: "radical", title: "Shape", body: "Browse by radical" },
        { by: "strokes", title: "Strokes", body: "Count, then look up" },
      ],
      entries: { eyebrow: "In the library", title: "Explore featured characters", body: "Learn where each character comes from, how it is built, and how its meanings developed.", first: "Just added", read: (form) => `Read about ${form}`, all: "See all characters" },
      contrast: { eyebrow: "Easy to mix up", title: "They look or sound alike. What is different?", body: "Common mix-ups, taken from the lessons in the library.", source: (form) => `Read about ${form}` },
      readingQuestion: (glyph, readings) => `Is ${glyph} read ${readings.join(" or ")}?`,
      lookalikeQuestion: (glyph, other) => `${glyph} or ${other}?`,
      strokes: (count) => count === 1 ? "1 stroke" : `${count} strokes`,
      list: { title: "Find a character by what you remember.", modes: "Browse by", all: "All", pages: "Pages", count: (total) => total === 1 ? "1 character" : `${total.toLocaleString("en-US")} characters` },
      practice: { body: "Practise readings and look-alike characters. You get an explanation after each answer.", cta: "Practise characters" },
    },
    vocabulary: {
      hero: { eyebrow: "Vocabulary library", title: "You know the meaning. How do you use it?", body: "Meaning, pronunciation, usage, common word partners, examples, and easy mix-ups." },
      panel: { title: "Which word did you come across?", body: "Type characters, pinyin, or what you want to say in English.", placeholder: "Enter a word, pinyin, or meaning…", suggestions: ["喜欢", "zhidao", "cup"] },
      shortcuts: [
        { by: "pinyin", title: "Letter", body: "Browse words from A to Z" },
        { by: "pos", title: "Part of speech", body: "Verbs, nouns, measure words…" },
      ],
      entries: { eyebrow: "In the library", title: "Explore featured words", body: "Look into each word, from shades of meaning to contexts of use and related words.", first: "Start here", read: (form) => `Read about ${form}`, all: "See all words" },
      contrast: { eyebrow: "Easy to mix up", title: "Both can mean “like”. Which one fits?", body: "Taken from the word comparison in the 喜欢 entry.", source: (form) => `Read about ${form}` },
      list: { title: "Browse words the way you need.", modes: "Browse by", all: "All", pages: "Pages", count: (total) => total === 1 ? "1 word" : `${total.toLocaleString("en-US")} words` },
      practice: { body: "Practise meaning in sentences, choosing words in context, and common mistakes.", cta: "Practise vocabulary" },
    },
    grammar: {
      hero: { eyebrow: "Grammar library", title: "You know what to say. Which pattern says it?", body: "Patterns, usage, examples, and the mistakes learners often make." },
      panel: { title: "Which pattern did you come across?", body: "Type characters, pinyin, or what you want to say in English.", placeholder: "Enter characters, pinyin, or meaning…", suggestions: ["把", "suiran", "comparison", "if"] },
      shortcuts: [
        { by: "group", title: "What you want to say", body: "Browse by group" },
        { by: "character", title: "A character you saw", body: "把, 就, 得, 了…" },
      ],
      groups: {
        eyebrow: "Browse by idea", title: "What do you want to say?", body: "Each group holds the patterns that express one kind of idea.",
        see: (total) => total === 1 ? "See 1 pattern" : `See ${total} patterns`,
        bodies: {
          sentence_parts: "Subjects, modifiers, and 的, 地, 得",
          sentence_types: "把 sentences, passives, asking someone to act",
          asking_negating: "Questions, saying no, requests, advice, praise",
          time: "Done, under way, about to happen, and for how long",
          place_result: "Where, which way, and how it turned out",
          quantity: "Counting, estimating, and measure words",
          degree: "More, less, the same, and very",
          possibility: "Can, want, must, perhaps",
          people_basis: "With whom, for whom, towards whom, based on what",
          linking: "If, although, because, not only but also",
          opinion: "In my view, in other words, all in all",
          fixed: "Ready-made frames to fill with your own words",
          paragraph: "Ordering ideas and joining sentences",
        },
      },
      entries: { eyebrow: "In the library", title: "Explore featured patterns", body: "From the pattern and its use to examples and common mistakes.", first: "Just added", read: (form) => `Read about ${form}`, all: "See all patterns" },
      contrast: { eyebrow: "Easy to mix up", title: "They are close. Which pattern fits?", body: "Common mix-ups, taken from the lessons in the library.", source: (form) => `Read about ${form}` },
      question: (left, right) => `${left} or ${right}?`,
      foundations: { eyebrow: "The basics", title: "What is a subject or a complement?", body: "Ideas that keep coming up in the grammar pages, explained briefly." },
      modes: { group: "What you want to say", character: "Characters", foundation: "The basics" },
      legend: [["S", "subject"], ["V", "verb"], ["O", "object"]],
      list: { title: "Find a pattern the way you need.", modes: "Browse by", all: "All", pages: "Pages", count: (total) => total === 1 ? "1 entry" : `${total.toLocaleString("en-US")} entries` },
      practice: { body: "When something is unclear, practise it, then go back to the explanation.", cta: "Start practising" },
    },
  },
};

export const libraryCopy = (locale: LibraryLocale): LibraryCopy => COPY[locale];
