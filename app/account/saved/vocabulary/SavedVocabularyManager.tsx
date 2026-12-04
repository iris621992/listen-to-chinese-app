"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { getBrowserAuthClient } from "@/lib/supabase/authBrowser";
import styles from "./SavedVocabulary.module.css";

export type SavedFolder = { id: string; folder_name: string; family_code: string };
export type SavedMembership = { folder_id: string; lexical_entry_id: string };
export type SavedWord = {
  lexicalEntryId: string;
  publicId: string;
  displayForm: string | null;
  pronunciation: string | null;
};
type Props = {
  locale: "vi" | "en";
  initialFolders: SavedFolder[];
  initialMemberships: SavedMembership[];
  initialWords: SavedWord[];
};

export default function SavedVocabularyManager({
  locale, initialFolders, initialMemberships, initialWords,
}: Props) {
  const vi = locale === "vi";
  const router = useRouter();
  const [folders, setFolders] = useState(initialFolders);
  const [memberships, setMemberships] = useState(initialMemberships);
  const [words, setWords] = useState(initialWords);
  const [selectedFolder, setSelectedFolder] = useState<string | null>(null);
  const [newName, setNewName] = useState("");
  const [editingFolder, setEditingFolder] = useState<string | null>(null);
  const [editedName, setEditedName] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ success: boolean; text: string } | null>(null);

  useEffect(() => {
    setFolders(initialFolders);
    setMemberships(initialMemberships);
    setWords(initialWords);
  }, [initialFolders, initialMemberships, initialWords]);

  async function write(action: (userId: string) => Promise<void>, success: string) {
    if (busy) return;
    setBusy(true);
    setNotice(null);
    try {
      const { data: auth, error: authError } = await getBrowserAuthClient().auth.getUser();
      if (authError || !auth.user) throw new Error("session");
      await action(auth.user.id);
      setNotice({ success: true, text: success });
      router.refresh();
    } catch {
      setNotice({ success: false, text: vi
        ? "Không thể cập nhật thư viện. Vui lòng thử lại."
        : "Unable to update the library. Please try again." });
    } finally {
      setBusy(false);
    }
  }

  function validName(value: string): string | null {
    const name = value.trim().replace(/\s+/g, " ");
    return name.length > 0 && name.length <= 80 ? name : null;
  }

  function createFolder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = validName(newName);
    if (!name) {
      setNotice({ success: false, text: vi ? "Tên thư mục cần từ 1–80 ký tự." : "Folder name must be 1–80 characters." });
      return;
    }
    void write(async (uid) => {
      const { data, error } = await getBrowserAuthClient().from("saved_library_folders")
        .insert({ user_id: uid, folder_name: name, family_code: "vocabulary" })
        .select("id,folder_name,family_code").single();
      if (error || !data) throw error ?? new Error("folder");
      setFolders((previous) => [...previous, data]);
      setNewName("");
    }, vi ? "Đã tạo thư mục." : "Folder created.");
  }

  function renameFolder(event: FormEvent<HTMLFormElement>, id: string) {
    event.preventDefault();
    const name = validName(editedName);
    if (!name) {
      setNotice({ success: false, text: vi ? "Tên thư mục cần từ 1–80 ký tự." : "Folder name must be 1–80 characters." });
      return;
    }
    void write(async (uid) => {
      const { data, error } = await getBrowserAuthClient().from("saved_library_folders")
        .update({ folder_name: name }).eq("id", id).eq("user_id", uid)
        .select("id").single();
      if (error || !data) throw error ?? new Error("rename");
      setFolders((previous) => previous.map((folder) => folder.id === id
        ? { ...folder, folder_name: name } : folder));
      setEditingFolder(null);
    }, vi ? "Đã đổi tên thư mục." : "Folder renamed.");
  }

  function deleteFolder(id: string) {
    const folder = folders.find((item) => item.id === id);
    if (!folder || !window.confirm(vi
      ? "Xóa thư mục này? Các từ vẫn được giữ trong thư viện."
      : "Delete this folder? Saved words will remain in your library.")) return;
    void write(async (uid) => {
      const { data, error } = await getBrowserAuthClient().from("saved_library_folders")
        .delete().eq("id", id).eq("user_id", uid).select("id").single();
      if (error || !data) throw error ?? new Error("delete folder");
      setFolders((previous) => previous.filter((item) => item.id !== id));
      setMemberships((previous) => previous.filter((item) => item.folder_id !== id));
      if (selectedFolder === id) setSelectedFolder(null);
      setEditingFolder(null);
    }, vi ? "Đã xóa thư mục. Từ đã lưu vẫn được giữ." : "Folder deleted. Saved words are retained.");
  }

  function toggleMembership(wordId: string, folderId: string, checked: boolean) {
    const folder = folders.find((item) => item.id === folderId);
    if (!folder || folder.family_code !== "vocabulary"
        || !words.some((word) => word.lexicalEntryId === wordId)) return;
    void write(async (uid) => {
      const client = getBrowserAuthClient();
      if (checked) {
        const { data, error } = await client.from("saved_library_vocabulary_folder_items")
          .insert({ user_id: uid, lexical_entry_id: wordId, folder_id: folderId, family_code: "vocabulary" })
          .select("folder_id").single();
        if (error || !data) throw error ?? new Error("assign folder");
        setMemberships((previous) => [...previous, { folder_id: folderId, lexical_entry_id: wordId }]);
      } else {
        const { data, error } = await client.from("saved_library_vocabulary_folder_items")
          .delete().eq("user_id", uid).eq("folder_id", folderId)
          .eq("lexical_entry_id", wordId).select("folder_id").single();
        if (error || !data) throw error ?? new Error("remove folder");
        setMemberships((previous) => previous.filter((item) =>
          !(item.folder_id === folderId && item.lexical_entry_id === wordId)));
      }
    }, vi ? "Đã cập nhật thư mục." : "Folder assignment updated.");
  }

  function unsaveWord(wordId: string) {
    if (!window.confirm(vi
      ? "Bỏ lưu từ này? Từ sẽ được gỡ khỏi mọi thư mục của bạn."
      : "Unsave this word? It will be removed from all your folders.")) return;
    void write(async (uid) => {
      const { data, error } = await getBrowserAuthClient().from("saved_library_vocabulary")
        .delete().eq("user_id", uid).eq("lexical_entry_id", wordId)
        .select("lexical_entry_id").single();
      if (error || !data) throw error ?? new Error("unsave");
      setWords((previous) => previous.filter((item) => item.lexicalEntryId !== wordId));
      setMemberships((previous) => previous.filter((item) => item.lexical_entry_id !== wordId));
    }, vi ? "Đã bỏ lưu từ." : "Word removed from saved library.");
  }

  const visibleWords = selectedFolder
    ? words.filter((word) => memberships.some((item) =>
      item.folder_id === selectedFolder && item.lexical_entry_id === word.lexicalEntryId))
    : words;

  return <div className={styles.layout}>
    <aside className={styles.sidebar} aria-label={vi ? "Thư mục từ vựng" : "Vocabulary folders"}>
      <button type="button" className={styles.folderTab}
        aria-pressed={selectedFolder === null} onClick={() => setSelectedFolder(null)}>
        {vi ? "Tất cả từ đã lưu" : "All saved words"}
        <span>{words.length}</span>
      </button>
      <h2>{vi ? "Thư mục từ vựng" : "Vocabulary folders"}</h2>
      <p className={styles.note}>{vi
        ? "Mỗi thư mục chỉ chứa từ vựng, không trộn với ngữ pháp hay kiến thức khác."
        : "These folders contain vocabulary only, not grammar or other knowledge."}</p>
      <div className={styles.folderList}>
        {folders.map((folder) => <div key={folder.id} className={styles.folderRow}>
          <button type="button" className={styles.folderTab}
            aria-pressed={selectedFolder === folder.id}
            onClick={() => setSelectedFolder(folder.id)}>
            <span>{folder.folder_name}</span>
            <span>{memberships.filter((m) => m.folder_id === folder.id
              && words.some((word) => word.lexicalEntryId === m.lexical_entry_id)).length}</span>
          </button>
          <div className={styles.folderControls}>
            <button type="button" disabled={busy} onClick={() => {
              setEditingFolder(folder.id);
              setEditedName(folder.folder_name);
            }}>{vi ? "Đổi tên" : "Rename"}</button>
            <button type="button" disabled={busy} onClick={() => deleteFolder(folder.id)}>
              {vi ? "Xóa" : "Delete"}
            </button>
          </div>
          {editingFolder === folder.id ? <form className={styles.inlineForm}
            onSubmit={(event) => renameFolder(event, folder.id)}>
            <label htmlFor={"rename-" + folder.id}>{vi ? "Tên mới" : "New name"}</label>
            <input id={"rename-" + folder.id} value={editedName} maxLength={80}
              onChange={(event) => setEditedName(event.target.value)} required />
            <button type="submit" disabled={busy}>{vi ? "Lưu" : "Save"}</button>
            <button type="button" onClick={() => setEditingFolder(null)}>{vi ? "Hủy" : "Cancel"}</button>
          </form> : null}
        </div>)}
      </div>
      <form className={styles.newFolderForm} onSubmit={createFolder}>
        <label htmlFor="saved-folder-name">{vi ? "Tạo thư mục mới" : "Create a folder"}</label>
        <div className={styles.newFolderRow}>
          <input id="saved-folder-name" type="text" maxLength={80} required
            value={newName} onChange={(event) => setNewName(event.target.value)}
            placeholder={vi ? "Ví dụ: Ẩm thực" : "e.g. Food"} />
          <button type="submit" disabled={busy}>{vi ? "Tạo" : "Create"}</button>
        </div>
      </form>
    </aside>
    <section className={styles.contents} aria-label={vi ? "Danh sách từ đã lưu" : "Saved word list"}>
      <div className={styles.sectionHeading}>
        <h2>{selectedFolder
          ? folders.find((folder) => folder.id === selectedFolder)?.folder_name
            ?? (vi ? "Thư mục" : "Folder")
          : vi ? "Từ vựng đã lưu" : "Saved vocabulary"}</h2>
        <span>{visibleWords.length} {vi ? "từ" : "words"}</span>
      </div>
      {notice ? <p role={notice.success ? "status" : "alert"}
        className={notice.success ? styles.notice : styles.error}>{notice.text}</p> : null}
      {visibleWords.length === 0 ? (
        <p className={styles.empty}>{vi
          ? "Chưa có từ trong mục này. Mở một bài từ vựng và chọn “Lưu từ” để bắt đầu."
          : "No words in this folder yet. Open a vocabulary entry and select “Save word”."}</p>
      ) : <ul className={styles.wordList}>
        {visibleWords.map((word) => <li key={word.lexicalEntryId} className={styles.wordCard}>
          <div className={styles.wordHead}>
            <div>
              {word.displayForm ? <Link className={styles.wordLink}
                href={"/knowledge/vocabulary/" + encodeURIComponent(word.publicId)
                  + (vi ? "?uiLang=vi" : "")}>{word.displayForm}</Link>
                : <strong>{vi ? "Tạm thời không khả dụng" : "Temporarily unavailable"}</strong>}
              {word.pronunciation ? <span className={styles.pinyin}>{word.pronunciation}</span> : null}
            </div>
            <button className={styles.unsave} type="button" disabled={busy}
              onClick={() => unsaveWord(word.lexicalEntryId)}>{vi ? "Bỏ lưu" : "Unsave"}</button>
          </div>
          {folders.length > 0 ? <fieldset className={styles.membership}>
            <legend>{vi ? "Lưu trong thư mục" : "Place in folders"}</legend>
            {folders.map((folder) => <label key={folder.id} className={styles.folderCheckbox}>
              <input type="checkbox" disabled={busy}
                checked={memberships.some((m) => m.folder_id === folder.id
                  && m.lexical_entry_id === word.lexicalEntryId)}
                onChange={(event) => toggleMembership(word.lexicalEntryId, folder.id, event.target.checked)} />
              <span>{folder.folder_name}</span>
            </label>)}
          </fieldset> : <p className={styles.note}>{vi
            ? "Tạo thư mục bên cạnh nếu bạn muốn phân loại từ."
            : "Create a folder to organize this word."}</p>}
        </li>)}
      </ul>}
    </section>
  </div>;
}
