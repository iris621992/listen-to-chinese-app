"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import styles from "@/app/auth/auth.module.css";
import { getBrowserAuthClient } from "@/lib/supabase/authBrowser";

const BUCKET = "learner-avatars";
const MAX_AVATAR_BYTES = 2 * 1024 * 1024;
const EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

type Props = {
  locale: "vi" | "en";
  initialName: string;
  initialAvatarPath: string | null;
};
type Notice = { kind: "success" | "error"; message: string };

export default function ProfileEditor({ locale, initialName, initialAvatarPath }: Props) {
  const vi = locale === "vi";
  const [name, setName] = useState(initialName);
  const [avatarSrc, setAvatarSrc] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState<"name" | "avatar" | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const fileInput = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!initialAvatarPath) return;
    let active = true;
    async function loadPrivateAvatar() {
      const client = getBrowserAuthClient();
      const { data: auth, error: authError } = await client.auth.getUser();
      if (authError || !auth.user || !initialAvatarPath?.startsWith(auth.user.id + "/")) return;
      const { data, error } = await client.storage.from(BUCKET).createSignedUrl(initialAvatarPath, 600);
      if (active && !error && data?.signedUrl) setAvatarSrc(data.signedUrl);
    }
    void loadPrivateAvatar().catch(() => { /* Avatar is optional. */ });
    return () => { active = false; };
  }, [initialAvatarPath]);

  async function saveName(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const cleanName = name.trim().replace(/\s+/g, " ");
    if (!cleanName || cleanName.length > 60) {
      setNotice({ kind: "error", message: vi ? "Tên hiển thị cần từ 1 đến 60 ký tự." : "Use 1–60 characters for your display name." });
      return;
    }
    setBusy("name");
    setNotice(null);
    try {
      const client = getBrowserAuthClient();
      const { data: auth, error: authError } = await client.auth.getUser();
      if (authError || !auth.user) throw new Error("session");
      // Create the user's row on first save; keep other profile fields unchanged.
      const { error } = await client.from("profiles").upsert(
        { user_id: auth.user.id, display_name: cleanName },
        { onConflict: "user_id" },
      );
      if (error) throw error;
      setName(cleanName);
      setNotice({ kind: "success", message: vi ? "Đã lưu tên hiển thị." : "Display name saved." });
    } catch {
      setNotice({ kind: "error", message: vi ? "Không thể lưu tên. Vui lòng đăng nhập lại và thử lại." : "Unable to save the name. Please sign in and try again." });
    } finally {
      setBusy(null);
    }
  }

  async function uploadAvatar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !file) return;
    const extension = EXTENSIONS[file.type];
    if (!extension || file.size < 1 || file.size > MAX_AVATAR_BYTES) {
      setNotice({ kind: "error", message: vi ? "Chỉ chọn ảnh JPEG, PNG hoặc WebP tối đa 2 MB." : "Choose a JPEG, PNG or WebP image up to 2 MB." });
      return;
    }
    setBusy("avatar");
    setNotice(null);
    try {
      const client = getBrowserAuthClient();
      const { data: auth, error: authError } = await client.auth.getUser();
      if (authError || !auth.user) throw new Error("session");
      // Private bucket RLS requires a single user-id folder. Never use the original filename.
      const path = auth.user.id + "/" + crypto.randomUUID() + "." + extension;
      const { error: uploadError } = await client.storage.from(BUCKET).upload(path, file, {
        contentType: file.type,
        upsert: false,
      });
      if (uploadError) throw uploadError;

      // Store a private object key, not an expiring signed URL.
      const { error: profileError } = await client.from("profiles").upsert(
        { user_id: auth.user.id, avatar_url: path },
        { onConflict: "user_id" },
      );
      if (profileError) {
        // Only remove the new object made by this failed attempt.
        await client.storage.from(BUCKET).remove([path]);
        throw profileError;
      }
      const { data: signed, error: signedError } = await client.storage
        .from(BUCKET).createSignedUrl(path, 600);
      setAvatarSrc(!signedError && signed?.signedUrl ? signed.signedUrl : null);
      setFile(null);
      if (fileInput.current) fileInput.current.value = "";
      setNotice({
        kind: "success",
        message: vi
          ? "Đã lưu ảnh đại diện. Nếu chưa thấy ảnh, tải lại trang."
          : "Profile picture saved. Refresh the page if it is not visible.",
      });
    } catch {
      setNotice({ kind: "error", message: vi ? "Không thể tải ảnh. Vui lòng thử lại." : "Unable to upload the picture. Please try again." });
    } finally {
      setBusy(null);
    }
  }

  return (
    <section className={styles.profileSection} aria-label={vi ? "Chỉnh sửa hồ sơ" : "Edit profile"}>
      <form className={styles.form} onSubmit={saveName}>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="learner-display-name">
            {vi ? "Tên hiển thị" : "Display name"}
          </label>
          <input
            id="learner-display-name"
            className={styles.input}
            value={name}
            onChange={event => setName(event.target.value)}
            maxLength={60}
            autoComplete="nickname"
            required
          />
        </div>
        <button type="submit" className={styles.button} disabled={busy !== null}>
          {busy === "name" ? (vi ? "Đang lưu…" : "Saving…") : (vi ? "Lưu tên" : "Save name")}
        </button>
      </form>

      <form className={styles.form} onSubmit={uploadAvatar}>
        <div className={styles.avatarRow}>
          {avatarSrc ? (
            <img className={styles.avatarImage} src={avatarSrc} alt={vi ? "Ảnh đại diện" : "Profile picture"} width={80} height={80} />
          ) : (
            <div className={styles.avatarPlaceholder} aria-hidden="true">
              {name.trim().charAt(0).toUpperCase() || "云"}
            </div>
          )}
          <div className={styles.avatarText}>
            <label className={styles.label} htmlFor="learner-avatar">
              {vi ? "Ảnh đại diện" : "Profile picture"}
            </label>
            <p className={styles.avatarHelp}>
              {vi ? "JPEG, PNG hoặc WebP; tối đa 2 MB." : "JPEG, PNG or WebP; 2 MB maximum."}
            </p>
          </div>
        </div>
        <input
          id="learner-avatar"
          ref={fileInput}
          className={styles.input}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={event => setFile(event.currentTarget.files?.[0] ?? null)}
        />
        <button type="submit" className={styles.button} disabled={busy !== null || !file}>
          {busy === "avatar" ? (vi ? "Đang tải ảnh…" : "Uploading…") : (vi ? "Lưu ảnh đại diện" : "Save profile picture")}
        </button>
      </form>
      {notice ? (
        <p role={notice.kind === "error" ? "alert" : "status"}
          className={notice.kind === "error" ? styles.error : styles.notice}>
          {notice.message}
        </p>
      ) : null}
    </section>
  );
}
