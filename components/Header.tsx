"use client";

import Image from "next/image";
import Link from "next/link";
import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  enabledInterfaceLocales,
  resolveInterfaceLocale,
  type InterfaceTextDirection,
} from "@/lib/interfaceLocaleRegistry";
import {
  KNOWLEDGE_LANGUAGE_PARAM,
  VOCABULARY_LOCALE_CHANGE_EVENT,
  isKnowledgeLanguageValue,
} from "@/lib/knowledgeLanguage";
import {
  INTERFACE_LOCALE_PARAM,
  PROFICIENCY_LEVEL_PARAM,
  PROFICIENCY_LEVEL_SYSTEM_PARAM,
} from "@/lib/proficiencyContext";
import styles from "./Header.module.css";
import { LearnerAuthLink } from "./LearnerAuthLink";
import { usePagePath, usePageQuery } from "./usePageAddress";

type HeaderLabels = {
  home: string;
  knowledge: string;
  practice: string;
  language: string;
  menu: string;
  closeMenu: string;
  brandTagline: string;
  signIn: string;
  account: string;
};

const HEADER_LABELS: Record<string, HeaderLabels> = {
  en: {
    home: "Home",
    knowledge: "Knowledge",
    practice: "Practice",
    language: "Language",
    menu: "Menu",
    closeMenu: "Close menu",
    brandTagline: "Chinese learning library",
    signIn: "Sign in",
    account: "Account",
  },
  vi: {
    home: "Trang chủ",
    knowledge: "Kiến thức",
    practice: "Bài tập",
    language: "Ngôn ngữ",
    menu: "Menu",
    closeMenu: "Đóng menu",
    brandTagline: "Thư viện tiếng Trung",
    signIn: "Đăng nhập",
    account: "Tài khoản",
  },
  ar: {
    home: "الرئيسية",
    knowledge: "المعرفة",
    practice: "التدريب",
    language: "اللغة",
    menu: "القائمة",
    closeMenu: "إغلاق القائمة",
    brandTagline: "مكتبة لتعلّم الصينية",
    signIn: "تسجيل الدخول",
    account: "الحساب",
  },
};

const labelsFor = (code: string) => HEADER_LABELS[code] ?? HEADER_LABELS.en;

// Arabic remains available in the locale foundation but is intentionally hidden
// from learner-facing selection until the post-beta RTL pass.
const visibleInterfaceLocales = enabledInterfaceLocales.filter((locale) => locale.code !== "ar");

const PRIMARY_DESTINATIONS = [
  { key: "home", path: "/" },
  { key: "knowledge", path: "/knowledge" },
  { key: "practice", path: "/practice" },
] as const;

function contextHref(path: string, params: string) {
  const current = new URLSearchParams(params);
  const next = new URLSearchParams();
  const hasUiLang = current.has(INTERFACE_LOCALE_PARAM);
  const uiLang = current.get(INTERFACE_LOCALE_PARAM);
  const lang = current.get("lang");
  const knowledgeLanguage = current.get(KNOWLEDGE_LANGUAGE_PARAM);
  const levelSystem = current.get(PROFICIENCY_LEVEL_SYSTEM_PARAM);
  const level = current.get(PROFICIENCY_LEVEL_PARAM);
  if (hasUiLang) next.set(INTERFACE_LOCALE_PARAM, uiLang ?? "");
  if (lang) next.set("lang", lang);
  if (path.startsWith("/knowledge") && isKnowledgeLanguageValue(knowledgeLanguage)) {
    next.set(KNOWLEDGE_LANGUAGE_PARAM, knowledgeLanguage);
  }
  if (levelSystem) next.set(PROFICIENCY_LEVEL_SYSTEM_PARAM, levelSystem);
  if (level) next.set(PROFICIENCY_LEVEL_PARAM, level);
  const query = next.toString();
  return query ? `${path}?${query}` : path;
}

function isActiveDestination(pathname: string, destinationPath: string) {
  if (destinationPath === "/") return pathname === "/";
  return pathname === destinationPath || pathname.startsWith(`${destinationPath}/`);
}

function ChevronDown() {
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 12 12" className={styles.chevron}>
      <path d="M3 4.5 6 7.5 9 4.5" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.6" />
    </svg>
  );
}

function MenuIcon() {
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24">
      <path d="M4 7h16M4 12h16M4 17h16" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24">
      <path d="m6 6 12 12M18 6 6 18" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
    </svg>
  );
}

