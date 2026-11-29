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
  const [savedName, setSavedName] = useState(initialName);
  const [editingName, setEditingName] = useState(false);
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
      setSavedName(cleanName);
      setEditingName(false);
      window.dispatchEvent(new Event("yunchinese:learner-profile-updated"));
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
      window.dispatchEvent(new Event("yunchinese:learner-profile-updated"));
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


  function cancelNameEdit() {
    setName(savedName);
    setEditingName(false);
    setNotice(null);
  }

  function cancelAvatarEdit() {
    setFile(null);
    if (fileInput.current) fileInput.current.value = "";
    setNotice(null);
  }

  return (
    <section className={styles.profileSection} aria-label={vi ? "Thông tin hồ sơ" : "Profile details"}>
      <div className={styles.profileRow}>
        <div className={styles.profileDisplay}>
          <span className={styles.profileCaption}>{vi ? "Tên hiển thị" : "Display name"}</span>
          {!editingName ? (
            <strong className={styles.profileValue}>
              {savedName || (vi ? "Chưa đặt tên" : "Not set")}
            </strong>
          ) : null}
        </div>
        {!editingName ? (
          <button
            type="button"
            className={styles.editButton}
            disabled={busy !== null}
            onClick={() => { setName(savedName); setEditingName(true); setNotice(null); }}
            aria-label={vi ? "Chỉnh sửa tên hiển thị" : "Edit display name"}
          >
            {savedName ? (vi ? "Chỉnh sửa" : "Edit") : (vi ? "Thêm tên" : "Add name")}
          </button>
        ) : null}
      </div>

      {editingName ? (
        <form className={styles.inlineEditForm} onSubmit={saveName}>
          <label className={styles.label} htmlFor="learner-display-name">
            {vi ? "Nhập tên hiển thị" : "Enter display name"}
          </label>
          <input
            id="learner-display-name"
            className={styles.input}
            value={name}
            onChange={event => setName(event.target.value)}
            maxLength={60}
            autoComplete="nickname"
            autoFocus
            required
          />
          <div className={styles.editActions}>
            <button type="submit" className={styles.smallPrimaryButton} disabled={busy !== null}>
              {busy === "name" ? (vi ? "Đang lưu…" : "Saving…") : (vi ? "Lưu tên" : "Save name")}
            </button>
            <button type="button" className={styles.smallSecondaryButton}
              disabled={busy !== null} onClick={cancelNameEdit}>
              {vi ? "Hủy" : "Cancel"}
            </button>
          </div>
        </form>
      ) : null}

      <div className={styles.avatarRow}>
        <button
          type="button"
          className={styles.avatarEditButton}
          onClick={() => fileInput.current?.click()}
          disabled={busy !== null}
          aria-label={vi ? "Chọn ảnh đại diện mới" : "Choose a new profile picture"}
          title={vi ? "Thay ảnh đại diện" : "Change profile picture"}
        >
          {avatarSrc ? (
            <img className={styles.avatarImage} src={avatarSrc}
              alt={vi ? "Ảnh đại diện hiện tại" : "Current profile picture"}
              width={80} height={80} />
          ) : (
            <span className={styles.avatarPlaceholder} aria-hidden="true">
              {savedName.trim().charAt(0).toUpperCase() || "云"}
            </span>
          )}
          <span className={styles.avatarCameraBadge} aria-hidden="true">
            <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 4h-4L8 7H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2-3Z"/>
              <circle cx="12" cy="13" r="3"/>
            </svg>
          </span>
        </button>
        <div className={styles.avatarText}>
          <p className={styles.profileCaption}>{vi ? "Ảnh đại diện" : "Profile picture"}</p>
          <p className={styles.avatarHelp}>
            {vi ? "Bấm vào ảnh để thay đổi." : "Click the picture to change it."}
          </p>
          <p className={styles.avatarHelp}>
            {vi ? "JPEG, PNG hoặc WebP · tối đa 2 MB" : "JPEG, PNG or WebP · max 2 MB"}
          </p>
        </div>
      </div>
      <form className={styles.avatarEditForm} onSubmit={uploadAvatar}>
        <input
          id="learner-avatar"
          ref={fileInput}
          className={styles.hiddenFileInput}
          type="file"
          aria-label={vi ? "Chọn ảnh đại diện" : "Choose profile picture"}
          accept="image/jpeg,image/png,image/webp"
          onChange={event => {
            setFile(event.currentTarget.files?.[0] ?? null);
            setNotice(null);
          }}
        />
        {file ? (
          <div className={styles.avatarPending}>
            <p className={styles.avatarFileName}>{file.name}</p>
            <div className={styles.editActions}>
              <button type="submit" className={styles.smallPrimaryButton} disabled={busy !== null}>
                {busy === "avatar" ? (vi ? "Đang tải ảnh…" : "Uploading…") : (vi ? "Lưu ảnh" : "Save picture")}
              </button>
              <button type="button" className={styles.smallSecondaryButton}
                disabled={busy !== null} onClick={cancelAvatarEdit}>
                {vi ? "Hủy" : "Cancel"}
              </button>
            </div>
          </div>
        ) : null}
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
