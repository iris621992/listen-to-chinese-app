import Link from "next/link";
import AccountShell from "@/app/account/AccountShell";
import styles from "@/app/account/Account.module.css";
import { resolveAccountLocale } from "@/lib/auth/accountLocale";
import { loadAccountPage } from "@/lib/auth/accountPage";
import { practiceHistory } from "@/lib/practice/bank";
import { practiceHref, sessionHref, type LearnerContext } from "@/lib/practice/session";
import PracticeResults from "./PracticeResults";

export const dynamic = "force-dynamic";
type Props = { searchParams: Promise<{ uiLang?: string; lang?: string }> };

export default async function PracticeResultsPage({ searchParams }: Props) {
  const locale = resolveAccountLocale(await searchParams);
  const vi = locale === "vi";
  const context: LearnerContext = vi ? { uiLang: "vi" } : {};
  const { library, notes } = await loadAccountPage(locale);
  const history = await practiceHistory(locale).catch(() => null);

  return <AccountShell locale={locale} active="practice" library={library} notes={notes}>
    <div className={styles.between}>
      <div>
        <h1 className={styles.title}>{vi ? "Luyện tập" : "Practice"}</h1>
        <p className={styles.lead}>{vi ? "Kết quả các bài bạn đã làm và những câu cần luyện lại." : "The sets you did and the questions to go over again."}</p>
      </div>
      {history?.sets.length ? <div className={styles.row}>
        {history.review.length ? <Link className={styles.primary} prefetch={false} href={sessionHref({ group: "review" }, context)}>
          {vi ? "Luyện lại câu sai" : "Practise missed questions"}</Link> : null}
        <Link className={history.review.length ? styles.secondary : styles.primary} href={practiceHref(context)}>{vi ? "Chọn bài mới" : "New set"}</Link>
      </div> : null}
    </div>
    {!history ? <p role="alert" className={styles.error}>{vi
      ? "Chưa tải được kết quả luyện tập. Kết quả của bạn vẫn còn nguyên, vui lòng tải lại trang sau ít phút."
      : "Your results could not be loaded. Nothing was lost; please reload the page in a few minutes."}</p>
      : history.sets.length ? <PracticeResults locale={locale} history={history} />
      : <section className={styles.card}>
        <h2 className={styles.heading}>{vi ? "Bạn chưa làm bài nào" : "You have not practised yet"}</h2>
        <p className={styles.muted}>{vi
          ? "Khi bạn làm bài tập lúc đã đăng nhập, kết quả và những câu làm sai sẽ được lưu ở đây."
          : "When you practise while signed in, your results and missed questions are kept here."}</p>
        <div><Link className={styles.primary} href={practiceHref(context)}>{vi ? "Chọn bài tập" : "Choose a set"}</Link></div>
      </section>}
  </AccountShell>;
}
