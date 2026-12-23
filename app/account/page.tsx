import Link from "next/link";
import AccountShell, { EmptyLibrary, LibraryUnavailable } from "@/app/account/AccountShell";
import styles from "@/app/account/Account.module.css";
import { accountHref, collectionHref, resolveAccountLocale } from "@/lib/auth/accountLocale";
import { loadAccountPage } from "@/lib/auth/accountPage";
import { savedItemHref } from "@/lib/savedLibrary";

export const dynamic = "force-dynamic";
type Props = { searchParams: Promise<{ uiLang?: string; lang?: string; password_updated?: string; error?: string }> };

const RECENT = 6;

export default async function AccountPage({ searchParams }: Props) {
  const params = await searchParams;
  const locale = resolveAccountLocale(params);
  const vi = locale === "vi";
  const { identity, library, notes, displayName } = await loadAccountPage(locale);
  const name = displayName || identity.email?.split("@")[0] || "";
  const recent = library?.items.filter((item) => item.available).slice(0, RECENT) ?? [];

  return <AccountShell locale={locale} active="home" library={library} notes={notes}>
    {params.password_updated === "1" ? <p className={styles.notice} role="status">{vi ? "Đã đổi mật khẩu." : "Your password was updated."}</p> : null}
    {params.error ? <p className={styles.error} role="alert">{vi ? "Không thể đăng xuất. Vui lòng thử lại." : "Unable to sign out. Please try again."}</p> : null}
    <div>
      <h1 className={styles.title}>{name ? (vi ? `Thư viện của ${name}` : `${name}’s library`) : (vi ? "Thư viện của tôi" : "My library")}</h1>
      <p className={styles.lead}>{vi ? "Tìm lại những gì bạn đã lưu." : "Find what you saved."}</p>
    </div>
    {!library ? <LibraryUnavailable locale={locale} /> : library.items.length === 0 && library.collections.length === 0
      ? <EmptyLibrary locale={locale} />
      : <>
        <form className={styles.row} action="/account/saved" role="search">
          {vi ? <input type="hidden" name="uiLang" value="vi" /> : null}
          <input className={styles.input} type="search" name="q" maxLength={80}
            aria-label={vi ? "Tìm trong mục đã lưu" : "Search saved items"}
            placeholder={vi ? "Tìm bằng chữ Hán, pinyin hoặc nghĩa" : "Search by Chinese, pinyin or meaning"} />
          <button type="submit" className={styles.primary}>{vi ? "Tìm" : "Search"}</button>
        </form>
        <section className={styles.stack}>
          <div className={styles.between}>
            <h2 className={styles.heading}>{vi ? "Mới lưu gần đây" : "Recently saved"}</h2>
            <Link className={styles.textButton} href={accountHref("/account/saved", locale)}>{vi ? "Xem tất cả" : "See all"}</Link>
          </div>
          {recent.length ? <ul className={styles.recent}>
            {recent.map((item) => <li key={item.kind + item.id}><Link href={savedItemHref(item, locale) ?? "#"}>
              <span lang="zh" className={`${styles.tile} ${styles.han}`} data-long={(item.text?.length ?? 0) > 3}>{item.text}</span>
              <strong>{item.pinyin}</strong>
              <span className={styles.clamp}>{item.meaning}</span>
              <span className={styles.kind} data-kind={item.kind}>{item.kind === "vocabulary" ? (vi ? "Từ vựng" : "Word") : (vi ? "Hán tự" : "Character")}</span>
            </Link></li>)}
          </ul> : <p className={styles.muted}>{vi ? "Chưa có mục nào." : "Nothing here yet."}</p>}
        </section>
        <section className={styles.card} style={{ padding: 0, gap: 0, overflow: "hidden" }}>
          <div className={styles.between} style={{ padding: "8px 18px" }}>
            <h2 className={styles.heading}>{vi ? "Bộ sưu tập" : "Collections"}</h2>
            <Link className={styles.textButton} href={accountHref("/account/collections", locale)}>
              {library.collections.length ? (vi ? "Quản lý" : "Manage") : (vi ? "Tạo bộ đầu tiên" : "Create the first one")}</Link>
          </div>
          {library.collections.slice(0, RECENT).map((collection) => {
            const items = library.items.filter((item) => item.collections.includes(collection.id));
            return <Link key={collection.id} className={styles.collectionRow} href={collectionHref(collection.id, locale)}>
              <span><strong>{collection.name}</strong>
                <span lang="zh" className={styles.muted}>{items.flatMap((item) => item.text ?? []).slice(0, 5).join("、")}</span></span>
              <span className={styles.muted}>{items.length} {vi ? "mục" : items.length === 1 ? "item" : "items"}</span>
            </Link>;
          })}
        </section>
      </>}
  </AccountShell>;
}
