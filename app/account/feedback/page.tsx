import Link from "next/link";
import AccountShell from "@/app/account/AccountShell";
import styles from "@/app/account/Account.module.css";
import { resolveAccountLocale } from "@/lib/auth/accountLocale";
import { loadAccountPage } from "@/lib/auth/accountPage";
import { parseMyReports } from "@/lib/myFeedback";
import { createServerAuthClient } from "@/lib/supabase/authServer";

export const dynamic = "force-dynamic";
type Props = { searchParams: Promise<{ uiLang?: string; lang?: string }> };

const NEWEST = 100;

export default async function MyFeedbackPage({ searchParams }: Props) {
  const locale = resolveAccountLocale(await searchParams);
  const vi = locale === "vi";
  const { identity, library, notes } = await loadAccountPage(locale);
  const client = await createServerAuthClient();
  const { data, error } = await client.from("feedback_reports").select("id,category,status,message,page_url,created_at")
    .eq("user_id", identity.userId).order("created_at", { ascending: false }).limit(NEWEST);
  const reports = error ? null : parseMyReports(data, locale);

  return <AccountShell locale={locale} active="feedback" library={library} notes={notes}>
    <div>
      <h1 className={styles.title}>{vi ? "Góp ý của tôi" : "My feedback"}</h1>
      <p className={styles.lead}>{vi
        ? "Những lỗi bạn đã báo, những góp ý bạn đã gửi và tình trạng xử lý."
        : "The errors you reported, the suggestions you sent and where they stand."}</p>
    </div>
    {!reports ? <p role="alert" className={styles.error}>{vi
      ? "Chưa tải được góp ý. Vui lòng tải lại trang sau ít phút." : "Your feedback could not be loaded. Please reload the page in a few minutes."}</p>
      : reports.length ? <ul className={styles.list}>
        {reports.map((report) => <li key={report.id} className={`${styles.item} ${styles.report}`}>
          <div className={styles.between}>
            <strong>{report.topic}</strong>
            <span className={styles.badge} data-tone={report.open ? "ask" : undefined}>{report.status}</span>
          </div>
          <p className={styles.noteBody} style={{ margin: 0 }}>{report.message}</p>
          <div className={styles.itemActions} style={{ alignItems: "center" }}>
            <span className={styles.muted}>{vi ? "Gửi ngày" : "Sent on"} {new Date(report.sentAt).toLocaleDateString(vi ? "vi-VN" : "en", { timeZone: "Asia/Ho_Chi_Minh" })}</span>
            {report.page ? <Link className={styles.textButton} href={report.page + (vi ? "?uiLang=vi" : "")}>{vi ? "Mở trang đã góp ý" : "Open that page"}</Link> : null}
          </div>
        </li>)}
      </ul> : <section className={styles.card}>
        <h2 className={styles.heading}>{vi ? "Bạn chưa gửi góp ý nào" : "You have not sent anything yet"}</h2>
        <p className={styles.muted}>{vi
          ? "Khi thấy lỗi hoặc có ý kiến, bấm nút “Báo lỗi, góp ý” ở góc màn hình. Những gì bạn gửi khi đã đăng nhập sẽ hiện ở đây."
          : "When you see an error or have an idea, press “Report or suggest” in the corner of the screen. What you send while signed in appears here."}</p>
      </section>}
  </AccountShell>;
}
