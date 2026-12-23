import AccountShell, { EmptyLibrary, LibraryUnavailable } from "@/app/account/AccountShell";
import styles from "@/app/account/Account.module.css";
import SavedList from "@/app/account/SavedList";
import { resolveAccountLocale } from "@/lib/auth/accountLocale";
import { loadAccountPage } from "@/lib/auth/accountPage";

export const dynamic = "force-dynamic";
type Props = { searchParams: Promise<{ uiLang?: string; lang?: string; q?: string | string[] }> };

export default async function SavedPage({ searchParams }: Props) {
  const params = await searchParams;
  const locale = resolveAccountLocale(params);
  const vi = locale === "vi";
  const { library, notes } = await loadAccountPage(locale);
  const query = typeof params.q === "string" ? params.q.slice(0, 80) : "";
  return <AccountShell locale={locale} active="saved" library={library} notes={notes}>
    <div>
      <h1 className={styles.title}>{vi ? "Đã lưu" : "Saved"}</h1>
      <p className={styles.lead}>{vi ? "Từ vựng và Hán tự bạn đã lưu nằm chung một nơi." : "The words and characters you saved, in one place."}</p>
    </div>
    {!library ? <LibraryUnavailable locale={locale} />
      : library.items.length === 0 ? <EmptyLibrary locale={locale} />
        : <SavedList notes={notes} key={query} locale={locale} library={library} initialQuery={query} />}
  </AccountShell>;
}
