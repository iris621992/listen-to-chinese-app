import Link from "next/link";
import { redirect } from "next/navigation";
import { requireLearner } from "@/lib/auth/learnerIdentity";
import { accountHref, resolveAccountLocale } from "@/lib/auth/accountLocale";
import { createServerAuthClient } from "@/lib/supabase/authServer";
import { loadVocabularyDetail } from "@/lib/vocabularyDetail";
import SavedVocabularyManager, {
  type SavedFolder,
  type SavedMembership,
  type SavedWord,
} from "./SavedVocabularyManager";
import styles from "./SavedVocabulary.module.css";

export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ uiLang?: string; lang?: string }> };

export default async function SavedVocabularyPage({ searchParams }: Props) {
  const query = await searchParams;
  const locale = resolveAccountLocale(query);
  const vi = locale === "vi";
  let identity: Awaited<ReturnType<typeof requireLearner>>;
  try { identity = await requireLearner(); }
  catch { redirect(accountHref("/login", locale)); }

  const client = await createServerAuthClient();
  const [foldersResult, itemsResult, refsResult] = await Promise.all([
    client.from("saved_library_folders")
      .select("id,folder_name,family_code").eq("user_id", identity.userId)
      .eq("family_code", "vocabulary").order("created_at", { ascending: true }),
    client.from("saved_library_vocabulary_folder_items")
      .select("folder_id,lexical_entry_id").eq("user_id", identity.userId)
      .eq("family_code", "vocabulary"),
    client.rpc("saved_library_vocabulary_list_public_refs_v1"),
  ]);

  const back = accountHref("/account", locale);
  if (foldersResult.error || itemsResult.error || refsResult.error
      || !Array.isArray(refsResult.data)) {
    return <main className={styles.page}>
      <Link href={back} className={styles.backLink}>{vi ? "← Tài khoản" : "← Account"}</Link>
      <h1>{vi ? "Thư viện từ vựng đã lưu" : "Saved vocabulary"}</h1>
      <p role="alert" className={styles.error}>{vi
        ? "Không thể tải thư viện. Vui lòng thử lại hoặc đăng nhập lại."
        : "Unable to load your library. Try again or sign in again."}</p>
    </main>;
  }

  const refs = refsResult.data as Array<{ lexical_entry_id: string; public_id: string }>;
  const words: SavedWord[] = await Promise.all(refs.map(async (ref) => {
    if (typeof ref.lexical_entry_id !== "string"
      || typeof ref.public_id !== "string"
      || !/^vocab_[0-9a-f]{64}$/.test(ref.public_id)) {
      return { lexicalEntryId: "", publicId: "", displayForm: null, pronunciation: null };
    }
    const result = await loadVocabularyDetail(ref.public_id, locale);
    const detail = result.status === "FOUND" ? result.detail : null;
    const primaryPronunciation = detail?.pronunciations.find((item) => item.isDefault)
      ?? detail?.pronunciations[0];
    return {
      lexicalEntryId: ref.lexical_entry_id,
      publicId: ref.public_id,
      displayForm: detail?.displayForm ?? null,
      pronunciation: primaryPronunciation?.pronunciation ?? null,
    };
  }));

  const folders = (foldersResult.data ?? []) as SavedFolder[];
  const memberships = (itemsResult.data ?? []) as SavedMembership[];

  return <main className={styles.page}>
    <nav className={styles.breadcrumb}>
      <Link href={back}>{vi ? "Tài khoản" : "Account"}</Link>
      <span aria-hidden="true">/</span>
      <span>{vi ? "Từ vựng đã lưu" : "Saved vocabulary"}</span>
    </nav>
    <header className={styles.heading}>
      <span className={styles.eyebrow}>YunChinese · {vi ? "Từ vựng" : "Vocabulary"}</span>
      <h1>{vi ? "Thư viện từ vựng của tôi" : "My saved vocabulary"}</h1>
      <p>{vi
        ? "Lưu từ vào thư viện, rồi tự sắp xếp vào các thư mục theo mục đích của bạn."
        : "Save words, then organize them into your own folders."}</p>
    </header>
    <SavedVocabularyManager
      locale={locale}
      initialFolders={folders}
      initialMemberships={memberships}
      initialWords={words.filter((word) => word.lexicalEntryId && word.publicId)}
    />
  </main>;
}
