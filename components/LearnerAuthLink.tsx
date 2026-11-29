"use client";

import Link from "next/link";
import type { AuthChangeEvent, Session } from "@supabase/supabase-js";
import { useEffect, useState } from "react";
import { getBrowserAuthClient } from "@/lib/supabase/authBrowser";
import styles from "./Header.module.css";

type Props = {
  signIn: string;
  account: string;
  hrefFor: (path: string) => string;
  className: string;
  onNavigate?: () => void;
};
type VisibleIdentity = { label: string; avatarUrl: string | null };

export function LearnerAuthLink({ signIn, account, hrefFor, className, onNavigate }: Props) {
  const [signedIn, setSignedIn] = useState(false);
  const [identity, setIdentity] = useState<VisibleIdentity | null>(null);

  useEffect(() => {
    let active = true;
    let requestVersion = 0;
    const client = getBrowserAuthClient();
    const auth = client.auth;

    async function refreshIdentity() {
      const version = ++requestVersion;
      try {
        // Verify the current session before reading any private learner profile.
        const { data: authData, error: authError } = await auth.getUser();
        if (!active || version !== requestVersion) return;
        const user = authError ? null : authData.user;
        if (!user) {
          setSignedIn(false);
          setIdentity(null);
          return;
        }
        setSignedIn(true);
        const fallbackName = user.email?.split("@")[0] || account;
        const { data: profile, error: profileError } = await client
          .from("profiles")
          .select("display_name,avatar_url")
          .eq("user_id", user.id)
          .maybeSingle();
        if (!active || version !== requestVersion) return;
        const savedName = !profileError && typeof profile?.display_name === "string"
          ? profile.display_name.trim() : "";
        const label = savedName || fallbackName;

        // The private bucket requires the exact signed-in user's object folder.
        const path = !profileError && typeof profile?.avatar_url === "string"
          ? profile.avatar_url : null;
        let avatarUrl: string | null = null;
        if (path?.startsWith(user.id + "/") && path.slice(user.id.length + 1).length > 0
          && !path.slice(user.id.length + 1).includes("/")) {
          const { data, error } = await client.storage.from("learner-avatars")
            .createSignedUrl(path, 3600);
          if (!error && data?.signedUrl) avatarUrl = data.signedUrl;
        }
        if (!active || version !== requestVersion) return;
        setIdentity({ label, avatarUrl });
      } catch {
        if (!active || version !== requestVersion) return;
        setSignedIn(false);
        setIdentity(null);
      }
    }

    const { data: { subscription } } = auth.onAuthStateChange((_event: AuthChangeEvent, session: Session | null) => {
      if (!active) return;
      if (!session?.user?.id) {
        requestVersion++;
        setSignedIn(false);
        setIdentity(null);
        return;
      }
      // Supabase calls must not be awaited from the auth callback.
      setSignedIn(true);
      setTimeout(() => { if (active) void refreshIdentity(); }, 0);
    });
    void refreshIdentity();
    const onProfileUpdated = () => { void refreshIdentity(); };
    const onFocus = () => { void refreshIdentity(); };
    window.addEventListener("yunchinese:learner-profile-updated", onProfileUpdated);
    window.addEventListener("focus", onFocus);
    return () => {
      active = false;
      requestVersion++;
      subscription.unsubscribe();
      window.removeEventListener("yunchinese:learner-profile-updated", onProfileUpdated);
      window.removeEventListener("focus", onFocus);
    };
  }, [account]);

  const label = identity?.label || account;
  return (
    <Link
      className={signedIn ? [className, styles.accountIdentityLink].join(" ") : className}
      href={hrefFor(signedIn ? "/account" : "/login")}
      onClick={onNavigate}
      title={signedIn ? label : undefined}
      aria-label={signedIn ? account + ": " + label : signIn}
    >
      {signedIn ? (
        <>
          {identity?.avatarUrl ? (
            <img className={styles.headerUserAvatar} src={identity.avatarUrl} alt="" width={30} height={30} />
          ) : (
            <span className={styles.headerUserFallback} aria-hidden="true">
              {label.trim().charAt(0).toUpperCase() || "云"}
            </span>
          )}
          <span className={styles.headerUserName}>{label}</span>
        </>
      ) : signIn}
    </Link>
  );
}
