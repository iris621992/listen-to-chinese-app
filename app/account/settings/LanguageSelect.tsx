"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import type { AccountLocale } from "@/lib/auth/accountLocale";
import { enabledInterfaceLocales } from "@/lib/interfaceLocaleRegistry";
import styles from "../Account.module.css";

// The shared registry names each language in its own words, so learners can find theirs in any
// interface. Its flag is dropped because Windows shows flags as two letters. Arabic stays hidden
// until the right-to-left pass, as in the header.
const languages = enabledInterfaceLocales
  .filter(({ code }) => code !== "ar")
  .map(({ code, label }) => ({ code, name: label.replace(/^\P{L}+/u, "") }));

export default function LanguageSelect({ locale, label }: { locale: AccountLocale; label: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return <select className={styles.select} aria-label={label} value={locale} disabled={pending}
    onChange={(event) => {
      const code = event.target.value;
      start(() => router.push(`/account/settings?uiLang=${encodeURIComponent(code)}`));
    }}>
    {languages.map(({ code, name }) => <option key={code} value={code} lang={code}>{name}</option>)}
  </select>;
}
