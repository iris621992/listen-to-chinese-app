import Link from "next/link";
import type { ReactNode } from "react";
import { accountHref, type AccountLocale } from "@/lib/auth/accountLocale";
import type { LearnerNote } from "@/lib/learnerNotes";
import type { SavedLibrary } from "@/lib/savedLibrary";
import styles from "./Account.module.css";

export type AccountSection = "home" | "saved" | "collections" | "practice" | "notes" | "feedback" | "settings";

export default function AccountShell({ locale, active, library, notes, children }: {
  locale: AccountLocale;
  active: AccountSection;
  /** Null when the library could not be read; the page then explains it instead of looking empty. */
  library: SavedLibrary | null;
  notes: LearnerNote[] | null;
  children: ReactNode;
}) {
  const vi = locale === "vi";
  const sections: { key: AccountSection; path: string; label: string; count?: number }[] = [
    { key: "home", path: "/account", label: vi ? "Tổng quan" : "Overview" },
    { key: "saved", path: "/account/saved", label: vi ? "Đã lưu" : "Saved", count: library?.items.length },
    { key: "collections", path: "/account/collections", label: vi ? "Bộ sưu tập" : "Collections", count: library?.collections.length },
    { key: "practice", path: "/account/practice", label: vi ? "Luyện tập" : "Practice" },
    { key: "notes", path: "/account/notes", label: vi ? "Ghi chú" : "Notes", count: notes?.length },
    { key: "feedback", path: "/account/feedback", label: vi ? "Góp ý của tôi" : "My feedback" },
    { key: "settings", path: "/account/settings", label: vi ? "Hồ sơ và cài đặt" : "Profile and settings" },
  ];
  return <div className={styles.shell}>
    <nav className={styles.nav} aria-label={vi ? "Tài khoản" : "Account"}>
      {sections.map(({ key, path, label, count }) => <Link key={key} className={styles.navLink}
        href={accountHref(path, locale)} aria-current={key === active ? "page" : undefined}>
        {label}{count === undefined ? null : <span>{count}</span>}
      </Link>)}
    </nav>
    <main className={styles.main}>{children}</main>
  </div>;
}

export function LibraryUnavailable({ locale }: { locale: AccountLocale }) {
  return <p role="alert" className={styles.error}>{locale === "vi"
    ? "Chưa tải được mục đã lưu. Các mục của bạn vẫn còn nguyên, vui lòng tải lại trang sau ít phút."
    : "Your saved items could not be loaded. Nothing was lost; please reload the page in a few minutes."}</p>;
}

export function EmptyLibrary({ locale }: { locale: AccountLocale }) {
  const vi = locale === "vi";
  return <section className={styles.card}>
    <h2 className={styles.heading}>{vi ? "Bạn chưa lưu mục nào" : "You have not saved anything yet"}</h2>
    <p className={styles.muted}>{vi
      ? "Khi xem một từ vựng hoặc Hán tự, bấm nút Lưu ở đầu bài. Mục đó sẽ nằm ở đây để bạn tìm lại."
      : "Open a word or a character and press Save at the top of the page. It will be kept here for you."}</p>
    <div><Link className={styles.primary} href={vi ? "/knowledge?uiLang=vi" : "/knowledge"}>
      {vi ? "Tìm từ vựng và Hán tự" : "Find words and characters"}</Link></div>
  </section>;
}
