export type Localized = Readonly<{ vi: string; en: string }>;
export type ExerciseSkill = "meaning" | "context" | "structure" | "sound" | "form";
export type ExerciseTarget = Readonly<{
  family: "vocabulary" | "character";
  text: string;
  pinyin: string;
  /** Permanent identifier used in the lesson's address: a Vocabulary public id or a character key. */
  id: string;
  /** Permanent identifier of the exact sense practised. */
  sense?: string;
}>;
export type Exercise = Readonly<{
  /** Never reused: learners' results and error reports refer to it. */
  id: string;
  /** Raised whenever the question, an option or the answer changes. */
  revision: number;
  skill: ExerciseSkill;
  target: ExerciseTarget;
  prompt: Localized;
  /** "___" is the blank to fill; [brackets] mark the word being asked about. */
  sentence?: string;
  answer: string | Localized;
  others: readonly (string | Localized)[];
  note: Localized;
  pinyin?: string;
  meaning?: Localized;
}>;

const vocabulary = (text: string, pinyin: string, id: string, sense: string): ExerciseTarget =>
  ({ family: "vocabulary", text, pinyin, id: `vocab_${id}`, sense: `ri_${sense}` });
const character = (text: string, pinyin: string, id: string): ExerciseTarget =>
  ({ family: "character", text, pinyin, id: `character_${id}` });

const DONG = "436bbcb81700cc3671f8b4205ec17fc9fc8dedda1fc400dd092bbb346e0c7155";
const ZHIDAO = "205a4c60551dfee98a0653febccd13458ba0bd635927be3f75e5c67533b19324";
const XIHUAN = "dc7f51c42f815b0f44e1f1edee912fd823a93637c7dd4a733a5b9b34fc40059e";
const AI = "2ca7e90e8502c6606f8a9b757eca485cfe8e4777be67b4e5a80456044ae57072";
const BAN = "65d8beaa208fd35a51204675fa4f8a3d3661b0f5486af747c23441517a314c74";

const T = {
  dong: vocabulary("懂", "dǒng", DONG, "c733a998705d1faaf8b5604c7e6213a06a1bf3e25d4df05eaf81a9fbae4e2f8a"),
  zhidao: vocabulary("知道", "zhīdào", ZHIDAO, "0ce53377db69d5f77ab215e8705a3956c42babadcaf173630caf080ecb569430"),
  xihuanLike: vocabulary("喜欢", "xǐhuan", XIHUAN, "d6651ce6db07a992fc1963960e2815487288a08f0188243c0b0c95b000de31d5"),
  xihuanTend: vocabulary("喜欢", "xǐhuan", XIHUAN, "5343a710d3b9d8bfc166074ee756414f0611ce7825b92c46e9eed4bd15ae9494"),
  aiLike: vocabulary("爱", "ài", AI, "704731886e09d8353c42d18456c3c2ed482a5948af4559bd2e12adf500c30f74"),
  aiTend: vocabulary("爱", "ài", AI, "8bc2499d8a47a240f015b4593fdbd72cf20dd3b2b3565fe977e9e1a9f9f6bd6a"),
  baiMany: vocabulary("百", "bǎi", "ab1c6b6fe1e173043dd705313afb54baa61d6ab9e5ba2d7da5c9039ea42c5979", "70ddc61a310e337a579095b537b37770a5a668f42fb58157411fb3e09789ebf3"),
  banHalf: vocabulary("半", "bàn", BAN, "63bff99c191012f5ec3b9abd3d2cb62ccb7dccf98f0da0a37b530534facf69c1"),
  banLittle: vocabulary("半", "bàn", BAN, "91f24679c4e2166015af3c0641b2f2604277378555a89e0555f3d9c3dabd2d84"),
  baGuess: vocabulary("吧", "ba", "09b76b4db6bddc80028a668771176dc0e5e5ffffae80205973f14891891b70df", "18a402a68eeb9480612b8bc2eb38261475d3bb31ee84d4667ccdfaca25ce1026"),
  benOriginally: vocabulary("本", "běn", "90a830a51110e76de0e5f249330b74189e3988f621678277565e70e009377259", "422f8b82b4d28524dd45e41c6664996a98bbb5fbb680668b4e9d67672368985d"),
  baitian: vocabulary("白天", "báitiān", "1c215f6d740e6cad02da80c3b74226a30af9e255d6c8bbd12d0d493900b918af", "1f7456343e8526d2f32d18e2296625079ff8b411a6dcc5e313e8a2f74832b215"),
  beizi: vocabulary("杯子", "bēizi", "bfcbe6c85a9b1a3b5541d8d1ee5c319e3d9aadf63c8ee161db2dd8760692f968", "cee885163ca63a58c242e0fcc5f76df61b1d26159e21637773ca382341072200"),
  baozi: vocabulary("包子", "bāozi", "c350bf9881c9b8d992d98d6685d589a69798c9ef0742b0d06a68edd84caacf85", "eb0d69730eca2c946cf7b00389bee961facb8f36a6525a3593eff0a72bc8f4ef"),
  eight: vocabulary("八", "bā", "356bd3cdd3d0a8d5902a9bfb19174a662c25658dbd55a5bdd23494e21318dad4", "ec7565d113fa8c468cf5dbe16db904429784816af5f6dddf81e40cd47d6e843d"),
  qing: character("清", "qīng", "540fe6c9-3a79-4362-8ca7-6b10aa6ed6a1"),
  zi: character("子", "zǐ", "dd9e3198-8e66-4856-8d3b-f44b0b8c8421"),
  xue: character("学", "xué", "49e3e6cd-06e6-4ee4-84e9-1b2094f2f1c9"),
  sheng: character("生", "shēng", "e8715810-8fa8-425f-b2c7-66841aa8ac10"),
  tian: character("天", "tiān", "65f77de1-976c-4958-b813-c6f321f1b5be"),
} as const;

