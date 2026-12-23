import Link from "next/link";
import AccountShell from "@/app/account/AccountShell";
import DownloadList from "@/app/account/DownloadList";
import ProfileEditor from "@/app/account/ProfileEditor";
import styles from "@/app/account/Account.module.css";
import { accountHref, resolveAccountLocale } from "@/lib/auth/accountLocale";
import { loadAccountPage } from "@/lib/auth/accountPage";
import { deleteLearnerAccount } from "./actions";

export const dynamic = "force-dynamic";
type Props = { searchParams: Promise<{ uiLang?: string; lang?: string; delete_error?: string }> };

export default async function SettingsPage({ searchParams }: Props) {
  const params = await searchParams;
  const locale = resolveAccountLocale(params);
  const vi = locale === "vi";
  const { identity, library, displayName, avatarPath } = await loadAccountPage(locale);
  const deleteError = params.delete_error === "password"
    ? (vi ? "Mật khẩu chưa đúng. Tài khoản của bạn vẫn còn nguyên." : "That password is not correct. Your account is unchanged.")
    : params.delete_error === "staff"
      ? (vi ? "Đây là tài khoản quản trị nên không thể xóa ở đây." : "This is a staff account and cannot be deleted here.")
      : params.delete_error
        ? (vi ? "Chưa xóa được tài khoản. Vui lòng thử lại sau." : "The account could not be deleted. Please try again later.") : null;

  return <AccountShell locale={locale} active="settings" library={library}>
    <h1 className={styles.title}>{vi ? "Hồ sơ và cài đặt" : "Profile and settings"}</h1>
    <div className={styles.two}>
      <section className={styles.card}>
        <h2 className={styles.heading}>{vi ? "Hồ sơ" : "Profile"}</h2>
        <div className={styles.profile}><ProfileEditor locale={locale} initialName={displayName} initialAvatarPath={avatarPath} /></div>
        <div><div className={styles.label}>Email</div>
          <div style={{ overflowWrap: "anywhere" }}>{identity.email ?? (vi ? "Tài khoản đã xác thực" : "Authenticated account")}</div></div>
        <div className={styles.row}>
          <Link className={styles.secondary} href={accountHref("/reset-password", locale)}>{vi ? "Đổi mật khẩu" : "Change password"}</Link>
          <form action="/auth/signout" method="post">
            <input type="hidden" name="uiLang" value={locale} />
            <button type="submit" className={styles.secondary}>{vi ? "Đăng xuất" : "Sign out"}</button>
          </form>
        </div>
      </section>
      <section className={styles.card}>
        <h2 className={styles.heading}>{vi ? "Ngôn ngữ giao diện" : "Interface language"}</h2>
        <div className={styles.row}>
          {(["vi", "en"] as const).map((code) => <Link key={code} href={accountHref("/account/settings", code)} lang={code}
            className={code === locale ? styles.primary : styles.secondary} aria-current={code === locale ? "true" : undefined}>
            {code === "vi" ? "Tiếng Việt" : "English"}</Link>)}
        </div>
      </section>
      <section className={`${styles.card} ${styles.wideCell}`}>
        <h2 className={styles.heading}>{vi ? "Dữ liệu và tài khoản" : "Data and account"}</h2>
        {library ? <div className={`${styles.between} ${styles.divided}`}>
          <div className={styles.grow}><strong>{vi ? "Tải danh sách đã lưu" : "Download your saved list"}</strong>
            <p className={styles.muted}>{vi ? "Một file mở bằng Excel, gồm mọi mục đã lưu và bộ sưu tập của chúng." : "One file that opens in Excel, with every saved item and its collections."}</p></div>
          <DownloadList locale={locale} items={library.items} collections={library.collections}
            fileName={vi ? "YunChinese đã lưu" : "YunChinese saved"} label={vi ? "Tải về" : "Download"} />
        </div> : null}
        <details id="delete-account" className={styles.divided} open={Boolean(deleteError)}>
          <summary style={{ cursor: "pointer", minHeight: 44 }}><strong>{vi ? "Xóa tài khoản" : "Delete account"}</strong></summary>
          <form className={styles.form} action={deleteLearnerAccount}>
            <input type="hidden" name="uiLang" value={locale} />
            <p className={styles.muted}>{vi
              ? "Xóa hẳn tài khoản, ảnh đại diện, mọi mục đã lưu và bộ sưu tập. Không khôi phục được."
              : "This permanently deletes your account, picture, saved items and collections. It cannot be undone."}</p>
            {deleteError ? <p role="alert" className={styles.error}>{deleteError}</p> : null}
            <label className={styles.label} htmlFor="delete-password">{vi ? "Nhập mật khẩu để xác nhận" : "Enter your password to confirm"}</label>
            <input id="delete-password" name="password" type="password" autoComplete="current-password" maxLength={128} required
              className={styles.input} style={{ flex: "none", maxWidth: 360 }} />
            <label className={styles.row}><input type="checkbox" name="confirm" value="yes" required style={{ width: 22, height: 22 }} />
              <span>{vi ? "Tôi hiểu là không khôi phục được" : "I understand this cannot be undone"}</span></label>
            <div><button type="submit" className={styles.danger}>{vi ? "Xóa tài khoản của tôi" : "Delete my account"}</button></div>
          </form>
        </details>
      </section>
    </div>
  </AccountShell>;
}
