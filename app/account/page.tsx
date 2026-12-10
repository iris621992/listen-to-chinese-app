import Link from "next/link";
import { redirect } from "next/navigation";
import { AccountCard, styles } from "@/app/auth/AccountUi";
import ProfileEditor from "@/app/account/ProfileEditor";
import { requireLearner } from "@/lib/auth/learnerIdentity";
import { accountHref, resolveAccountLocale } from "@/lib/auth/accountLocale";
import { createServerAuthClient } from "@/lib/supabase/authServer";

export const dynamic = "force-dynamic";
type Props = { searchParams: Promise<{ uiLang?: string; lang?: string; password_updated?: string; error?: string }> };

export default async function AccountPage({ searchParams }: Props) {
  const params = await searchParams;
  const locale = resolveAccountLocale(params);
  let identity: Awaited<ReturnType<typeof requireLearner>>;
  try { identity = await requireLearner(); } catch { redirect(accountHref("/login", locale)); }
  const vi = locale === "vi";

  const client = await createServerAuthClient();
  const { data: profile } = await client.from("profiles")
    .select("display_name,avatar_url")
    .eq("user_id", identity.userId)
    .maybeSingle();
  const avatarPath = typeof profile?.avatar_url === "string"
    && profile.avatar_url.startsWith(identity.userId + "/")
    ? profile.avatar_url : null;

  return <AccountCard title={vi ? "Tài khoản của tôi" : "Your account"} description={vi ? "Thông tin tài khoản người học." : "Learner account details."}>
    {params.password_updated === "1" ? <p className={styles.notice} role="status">{vi ? "Đã đổi mật khẩu." : "Your password was updated."}</p> : null}
    {params.error ? <p className={styles.error} role="alert">{vi ? "Không thể đăng xuất. Vui lòng thử lại." : "Unable to sign out. Please try again."}</p> : null}
    <p className={styles.email}>{identity.email ?? (vi ? "Tài khoản đã xác thực" : "Authenticated account")}</p>
    <ProfileEditor
      locale={locale}
      initialName={typeof profile?.display_name === "string" ? profile.display_name : ""}
      initialAvatarPath={avatarPath}
    />
    <p className={styles.notice}><Link className={styles.link} href={accountHref("/account/saved/vocabulary", locale)}>{vi ? "♡ Thư viện từ vựng đã lưu" : "♡ My saved vocabulary"}</Link></p>
    <p className={styles.description}>{vi ? "Lưu bài luyện tập, lịch sử học và tiến độ học chưa được kích hoạt trong phiên bản tài khoản này." : "Saved practice, learning history and progress are not enabled by this account foundation."}</p>
    <form action="/auth/signout" method="post">
      <input type="hidden" name="uiLang" value={locale}/>
      <button type="submit" className={styles.button}>{vi ? "Đăng xuất" : "Sign out"}</button>
    </form>
  </AccountCard>;
}
