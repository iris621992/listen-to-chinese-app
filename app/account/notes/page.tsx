import AccountShell from "@/app/account/AccountShell";
import styles from "@/app/account/Account.module.css";
import { resolveAccountLocale } from "@/lib/auth/accountLocale";
import { loadAccountPage } from "@/lib/auth/accountPage";
import { itemKey } from "@/lib/learnerNotes";
import NotesList from "./NotesList";

export const dynamic = "force-dynamic";
type Props = { searchParams: Promise<{ uiLang?: string; lang?: string; about?: string | string[] }> };

export default async function NotesPage({ searchParams }: Props) {
  const params = await searchParams;
  const locale = resolveAccountLocale(params);
  const vi = locale === "vi";
  const { library, notes } = await loadAccountPage(locale);
  const about = notes?.some((note) => note.item && itemKey(note.item) === params.about) ? String(params.about) : "all";
  return <AccountShell locale={locale} active="notes" library={library} notes={notes}>
    <div>
      <h1 className={styles.title}>{vi ? "Ghi chú" : "Notes"}</h1>
      <p className={styles.lead}>{vi ? "Ghi lại điều cần nhớ, điều mới phát hiện hoặc chỗ còn thắc mắc." : "Keep what you want to remember, what you noticed and what you still wonder about."}</p>
    </div>
    {notes ? <NotesList key={about} locale={locale} notes={notes} saved={library?.items ?? []} initialAbout={about} />
      : <p role="alert" className={styles.error}>{vi
        ? "Chưa tải được ghi chú. Ghi chú của bạn vẫn còn nguyên, vui lòng tải lại trang sau ít phút."
        : "Your notes could not be loaded. Nothing was lost; please reload the page in a few minutes."}</p>}
  </AccountShell>;
}
