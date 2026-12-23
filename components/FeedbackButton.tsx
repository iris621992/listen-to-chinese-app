"use client";

import Link from "next/link";
import { Suspense, useRef, useState, type FormEvent } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { accountHref } from "@/lib/auth/accountLocale";
import { resolveInterfaceLocale } from "@/lib/interfaceLocaleRegistry";
import { feedbackOutcome, type FeedbackOutcome } from "@/lib/feedbackReport";
import { INTERFACE_LOCALE_PARAM } from "@/lib/proficiencyContext";
import { getBrowserAuthClient } from "@/lib/supabase/authBrowser";
import styles from "./FeedbackButton.module.css";

type Kind = "error" | "suggestion";

const EXCERPT_MAX = 500;
const MESSAGE_MAX = 2000;

const COPY = {
  vi: {
    open: "Báo lỗi, góp ý",
    title: "Báo lỗi, góp ý",
    close: "Đóng",
    kinds: { error: "Báo lỗi", suggestion: "Góp ý" },
    topic: { error: "Lỗi ở phần nào?", suggestion: "Bạn muốn góp ý về điều gì?" },
    topics: {
      error: [
        ["knowledge_error", "Nội dung kiến thức"],
        ["translation_issue", "Bản dịch"],
        ["audio_video_issue", "Âm thanh, video"],
        ["ui_bug", "Trang hiển thị hoặc hoạt động sai"],
        ["other", "Lỗi khác"],
      ],
      suggestion: [
        ["content_suggestion", "Nội dung bài học"],
        ["feature_suggestion", "Tính năng mới"],
        ["ux_issue", "Cách dùng trang web"],
      ],
    },
    excerpt: "Đoạn bị lỗi (không bắt buộc)",
    message: { error: "Mô tả lỗi", suggestion: "Góp ý của bạn" },
    placeholder: {
      error: "Lỗi là gì? Nếu biết, hãy ghi cả cách sửa đúng.",
      suggestion: "Điều gì sẽ giúp bạn học tốt hơn?",
    },
    context: "Địa chỉ trang này và loại trình duyệt sẽ được gửi kèm.",
    cancel: "Hủy",
    send: "Gửi",
    sending: "Đang gửi…",
    sentTitle: "Đã gửi. Cảm ơn bạn!",
    sent: "YunChinese sẽ xem và dùng ý kiến của bạn để cải thiện trang.",
    signIn: "Đăng nhập",
    problems: {
      INVALID_INPUT: "Hãy viết mô tả từ 5 đến 2000 ký tự rồi gửi lại.",
      RATE_LIMITED: "Hiện có quá nhiều lượt gửi. Vui lòng thử lại sau một giờ.",
      SIGN_IN_REQUIRED: "Bạn cần đăng nhập để gửi.",
      FAILED: "Chưa gửi được. Nội dung vẫn còn ở đây, vui lòng thử lại.",
    },
  },
  en: {
    open: "Report or suggest",
    title: "Report or suggest",
    close: "Close",
    kinds: { error: "Report an error", suggestion: "Suggest" },
    topic: { error: "Where is the error?", suggestion: "What is it about?" },
    topics: {
      error: [
        ["knowledge_error", "Learning content"],
        ["translation_issue", "Translation"],
        ["audio_video_issue", "Audio or video"],
        ["ui_bug", "The page looks or works wrong"],
        ["other", "Something else"],
      ],
      suggestion: [
        ["content_suggestion", "Learning content"],
        ["feature_suggestion", "New feature"],
        ["ux_issue", "Using the site"],
      ],
    },
    excerpt: "Text with the error (optional)",
    message: { error: "Describe the error", suggestion: "Your suggestion" },
    placeholder: {
      error: "What is wrong? If you know the correct version, add it.",
      suggestion: "What would help you learn better?",
    },
    context: "This page’s address and your browser type are sent too.",
    cancel: "Cancel",
    send: "Send",
    sending: "Sending…",
    sentTitle: "Sent. Thank you!",
    sent: "YunChinese will review it and use it to improve the site.",
    signIn: "Sign in",
    problems: {
      INVALID_INPUT: "Write 5 to 2000 characters, then send again.",
      RATE_LIMITED: "Too many reports right now. Please try again in an hour.",
      SIGN_IN_REQUIRED: "Please sign in to send this.",
      FAILED: "It was not sent. Your text is still here, please try again.",
    },
  },
} as const;

