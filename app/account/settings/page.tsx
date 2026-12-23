import Link from "next/link";
import type { ReactNode } from "react";
import AccountShell from "@/app/account/AccountShell";
import DownloadList from "@/app/account/DownloadList";
import DownloadNotes from "@/app/account/DownloadNotes";
import ProfileEditor from "@/app/account/ProfileEditor";
import styles from "@/app/account/Account.module.css";
import { accountHref, resolveAccountLocale } from "@/lib/auth/accountLocale";
import { loadAccountPage } from "@/lib/auth/accountPage";
import { deleteLearnerAccount } from "./actions";
import LanguageSelect from "./LanguageSelect";

export const dynamic = "force-dynamic";
type Props = { searchParams: Promise<{ uiLang?: string; lang?: string; delete_error?: string }> };

export default async function SettingsPage({ searchParams }: Props) {
  const params = await searchParams;
  const locale = resolveAccountLocale(params);
  const vi = locale === "vi";
  const { identity, library, notes, displayName, avatarPath } = await loadAccountPage(locale);
  const deleteError = params.delete_error === "password"
    ? (vi ? "Mật khẩu chưa đúng. Tài khoản của bạn vẫn còn nguyên." : "That password is not correct. Your account is unchanged.")
    : params.delete_error === "staff"
      ? (vi ? "Đây là tài khoản quản trị nên không thể xóa ở đây." : "This is a staff account and cannot be deleted here.")
      : params.delete_error
        ? (vi ? "Chưa xóa được tài khoản. Vui lòng thử lại sau." : "The account could not be deleted. Please try again later.") : null;

  return <AccountShell locale={locale} active="settings" library={library} notes={notes}>
    <h1 className={styles.title}>{vi ? "Hồ sơ và cài đặt" : "Profile and settings"}</h1>
    <Topic title={vi ? "Hồ sơ" : "Profile"}>
      <ProfileEditor locale={locale} initialName={displayName} initialAvatarPath={avatarPath} />
    </Topic>
    <Topic title={vi ? "Đăng nhập" : "Sign-in"}>
      <div className={styles.setting}>
        <h3 className={styles.settingName}>Email</h3>
        <div className={styles.settingValue}>{identity.email ?? (vi ? "Tài khoản đã xác thực" : "Authenticated account")}</div>
        <form action="/auth/signout" method="post">
          <input type="hidden" name="uiLang" value={locale} />
          <button type="submit" className={styles.secondary}>{vi ? "Đăng xuất" : "Sign out"}</button>
        </form>
      </div>
      <div className={styles.setting}>
        <h3 className={styles.settingName}>{vi ? "Mật khẩu" : "Password"}</h3>
        <div className={styles.settingValue} aria-hidden="true">••••••••</div>
        <Link className={styles.secondary} href={accountHref("/reset-password", locale)}>{vi ? "Đổi mật khẩu" : "Change password"}</Link>
      </div>
    </Topic>
    <Topic title={vi ? "Giao diện" : "Interface"}>
      <div className={styles.setting}>
        <h3 className={styles.settingName}>{vi ? "Ngôn ngữ" : "Language"}</h3>
        <div className={styles.row}><LanguageSelect locale={locale} label={vi ? "Ngôn ngữ giao diện" : "Interface language"} /></div>
      </div>
    </Topic>
    <Topic title={vi ? "Dữ liệu" : "Your data"}>
      {library ? <div className={styles.setting}>
        <h3 className={styles.settingName}>{vi ? "Danh sách đã lưu" : "Saved list"}</h3>
        <div className={styles.settingValue}>{vi ? "Tải bảng từ vựng và Hán tự bạn đã lưu, tự chọn thông tin cần lấy. Mở được bằng Excel." : "Download a table of the words and characters you saved, with the details you choose. Opens in Excel."}</div>
        <DownloadList chooseCollection locale={locale} items={library.items} collections={library.collections}
          fileName={vi ? "YunChinese đã lưu" : "YunChinese saved"} label={vi ? "Tải về" : "Download"} />
      </div> : null}
      {notes ? <div className={styles.setting}>
        <h3 className={styles.settingName}>{vi ? "Ghi chú" : "Notes"}</h3>
        <div className={styles.settingValue}>{vi ? "Tải bảng ghi chú của bạn. Mở được bằng Excel." : "Download a table of your notes. Opens in Excel."}</div>
        <DownloadNotes locale={locale} notes={notes} />
      </div> : null}
      <details id="delete-account" open={Boolean(deleteError)}>
        <summary className={styles.setting}>
          <strong className={styles.settingName}>{vi ? "Xóa tài khoản" : "Delete account"}</strong>
          <span className={styles.settingValue}>{vi ? "Xóa hẳn tài khoản và mọi dữ liệu của bạn." : "Permanently remove your account and all your data."}</span>
          <span className={styles.danger}>{vi ? "Xóa" : "Delete"}</span>
        </summary>
        <form className={styles.form} action={deleteLearnerAccount}>
          <input type="hidden" name="uiLang" value={locale} />
          <p className={styles.muted}>{vi
            ? "Xóa hẳn tài khoản, ảnh đại diện, mọi mục đã lưu, bộ sưu tập và ghi chú. Không khôi phục được."
            : "This permanently deletes your account, picture, saved items, collections and notes. It cannot be undone."}</p>
          {deleteError ? <p role="alert" className={styles.error}>{deleteError}</p> : null}
          <label className={styles.label} htmlFor="delete-password">{vi ? "Nhập mật khẩu để xác nhận" : "Enter your password to confirm"}</label>
          <input id="delete-password" name="password" type="password" autoComplete="current-password" maxLength={128} required
            className={styles.input} style={{ flex: "none", maxWidth: 360 }} />
          <label className={styles.row}><input type="checkbox" name="confirm" value="yes" required style={{ width: 22, height: 22 }} />
            <span>{vi ? "Tôi hiểu là không khôi phục được" : "I understand this cannot be undone"}</span></label>
          <div><button type="submit" className={styles.danger}>{vi ? "Xóa tài khoản của tôi" : "Delete my account"}</button></div>
        </form>
      </details>
    </Topic>
  </AccountShell>;
}

function Topic({ title, children }: { title: string; children: ReactNode }) {
  return <section className={styles.settings}>
    <h2 className={`${styles.heading} ${styles.settingsTopic}`}>{title}</h2>
    <div className={styles.settingsRows}>{children}</div>
  </section>;
}