function HeaderContent({
  pathname,
  interfaceLocaleCode,
  interfaceDirection,
  hrefFor,
  onLanguageChange,
}: {
  pathname: string;
  interfaceLocaleCode: string;
  interfaceDirection: InterfaceTextDirection;
  hrefFor: (path: string) => string;
  onLanguageChange?: (interfaceLocaleCode: string) => void;
}) {
  const labels = labelsFor(interfaceLocaleCode);
  const headerInnerRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);
  const menuTriggerRef = useRef<HTMLButtonElement>(null);
  const drawerPanelRef = useRef<HTMLDivElement>(null);
  const [compactNav, setCompactNav] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const drawerId = "learner-navigation-drawer";

  useEffect(() => {
    function applyCompactMode(next: boolean) {
      setCompactNav(next);
      if (!next) setDrawerOpen(false);
    }

    function updateCompactMode() {
      const viewportWidth = window.innerWidth;
      if (viewportWidth <= 899) {
        applyCompactMode(true);
        return;
      }
      if (viewportWidth >= 1180) {
        applyCompactMode(false);
        return;
      }
      const available = headerInnerRef.current?.clientWidth ?? 0;
      const required = measureRef.current?.scrollWidth ?? Number.POSITIVE_INFINITY;
      applyCompactMode(required + 8 > available);
    }

    const frame = window.requestAnimationFrame(updateCompactMode);
    window.addEventListener("resize", updateCompactMode);
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(updateCompactMode);
    if (headerInnerRef.current) observer?.observe(headerInnerRef.current);
    if (measureRef.current) observer?.observe(measureRef.current);

    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("resize", updateCompactMode);
      observer?.disconnect();
    };
  }, [interfaceLocaleCode]);

  useEffect(() => {
    if (!drawerOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    drawerPanelRef.current?.querySelector<HTMLElement>("button, a, select")?.focus();

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        setDrawerOpen(false);
        window.requestAnimationFrame(() => menuTriggerRef.current?.focus());
        return;
      }
      if (event.key !== "Tab") return;
      const focusable = drawerPanelRef.current?.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
      );
      if (!focusable || focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [drawerOpen]);

  const primaryLinks = PRIMARY_DESTINATIONS.map((destination) => {
    const active = isActiveDestination(pathname, destination.path);
    return (
      <Link
        key={destination.key}
        href={hrefFor(destination.path)}
        aria-current={active ? "page" : undefined}
        className={styles.primaryLink}
        onClick={() => setDrawerOpen(false)}
      >
        {labels[destination.key]}
      </Link>
    );
  });

  return (
    <header dir={interfaceDirection} className={styles.header} data-compact-nav={compactNav ? "true" : "false"}>
      <div ref={headerInnerRef} className={styles.inner}>
        <Link href={hrefFor("/")} className={styles.brand} aria-label="YunChinese home">
          <span className={styles.brandMark} aria-hidden="true">
            <Image src="/brand/yunchinese-logo.png" alt="" width={78} height={78} priority className={styles.brandLogo} />
          </span>
          <span className={styles.brandCopy}>
            <strong>YunChinese</strong>
            <small>{labels.brandTagline}</small>
          </span>
        </Link>

        <div className={`${styles.full} ${compactNav ? styles.hiddenFull : ""}`} aria-hidden={compactNav ? true : undefined}>
          <nav aria-label="Primary" className={styles.primaryNav}>{primaryLinks}</nav>
          <div className={styles.utilities} aria-label="Interface controls">
            <label className={styles.languageControl}>
              <span className={styles.srOnly}>{labels.language}</span>
              <span className={styles.selectShell}>
                <select aria-label={labels.language} value={interfaceLocaleCode} onChange={(event) => onLanguageChange?.(event.target.value)}>
                  {visibleInterfaceLocales.map((locale) => (
                    <option key={locale.code} value={locale.code}>{locale.code.toUpperCase()}</option>
                  ))}
                </select>
                <ChevronDown />
              </span>
            </label>
            <LearnerAuthLink className={styles.signIn} signIn={labels.signIn} account={labels.account} hrefFor={hrefFor} />
          </div>
        </div>

        <button
          ref={menuTriggerRef}
          type="button"
          className={`${styles.menuTrigger} ${compactNav ? styles.menuTriggerVisible : ""}`}
          aria-label={labels.menu}
          aria-expanded={drawerOpen}
          aria-controls={drawerId}
          onClick={() => setDrawerOpen(true)}
        >
          <MenuIcon />
        </button>

        <div ref={measureRef} className={styles.measure} aria-hidden="true">
          <span className={styles.measureBrand}><span className={styles.measureMark} /><span><strong>YunChinese</strong><small>{labels.brandTagline}</small></span></span>
          <span className={styles.measureNav}>{PRIMARY_DESTINATIONS.map((destination) => <span key={destination.key}>{labels[destination.key]}</span>)}</span>
          <span className={styles.measureUtility}>{interfaceLocaleCode.toUpperCase()}</span>
          <span className={styles.measureSignIn}>{labels.signIn}</span>
        </div>
      </div>

      {drawerOpen ? (
        <div id={drawerId} className={styles.drawer} role="dialog" aria-modal="true" aria-label={labels.menu}>
          <button type="button" className={styles.drawerBackdrop} aria-label={labels.closeMenu} onClick={() => setDrawerOpen(false)} />
          <div ref={drawerPanelRef} className={styles.drawerPanel}>
            <div className={styles.drawerHead}>
              <span className={styles.drawerBrand}>
                <Image src="/brand/yunchinese-logo.png" alt="" width={36} height={36} />
                <strong>YunChinese</strong>
              </span>
              <button type="button" className={styles.drawerClose} aria-label={labels.closeMenu} onClick={() => setDrawerOpen(false)}><CloseIcon /></button>
            </div>
            <div className={styles.drawerAccountBlock}>
              <LearnerAuthLink className={styles.drawerAccount} signIn={labels.signIn} account={labels.account} hrefFor={hrefFor} onNavigate={() => setDrawerOpen(false)} />
            </div>
            <nav aria-label={labels.menu} className={styles.drawerNav}>{primaryLinks}</nav>
            <div className={styles.drawerControls}>
              <label className={styles.drawerControl}>
                <span>{labels.language}</span>
                <span className={styles.selectShell}>
                  <select aria-label={labels.language} value={interfaceLocaleCode} onChange={(event) => onLanguageChange?.(event.target.value)}>
                    {visibleInterfaceLocales.map((locale) => <option key={locale.code} value={locale.code}>{locale.code.toUpperCase()}</option>)}
                  </select>
                  <ChevronDown />
                </span>
              </label>
            </div>
          </div>
        </div>
      ) : null}
    </header>
  );
}