function FeedbackWidget() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const locale = resolveInterfaceLocale(searchParams.get(INTERFACE_LOCALE_PARAM), searchParams.get("lang")).code === "vi"
    ? "vi" : "en";
  const copy = COPY[locale];
  const dialogRef = useRef<HTMLDialogElement>(null);
  const selectionRef = useRef("");
  const [kind, setKind] = useState<Kind>("error");
  const [category, setCategory] = useState<string>(COPY.en.topics.error[0][0]);
  const [excerpt, setExcerpt] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [outcome, setOutcome] = useState<FeedbackOutcome | null>(null);

  // Draft previews are shown inside Admin, not to learners.
  if (pathname.startsWith("/preview")) return null;

  function open() {
    if (outcome === "SUBMITTED") setMessage("");
    // An unsent draft keeps its excerpt unless the learner selected other text.
    if (outcome === "SUBMITTED" || selectionRef.current) setExcerpt(selectionRef.current);
    selectionRef.current = "";
    setOutcome(null);
    dialogRef.current?.showModal();
  }

  function chooseKind(next: Kind) {
    setKind(next);
    setCategory(COPY.en.topics[next][0][0]);
    setOutcome(null);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (sending) return;
    setSending(true);
    setOutcome(null);
    try {
      const { data, error } = await getBrowserAuthClient().rpc("submit_feedback_report_v1", {
        p_category: category,
        p_message: message,
        p_page_path: pathname,
        p_excerpt: kind === "error" ? excerpt : null,
        p_locale: locale,
        p_context: {
          page_title: document.querySelector("h1")?.textContent?.trim() || document.title,
          user_agent: navigator.userAgent,
          viewport: `${window.innerWidth}x${window.innerHeight}`,
        },
      });
      setOutcome(feedbackOutcome(data, error));
    } catch {
      setOutcome("FAILED");
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      <button
        type="button"
        className={styles.trigger}
        aria-label={copy.open}
        aria-haspopup="dialog"
        // Read the learner's selection before the press clears it.
        onPointerDown={() => { selectionRef.current = window.getSelection()?.toString().trim().slice(0, EXCERPT_MAX) ?? ""; }}
        onClick={open}
      >
        <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24">
          <path d="M5 5h14a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 19 17h-7l-4.5 3.5V17H5a1.5 1.5 0 0 1-1.5-1.5v-9A1.5 1.5 0 0 1 5 5ZM12 8v3.5M12 14v.1"
            fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
        </svg>
        <span>{copy.open}</span>
      </button>

      <dialog ref={dialogRef} className={styles.dialog} aria-labelledby="feedback-title">
        <div className={styles.head}>
          <h2 id="feedback-title">{outcome === "SUBMITTED" ? copy.sentTitle : copy.title}</h2>
          <button type="button" className={styles.close} aria-label={copy.close} onClick={() => dialogRef.current?.close()}>×</button>
        </div>
        {outcome === "SUBMITTED" ? (
          <div role="status">
            <p className={styles.sent}>{copy.sent}</p>
            <div className={styles.actions}>
              <button type="button" className={styles.send} onClick={() => dialogRef.current?.close()}>{copy.close}</button>
            </div>
          </div>
        ) : (
          <form onSubmit={submit}>
            <div className={styles.kinds} role="group" aria-label={copy.title}>
              {(["error", "suggestion"] as const).map((option) => (
                <button key={option} type="button" aria-pressed={kind === option} onClick={() => chooseKind(option)}>
                  {copy.kinds[option]}
                </button>
              ))}
            </div>
            <label className={styles.field}>
              <span>{copy.topic[kind]}</span>
              <select value={category} onChange={(event) => setCategory(event.target.value)}>
                {copy.topics[kind].map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </label>
            {kind === "error" ? (
              <label className={styles.field}>
                <span>{copy.excerpt}</span>
                <input type="text" value={excerpt} maxLength={EXCERPT_MAX} onChange={(event) => setExcerpt(event.target.value)} />
              </label>
            ) : null}
            <label className={styles.field}>
              <span>{copy.message[kind]}</span>
              <textarea rows={5} value={message} required minLength={5} maxLength={MESSAGE_MAX}
                placeholder={copy.placeholder[kind]} onChange={(event) => setMessage(event.target.value)} />
            </label>
            <p className={styles.context}>{copy.context}</p>
            {outcome ? (
              <p className={styles.problem} role="alert">
                {copy.problems[outcome]}{" "}
                {outcome === "SIGN_IN_REQUIRED" ? (
                  <Link href={accountHref("/login", locale)} onClick={() => dialogRef.current?.close()}>{copy.signIn}</Link>
                ) : null}
              </p>
            ) : null}
            <div className={styles.actions}>
              <button type="button" className={styles.cancel} onClick={() => dialogRef.current?.close()}>{copy.cancel}</button>
              <button type="submit" className={styles.send} disabled={sending}>{sending ? copy.sending : copy.send}</button>
            </div>
          </form>
        )}
      </dialog>
    </>
  );
}

export function FeedbackButton() {
  return <Suspense fallback={null}><FeedbackWidget /></Suspense>;
}
