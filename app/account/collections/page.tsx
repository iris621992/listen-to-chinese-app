import Link from "next/link";
import AccountShell, { LibraryUnavailable } from "@/app/account/AccountShell";
import DownloadList from "@/app/account/DownloadList";
import SavedList from "@/app/account/SavedList";
import styles from "@/app/account/Account.module.css";
import { accountHref, collectionHref, resolveAccountLocale } from "@/lib/auth/accountLocale";
import { loadAccountPage } from "@/lib/auth/accountPage";
import { describeMix } from "@/lib/savedLibrary";
import { CreateCollection, EditCollection } from "./CollectionForms";

export const dynamic = "force-dynamic";
type Props = { searchParams: Promise<{ uiLang?: string; lang?: string; id?: string | string[] }> };

export default async function CollectionsPage({ searchParams }: Props) {
  const params = await searchParams;
  const locale = resolveAccountLocale(params);
  const vi = locale === "vi";
  const { library, notes } = await loadAccountPage(locale);
  const back = accountHref("/account/collections", locale);

  if (library && typeof params.id === "string") {
    const collection = library.collections.find(({ id }) => id === params.id);
    const items = library.items.filter((item) => collection && item.collections.includes(collection.id));
    return <AccountShell locale={locale} active="collections" library={library} notes={notes}>
      <div>
        <Link className={styles.textButton} href={back}>← {vi ? "Tất cả bộ sưu tập" : "All collections"}</Link>
        <h1 className={styles.title}>{collection?.name ?? (vi ? "Không tìm thấy bộ sưu tập này" : "Collection not found")}</h1>
        {collection ? <p className={styles.lead}>{describeMix(items, locale)}</p> : null}
      </div>
      {collection ? <>
        <div className={styles.row}>
          <DownloadList locale={locale} items={items} collections={library.collections} fileName={collection.name}
            label={vi ? "Tải file mở bằng Excel" : "Download for Excel"} />
          <EditCollection key={collection.name} locale={locale} collection={collection} />
        </div>
        {items.length ? <SavedList notes={notes} key={collection.id} locale={locale} library={library} collectionId={collection.id} />
          : <section className={styles.card}>
            <strong>{vi ? "Bộ này chưa có mục nào" : "This collection is empty"}</strong>
            <p className={styles.muted}>{vi ? "Vào Đã lưu, chọn các mục rồi thêm vào bộ này." : "In Saved, select items and add them to this collection."}</p>
            <div><Link className={styles.primary} href={accountHref("/account/saved", locale)}>{vi ? "Chọn từ mục đã lưu" : "Choose from Saved"}</Link></div>
          </section>}
      </> : null}
    </AccountShell>;
  }

  return <AccountShell locale={locale} active="collections" library={library} notes={notes}>
    <div>
      <h1 className={styles.title}>{vi ? "Bộ sưu tập" : "Collections"}</h1>
      <p className={styles.lead}>{vi ? "Gom từ vựng và Hán tự theo công việc hoặc tình huống của bạn." : "Group words and characters by your work or situation."}</p>
    </div>
    {!library ? <LibraryUnavailable locale={locale} /> : <>
      <CreateCollection locale={locale} />
      {library.collections.length ? <ul className={styles.collectionGrid}>
        {library.collections.map((collection) => {
          const items = library.items.filter((item) => item.collections.includes(collection.id));
          return <li key={collection.id} className={styles.card}>
            <div lang="zh" className={`${styles.preview} ${styles.han}`}>{items.flatMap((item) => item.text ?? []).slice(0, 5).join(" ")}</div>
            <h2 className={styles.heading} style={{ overflowWrap: "anywhere" }}>{collection.name}</h2>
            <p className={styles.muted}>{describeMix(items, locale)}</p>
            <div style={{ marginTop: "auto" }}><Link className={styles.secondary} href={collectionHref(collection.id, locale)}
              aria-label={vi ? `Mở bộ ${collection.name}` : `Open ${collection.name}`}>{vi ? "Mở" : "Open"}</Link></div>
          </li>;
        })}
      </ul> : <p className={styles.muted}>{vi ? "Bạn chưa có bộ sưu tập nào." : "You have no collections yet."}</p>}
    </>}
  </AccountShell>;
}