function LocalizedHeader() {
  const pathname = usePagePath();
  const router = useRouter();
  const searchParams = usePageQuery();
  const interfaceLocale = resolveInterfaceLocale(searchParams.get(INTERFACE_LOCALE_PARAM), searchParams.get("lang"));
  const hrefFor = (path: string) => contextHref(path, searchParams.toString());

  useEffect(() => {
    document.documentElement.lang = interfaceLocale.code;
    document.documentElement.dir = interfaceLocale.direction;
  }, [interfaceLocale.code, interfaceLocale.direction]);

  function handleLanguageChange(nextInterfaceLocaleCode: string) {
    if (!visibleInterfaceLocales.some((locale) => locale.code === nextInterfaceLocaleCode)) return;
    const pathParts = pathname.split("/");
    const isVocabularyDraftPreview = pathParts.length === 3
      && pathParts[1] === "preview"
      && pathParts[2] === "vocabulary";
    const isCharacterDraftPreview = pathParts.length === 3
      && pathParts[1] === "preview"
      && pathParts[2] === "character-detail-v1";
    const nextSearchParams = new URLSearchParams(searchParams.toString());
    nextSearchParams.set(INTERFACE_LOCALE_PARAM, nextInterfaceLocaleCode);
    nextSearchParams.set("lang", nextInterfaceLocaleCode);
    if (
      !(pathname.startsWith("/knowledge") || isVocabularyDraftPreview || isCharacterDraftPreview)
      || !isKnowledgeLanguageValue(nextSearchParams.get(KNOWLEDGE_LANGUAGE_PARAM))
    ) {
      nextSearchParams.delete(KNOWLEDGE_LANGUAGE_PARAM);
    }
    nextSearchParams.delete("cursor");
    const query = nextSearchParams.toString();
    const destination = query ? `${pathname}?${query}` : pathname;
    // Both public Vocabulary Detail and its shared-renderer Draft Preview
    // retain the current reading position when switching between VI and EN.
    // Other destinations keep the established scroll-to-top behavior.
    const isVocabularyDetail = pathParts.length === 4
      && pathParts[1] === "knowledge"
      && pathParts[2] === "vocabulary"
      && /^vocab_[a-f0-9]{64}$|%|[^\x00-\x7F]/u.test(pathParts[3]);
    const isCharacterDetail = pathParts.length === 4
      && pathParts[1] === "knowledge"
      && pathParts[2] === "characters";
    const isViEnSwitch =
      (interfaceLocale.code === "vi" || interfaceLocale.code === "en")
      && (nextInterfaceLocaleCode === "vi" || nextInterfaceLocaleCode === "en");
    if ((isVocabularyDetail || isVocabularyDraftPreview) && isViEnSwitch) {
      window.dispatchEvent(new Event(VOCABULARY_LOCALE_CHANGE_EVENT));
      router.push(`${destination}${window.location.hash}`, { scroll: false });
    } else if ((isCharacterDetail || isCharacterDraftPreview) && isViEnSwitch) {
      router.push(`${destination}${window.location.hash}`, { scroll: false });
    } else {
      router.push(destination);
    }
  }

  return (
    <HeaderContent
      key={pathname}
      pathname={pathname}
      interfaceLocaleCode={interfaceLocale.code}
      interfaceDirection={interfaceLocale.direction}
      hrefFor={hrefFor}
      onLanguageChange={handleLanguageChange}
    />
  );
}

const fallbackHref = (path: string) => path;
const fallbackInterfaceLocale = resolveInterfaceLocale(null, null);

export function Header() {
  return (
    <Suspense
      fallback={(
        <HeaderContent
          pathname="/"
          interfaceLocaleCode={fallbackInterfaceLocale.code}
          interfaceDirection={fallbackInterfaceLocale.direction}
          hrefFor={fallbackHref}
        />
      )}
    >
      <LocalizedHeader />
    </Suspense>
  );
}
