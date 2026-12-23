import type { AccountLocale } from "./auth/accountLocale";

export type MyReport = { id: string; topic: string; status: string; open: boolean; message: string; page: string | null; sentAt: string };

const TOPICS: Record<string, [string, string]> = {
  knowledge_error: ["Nội dung kiến thức", "Learning content"],
  answer_error: ["Đáp án", "Answer"],
  translation_issue: ["Bản dịch", "Translation"],
  audio_video_issue: ["Âm thanh, video", "Audio or video"],
  ui_bug: ["Trang hiển thị hoặc hoạt động sai", "The page looks or works wrong"],
  content_suggestion: ["Góp ý về nội dung bài học", "Suggestion: learning content"],
  feature_suggestion: ["Góp ý về tính năng mới", "Suggestion: new feature"],
  ux_issue: ["Góp ý về cách dùng trang web", "Suggestion: using the site"],
};
const STATUSES: Record<string, [string, string]> = {
  pending: ["Đã nhận", "Received"],
  reviewing: ["Đang xem xét", "Being reviewed"],
  accepted: ["Đang xem xét", "Being reviewed"],
  duplicate: ["Đã có người báo", "Already reported"],
  fixed: ["Đã xử lý", "Done"],
  rewarded: ["Đã xử lý", "Done"],
  rejected: ["Đã xem, không thay đổi", "Reviewed, no change"],
  archived: ["Đã đóng", "Closed"],
};

const text = (value: unknown) => typeof value === "string" && value.trim() ? value.trim() : null;

/** Rows of feedback_reports as the learner should read them. */
export function parseMyReports(data: unknown, locale: AccountLocale): MyReport[] | null {
  if (!Array.isArray(data)) return null;
  const word = (pair: [string, string]) => pair[locale === "vi" ? 0 : 1];
  return data.flatMap((row): MyReport[] => {
    const id = text(row?.id);
    const message = text(row?.message);
    if (!id || !message) return [];
    const page = text(row.page_url);
    return [{
      id, message,
      topic: word(TOPICS[row.category] ?? ["Khác", "Other"]),
      status: word(STATUSES[row.status] ?? STATUSES.pending),
      open: ["pending", "reviewing", "accepted"].includes(row.status),
      // Only an address inside this site becomes a link.
      page: page && /^\/(?![/\\])/.test(page) ? page : null,
      sentAt: text(row.created_at) ?? "",
    }];
  });
}