const senseOf = (word: string): Localized => ({ vi: `Trong câu này, ${word} có nghĩa là gì?`, en: `What does ${word} mean in this sentence?` });
const howToRead = (word: string): Localized => ({ vi: `${word} đọc thế nào?`, en: `How is ${word} read?` });
const FILL_WORD: Localized = { vi: "Chọn từ phù hợp với chỗ trống.", en: "Choose the word that fits the blank." };
const FILL_CHARACTER: Localized = { vi: "Chọn chữ đúng cho chỗ trống.", en: "Choose the correct character for the blank." };

/** Questions approved by the owner on 2026-12-23. */
export const EXERCISES: readonly Exercise[] = [
  // Meaning in a sentence
  { id: "bt-001", revision: 1, skill: "meaning", target: T.xihuanTend, prompt: senseOf("喜欢"),
    sentence: "这孩子一累就[喜欢]哭。",
    answer: { vi: "hay (làm việc gì đó)", en: "to tend to (do something)" },
    others: [{ vi: "thích", en: "to like" }, { vi: "vui mừng", en: "happy" }],
    note: { vi: "Câu nói về một hành vi hay lặp lại, không phải sở thích.", en: "The sentence describes a behaviour that keeps happening, not something the child enjoys." },
    pinyin: "Zhè háizi yí lèi jiù xǐhuan kū.",
    meaning: { vi: "Đứa bé này cứ mệt là lại hay khóc.", en: "This child tends to cry whenever they are tired." } },
  { id: "bt-002", revision: 1, skill: "meaning", target: T.aiTend, prompt: senseOf("爱"),
    sentence: "这种锅不擦干就[爱]生锈。",
    answer: { vi: "dễ (xảy ra điều gì)", en: "to be prone to (something happening)" },
    others: [{ vi: "yêu thương", en: "to love" }, { vi: "quý trọng", en: "to treasure" }],
    note: { vi: "爱 đứng trước một thay đổi không mong muốn thì có nghĩa là dễ xảy ra.", en: "Before an unwanted change, 爱 means that the change happens easily." },
    pinyin: "Zhè zhǒng guō bù cāgān jiù ài shēngxiù.",
    meaning: { vi: "Loại nồi này không lau khô thì dễ bị gỉ.", en: "This kind of pot rusts easily if you don’t wipe it dry." } },
  { id: "bt-003", revision: 1, skill: "meaning", target: T.baiMany,
    prompt: { vi: "Trong câu này, 百 cho biết điều gì?", en: "What does 百 tell you in this sentence?" },
    sentence: "公园里[百]花齐放，来看花的人很多。",
    answer: { vi: "Có rất nhiều loài hoa", en: "There are many kinds of flowers" },
    others: [{ vi: "Có đúng 100 bông hoa", en: "There are exactly 100 flowers" }, { vi: "Có 100 người đến xem hoa", en: "100 people came to see the flowers" }],
    note: { vi: "Trong cách nói cố định như 百花齐放, 百 có nghĩa là nhiều, đủ loại.", en: "In set phrases such as 百花齐放, 百 means many or all kinds of." },
    pinyin: "Gōngyuán lǐ bǎi huā qí fàng, lái kàn huā de rén hěn duō.",
    meaning: { vi: "Trong công viên muôn hoa đua nở, rất nhiều người đến ngắm hoa.", en: "All kinds of flowers are in bloom in the park, and many people have come to see them." } },
  { id: "bt-004", revision: 1, skill: "meaning", target: T.banLittle,
    prompt: { vi: "Câu này có nghĩa là gì?", en: "What does this sentence mean?" },
    sentence: "他连[半]句感谢的话都没说。",
    answer: { vi: "Anh ấy không nói lấy nửa lời cảm ơn.", en: "He didn’t say a single word of thanks." },
    others: [{ vi: "Anh ấy mới nói được một nửa lời cảm ơn.", en: "He only got halfway through saying thanks." }, { vi: "Anh ấy cảm ơn rất ngắn gọn.", en: "He thanked them very briefly." }],
    note: { vi: "连半……都没…… nhấn mạnh là hoàn toàn không có. 半 ở đây không chỉ đúng một phần hai.", en: "连半……都没…… stresses that there was none at all. Here 半 does not mean exactly one half." },
    pinyin: "Tā lián bàn jù gǎnxiè de huà dōu méi shuō." },
  { id: "bt-005", revision: 1, skill: "meaning", target: T.baGuess,
    prompt: { vi: "Người nói dùng 吧 để làm gì?", en: "Why does the speaker use 吧?" },
    sentence: "你是越南人[吧]？",
    answer: { vi: "Đoán và muốn người nghe xác nhận", en: "To make a guess and have the listener confirm it" },
    others: [{ vi: "Rủ người nghe cùng làm một việc", en: "To invite the listener to do something together" }, { vi: "Miễn cưỡng đồng ý", en: "To agree reluctantly" }],
    note: { vi: "吧 ở cuối câu nêu phỏng đoán cho thấy người nói chưa chắc chắn hoàn toàn.", en: "At the end of a guess, 吧 shows that the speaker is not completely sure." },
    pinyin: "Nǐ shì Yuènán rén ba?",
    meaning: { vi: "Bạn là người Việt Nam đúng không?", en: "You’re Vietnamese, right?" } },
  { id: "bt-006", revision: 1, skill: "meaning", target: T.benOriginally, prompt: senseOf("本"),
    sentence: "我[本]想给你打电话，后来忘了。",
    answer: { vi: "vốn, ban đầu", en: "originally" },
    others: [{ vi: "quyển, cuốn", en: "a measure word for books" }, { vi: "của mình", en: "one’s own" }],
    note: { vi: "本 đứng trước động từ, cho biết ý định ban đầu. Vế sau cho biết thực tế đã khác.", en: "Before a verb, 本 gives the original intention. The second half shows that things turned out differently." },
    pinyin: "Wǒ běn xiǎng gěi nǐ dǎ diànhuà, hòulái wàng le.",
    meaning: { vi: "Tôi vốn định gọi cho bạn, sau đó lại quên mất.", en: "I originally meant to call you, but then I forgot." } },

  // The right word for the context
  { id: "bt-007", revision: 1, skill: "context", target: T.zhidao, prompt: FILL_WORD,
    sentence: "你___他的电话号码吗？", answer: "知道", others: ["懂", "认识"],
    note: { vi: "Số điện thoại là một thông tin cụ thể nên dùng 知道. 懂 nói về việc hiểu nội dung. 认识 nói về việc quen biết hoặc nhận ra.", en: "A phone number is a specific piece of information, so use 知道. 懂 is about understanding content. 认识 is about being acquainted with or recognising." },
    pinyin: "Nǐ zhīdào tā de diànhuà hàomǎ ma?",
    meaning: { vi: "Bạn có biết số điện thoại của anh ấy không?", en: "Do you know his phone number?" } },
  { id: "bt-008", revision: 1, skill: "context", target: T.dong, prompt: FILL_WORD,
    sentence: "她___法语，可以帮我们翻译。", answer: "懂", others: ["知道", "认识"],
    note: { vi: "Nói về việc hiểu một ngôn ngữ thì dùng 懂. Không nói 知道法语 hay 认识法语 với ý này.", en: "Use 懂 for understanding a language. 知道法语 and 认识法语 are not used in this sense." },
    pinyin: "Tā dǒng Fǎyǔ, kěyǐ bāng wǒmen fānyì.",
    meaning: { vi: "Cô ấy biết tiếng Pháp, có thể dịch giúp chúng ta.", en: "She understands French and can translate for us." } },
  { id: "bt-009", revision: 1, skill: "context", target: T.zhidao, prompt: FILL_WORD,
    sentence: "我___那位老师，我们是多年的朋友。", answer: "认识", others: ["知道", "懂"],
    note: { vi: "Vế sau cho biết hai người là bạn lâu năm, tức là có quen nhau, nên dùng 认识. 知道 chỉ cho biết từng nghe nói đến người đó.", en: "The second half says they are old friends, so they know each other personally: use 认识. 知道 only means having heard of the person." },
    pinyin: "Wǒ rènshi nà wèi lǎoshī, wǒmen shì duō nián de péngyou.",
    meaning: { vi: "Tôi quen thầy giáo ấy, chúng tôi là bạn nhiều năm rồi.", en: "I know that teacher; we have been friends for many years." } },
  { id: "bt-010", revision: 1, skill: "context", target: T.xihuanLike, prompt: FILL_WORD,
    sentence: "他___安静，周末常常一个人在家看书。", answer: "喜欢", others: ["爱好", "知道"],
    note: { vi: "安静 là một trạng thái nên dùng 喜欢. 爱好 thường đi với hoạt động hoặc lĩnh vực, như 爱好文学.", en: "安静 is a state, so use 喜欢. 爱好 usually goes with an activity or a field, as in 爱好文学." },
    pinyin: "Tā xǐhuan ānjìng, zhōumò chángcháng yí ge rén zài jiā kàn shū.",
    meaning: { vi: "Anh ấy thích yên tĩnh, cuối tuần thường ở nhà đọc sách một mình.", en: "He likes peace and quiet, and often reads at home alone at weekends." } },
  { id: "bt-011", revision: 1, skill: "context", target: T.baitian, prompt: FILL_WORD,
    sentence: "他上夜班，所以___在家睡觉。", answer: "白天", others: ["半夜", "晚上"],
    note: { vi: "Anh ấy làm ca đêm nên ngủ vào ban ngày.", en: "He works nights, so he sleeps during the day." },
    pinyin: "Tā shàng yèbān, suǒyǐ báitiān zài jiā shuìjiào.",
    meaning: { vi: "Anh ấy làm ca đêm nên ban ngày ngủ ở nhà.", en: "He works the night shift, so he sleeps at home during the day." } },
  { id: "bt-012", revision: 1, skill: "context", target: T.beizi, prompt: FILL_WORD,
    sentence: "桌上有三个___，都是空的。", answer: "杯子", others: ["杯", "杯水"],
    note: { vi: "Sau 三个 cần một danh từ chỉ cái cốc, đó là 杯子. 杯 trong 一杯水 là lượng từ, chỉ lượng nước.", en: "After 三个 you need a noun for the object, which is 杯子. In 一杯水, 杯 is a measure word for the amount of water." },
    pinyin: "Zhuō shàng yǒu sān ge bēizi, dōu shì kōng de.",
    meaning: { vi: "Trên bàn có ba cái cốc, đều là cốc không.", en: "There are three cups on the table, all empty." } },

  // Structures, measure words and common mistakes
  { id: "bt-013", revision: 1, skill: "structure", target: T.dong,
    prompt: { vi: "Bạn muốn nói “Tôi nghe không hiểu”. Câu nào đúng?", en: "You want to say “I can’t understand what I’m hearing”. Which sentence is correct?" },
    answer: "我听不懂。", others: ["我听得不懂。", "我不听懂。"],
    note: { vi: "Muốn nói không thể hiểu qua việc nghe, đặt 不 vào giữa 听 và 懂.", en: "To say that you cannot understand by listening, put 不 between 听 and 懂." },
    pinyin: "Wǒ tīng bù dǒng." },
  { id: "bt-014", revision: 1, skill: "structure", target: T.baozi,
    prompt: { vi: "Chọn lượng từ phù hợp với chỗ trống.", en: "Choose the measure word that fits the blank." },
    sentence: "店里刚蒸好一___包子，一共十个。", answer: "笼", others: ["个", "本"],
    note: { vi: "Có mười cái nên không thể là 一个. 笼 dùng để đếm cả xửng bánh. 本 dùng cho sách vở.", en: "There are ten buns, so it cannot be 一个. 笼 counts a whole steamer of buns. 本 is for books." },
    pinyin: "Diàn lǐ gāng zhēng hǎo yì lóng bāozi, yígòng shí ge.",
    meaning: { vi: "Quán vừa hấp xong một xửng bánh bao, tổng cộng mười cái.", en: "The shop has just steamed a basket of buns, ten in total." } },
  { id: "bt-015", revision: 1, skill: "structure", target: T.zhidao,
    prompt: { vi: "Bạn muốn nói “Tôi không biết cuộc họp bắt đầu lúc nào”. Câu nào đúng?", en: "You want to say “I don’t know when the meeting starts”. Which sentence is correct?" },
    answer: "我不知道会议什么时候开始。", others: ["我没知道会议什么时候开始。", "我知道不会议什么时候开始。"],
    note: { vi: "Khi nói không biết một thông tin, dùng 不知道, không dùng 没知道. 不 đứng trước 知道.", en: "For not knowing a piece of information, use 不知道, not 没知道. 不 comes before 知道." },
    pinyin: "Wǒ bù zhīdào huìyì shénme shíhou kāishǐ." },
  { id: "bt-016", revision: 1, skill: "structure", target: T.zhidao,
    prompt: { vi: "Bạn muốn nhờ người khác đi tìm hiểu tình hình. Câu nào đúng?", en: "You want to ask someone to go and find out about the situation. Which sentence is correct?" },
    answer: "请你去了解一下情况。", others: ["请你去知道一下情况。", "请你去懂一下情况。"],
    note: { vi: "了解一下 dùng cho việc chủ động tìm hiểu. 知道 và 懂 chỉ kết quả đã biết, đã hiểu, nên không dùng như vậy.", en: "了解一下 is for actively finding out. 知道 and 懂 describe the result, already knowing or understanding, so they are not used this way." },
    pinyin: "Qǐng nǐ qù liǎojiě yíxià qíngkuàng." },
  { id: "bt-017", revision: 1, skill: "structure", target: T.banHalf,
    prompt: { vi: "“Hai tiếng rưỡi” nói thế nào?", en: "How do you say “two and a half hours”?" },
    answer: "两个半小时", others: ["两半个小时", "半两个小时"],
    note: { vi: "Khi có số nguyên cộng thêm một nửa, 半 đứng ngay sau lượng từ 个.", en: "For a whole number plus a half, 半 comes right after the measure word 个." },
    pinyin: "liǎng ge bàn xiǎoshí" },
  { id: "bt-018", revision: 1, skill: "structure", target: T.aiLike,
    prompt: { vi: "Bạn đã khuyên nhưng người kia không để ý. Câu nào có nghĩa “Muốn nghe thì nghe, không thì thôi”?", en: "You gave advice, but the other person ignored it. Which sentence means “Listen or don’t, it’s up to you”?" },
    answer: "爱听不听。", others: ["不爱听。", "爱不听。"],
    note: { vi: "Cấu trúc 爱……不…… lặp lại cùng một động từ và thường tỏ ý không hài lòng. 不爱听 có nghĩa là không thích nghe.", en: "爱……不…… repeats the same verb and usually shows annoyance. 不爱听 means not liking to hear something." },
    pinyin: "Ài tīng bù tīng." },

  // Pronunciation
  { id: "bt-019", revision: 1, skill: "sound", target: T.baozi, prompt: howToRead("包子"),
    answer: "bāozi", others: ["bāozǐ", "báozi"],
    note: { vi: "子 ở đây là hậu tố nên đọc thanh nhẹ. 包 đọc thanh 1.", en: "Here 子 is a suffix, so it takes the neutral tone. 包 is first tone." },
    meaning: { vi: "bánh bao", en: "steamed bun" } },
  { id: "bt-020", revision: 1, skill: "sound", target: T.zi,
    prompt: { vi: "莲子 (hạt sen) đọc thế nào?", en: "How is 莲子 (lotus seed) read?" },
    answer: "liánzǐ", others: ["liánzi", "liànzi"],
    note: { vi: "子 trong 莲子 có nghĩa là hạt nên đọc zǐ, không đọc thanh nhẹ. liánzi là 帘子 (tấm rèm), liànzi là 链子 (sợi dây xích).", en: "In 莲子, 子 means seed, so it is read zǐ, not with the neutral tone. liánzi is 帘子 (curtain) and liànzi is 链子 (chain)." } },
  { id: "bt-021", revision: 1, skill: "sound", target: T.zhidao, prompt: howToRead("知道"),
    answer: "zhīdào", others: ["zhídào", "chídào"],
    note: { vi: "知 trong 知道 đọc thanh 1. zhídào là 直到 (mãi đến khi), chídào là 迟到 (đến muộn).", en: "In 知道, 知 is first tone. zhídào is 直到 (until) and chídào is 迟到 (to be late)." },
    meaning: { vi: "biết", en: "to know" } },
  { id: "bt-022", revision: 1, skill: "sound", target: T.qing, prompt: howToRead("清楚"),
    answer: "qīngchu", others: ["qǐngchu", "qíngchu"],
    note: { vi: "清 đọc thanh 1. qǐng là cách đọc của 请, qíng là cách đọc của 情 và 晴.", en: "清 is first tone. qǐng is how 请 is read; qíng is how 情 and 晴 are read." },
    meaning: { vi: "rõ ràng", en: "clear" } },
  { id: "bt-023", revision: 1, skill: "sound", target: T.baitian, prompt: howToRead("白天"),
    answer: "báitiān", others: ["bǎitiān", "bàitiān"],
    note: { vi: "白 đọc thanh 2. bǎi là cách đọc của 百 (một trăm).", en: "白 is second tone. bǎi is how 百 (hundred) is read." },
    meaning: { vi: "ban ngày", en: "daytime" } },
  { id: "bt-024", revision: 1, skill: "sound", target: T.eight,
    prompt: { vi: "Chữ nào đọc là bā?", en: "Which character is read bā?" },
    answer: "八", others: ["爸", "把"],
    note: { vi: "八 đọc thanh 1. 爸 đọc là bà, 把 thường đọc là bǎ.", en: "八 is first tone. 爸 is read bà, and 把 is usually read bǎ." },
    meaning: { vi: "số tám", en: "eight" } },

  // Look-alike characters
  { id: "bt-025", revision: 1, skill: "form", target: T.tian, prompt: FILL_CHARACTER,
    sentence: "今天___气很好。", answer: "天", others: ["夫", "无"],
    note: { vi: "天气 là thời tiết. 夫 có nét phẩy nhô lên khỏi nét ngang trên. 无 có nét cuối là nét sổ cong móc.", en: "天气 means weather. In 夫, the left-falling stroke rises above the top horizontal. 无 ends with a curved hook." },
    pinyin: "Jīntiān tiānqì hěn hǎo.",
    meaning: { vi: "Hôm nay thời tiết rất đẹp.", en: "The weather is lovely today." } },
  { id: "bt-026", revision: 1, skill: "form", target: T.tian,
    prompt: { vi: "Chữ nào có nét phẩy nhô lên khỏi nét ngang trên cùng?", en: "In which character does the left-falling stroke rise above the top horizontal stroke?" },
    answer: "夫", others: ["天", "无"],
    note: { vi: "Nét phẩy của 天 bắt đầu ngay từ nét ngang trên. Nét phẩy của 夫 bắt đầu cao hơn và xuyên qua cả hai nét ngang. 夫 có trong 丈夫 (chồng).", en: "In 天 the left-falling stroke starts at the top horizontal. In 夫 it starts higher and crosses both horizontals. 夫 appears in 丈夫 (husband)." } },
  { id: "bt-027", revision: 1, skill: "form", target: T.qing, prompt: FILL_CHARACTER,
    sentence: "这条河的水很___，看得见小鱼。", answer: "清", others: ["情", "晴"],
    note: { vi: "Nước trong dùng 清, bên trái là 氵 gợi đến nước. 情 (tình cảm) có 忄, 晴 (trời quang) có 日.", en: "Clear water is 清, with 氵 on the left suggesting water. 情 (feeling) has 忄, and 晴 (clear sky) has 日." },
    pinyin: "Zhè tiáo hé de shuǐ hěn qīng, kàn de jiàn xiǎo yú.",
    meaning: { vi: "Nước con sông này rất trong, nhìn thấy cả cá nhỏ.", en: "The water in this river is so clear that you can see little fish." } },
  { id: "bt-028", revision: 1, skill: "form", target: T.zi, prompt: FILL_CHARACTER,
    sentence: "请给我一个杯___。", answer: "子", others: ["了", "孑"],
    note: { vi: "Nét cuối của 子 là nét ngang dài. 了 không có nét ngang ở giữa. Nét cuối của 孑 là nét hất chếch lên.", en: "子 ends with a long horizontal stroke. 了 has no horizontal across the middle. 孑 ends with a rising stroke." },
    pinyin: "Qǐng gěi wǒ yí ge bēizi.",
    meaning: { vi: "Làm ơn cho tôi một cái cốc.", en: "Please give me a cup." } },
  { id: "bt-029", revision: 1, skill: "form", target: T.xue, prompt: FILL_CHARACTER,
    sentence: "我___得这本书很有意思。", answer: "觉", others: ["学", "字"],
    note: { vi: "觉得 có nghĩa là cảm thấy, cho rằng. 觉 và 学 giống nhau ở phần trên, nhưng phần dưới của 觉 là 见, của 学 là 子.", en: "觉得 means to feel or think. 觉 and 学 share the same top, but the bottom of 觉 is 见 and the bottom of 学 is 子." },
    pinyin: "Wǒ juéde zhè běn shū hěn yǒu yìsi.",
    meaning: { vi: "Tôi thấy quyển sách này rất hay.", en: "I think this book is very interesting." } },
  { id: "bt-030", revision: 1, skill: "form", target: T.sheng, prompt: FILL_CHARACTER,
    sentence: "他是这所学校的学___。", answer: "生", others: ["牛", "王"],
    note: { vi: "学生 là học sinh. 生 có một nét phẩy và ba nét ngang. 牛 chỉ có hai nét ngang và nét sổ kéo dài xuống dưới. 王 không có nét phẩy.", en: "学生 means student. 生 has one left-falling stroke and three horizontals. 牛 has only two horizontals and its vertical runs further down. 王 has no left-falling stroke." },
    pinyin: "Tā shì zhè suǒ xuéxiào de xuésheng.",
    meaning: { vi: "Bạn ấy là học sinh trường này.", en: "He is a student at this school." } },
];
