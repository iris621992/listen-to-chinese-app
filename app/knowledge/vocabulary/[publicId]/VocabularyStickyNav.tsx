"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { VOCABULARY_LOCALE_CHANGE_EVENT, type KnowledgeLanguage } from "@/lib/knowledgeLanguage";
import KnowledgeLanguageToggle from "./KnowledgeLanguageToggle";
import styles from "./VocabularyDetail.module.css";

type NavItem = {
  label: string;
  href: string;
  mobileOnly?: boolean;
};

type Props = {
  headword: string;
  pronunciation: string | null;
  activeReadingHref: string | null;
  readingsLabel: string;
  sectionsLabel: string;
  navItems: NavItem[];
  interfaceLocaleCode: string;
  knowledgeLanguage: KnowledgeLanguage;
  userLanguageLabel: string;
};

type StickyGeometry = {
  left: number;
  top: number;
  width: number;
};

function learnerHeaderOffset() {
  const headerBottom = document.querySelector("body > header")?.getBoundingClientRect().bottom;
  if (headerBottom !== undefined) return headerBottom;
  if (window.innerWidth <= 899 && window.innerHeight <= 520) return 60;
  if (window.innerWidth <= 899) return 70;
  return 88;
}

function sameGeometry(a: StickyGeometry | null, b: StickyGeometry) {
  if (!a) return false;
  return Math.abs(a.left - b.left) < 0.5
    && Math.abs(a.top - b.top) < 0.5
    && Math.abs(a.width - b.width) < 0.5;
}

function sameNavItems(a: NavItem[], b: NavItem[]) {
  return a.length === b.length
    && a.every((item, index) => (
      item.label === b[index]?.label
      && item.href === b[index]?.href
      && Boolean(item.mobileOnly) === Boolean(b[index]?.mobileOnly)
    ));
}

function targetFor(item: NavItem) {
  if (!item.href.startsWith("#")) return null;
  return document.getElementById(item.href.slice(1));
}

function resolveEffectiveNavItems(navItems: NavItem[]) {
  const hasReadingNavigation = navItems.some((item) => item.href.startsWith("#reading-"));
  const hasPosNavigation = navItems.some((item) => item.href.startsWith("#pos-"));
  const hasCharacterNavigation = navItems.some((item) => item.href === "#characters");

  if (hasReadingNavigation || hasPosNavigation || !hasCharacterNavigation) return navItems;

  const posSections = Array.from(
    document.querySelectorAll<HTMLElement>("#vocabulary-entry-card section[id^='pos-']"),
  );
  if (posSections.length !== 1) return navItems;

  const label =
    posSections[0].querySelector<HTMLElement>("[class*='posLabel']")?.textContent?.trim()
    ?? posSections[0].querySelector<HTMLElement>("span")?.textContent?.trim();
  if (!label) return navItems;

  return [
    { label, href: `#${posSections[0].id}`, mobileOnly: true },
    ...navItems,
  ];
}

export default function VocabularyStickyNav({
  headword,
  pronunciation,
  activeReadingHref,
  readingsLabel,
  sectionsLabel,
  navItems,
  interfaceLocaleCode,
  knowledgeLanguage,
  userLanguageLabel,
}: Props) {
  const [active, setActive] = useState(false);
  const [effectiveNavItems, setEffectiveNavItems] = useState(navItems);
  const [activeHref, setActiveHref] = useState<string | null>(navItems[0]?.href ?? null);
  const [geometry, setGeometry] = useState<StickyGeometry | null>(null);
  const positionBeforeLocaleChange = useRef<{ id: string; top: number } | null>(null);
  const hasReadingNavigation = navItems.some((item) => item.href.startsWith("#reading-"));

  useEffect(() => {
    if (!hasReadingNavigation) return;

    function rememberPosition() {
      positionBeforeLocaleChange.current = null;
      const href = activeHref?.startsWith("#pos-") ? activeHref : window.location.hash;
      if (!href.startsWith("#pos-")) return;
      const target = document.getElementById(href.slice(1));
      if (!target || target.offsetParent === null) return;
      const rect = target.getBoundingClientRect();
      if (rect.top >= window.innerHeight || rect.bottom <= learnerHeaderOffset()) return;
      positionBeforeLocaleChange.current = { id: target.id, top: rect.top };
    }

    window.addEventListener(VOCABULARY_LOCALE_CHANGE_EVENT, rememberPosition);
    return () => window.removeEventListener(VOCABULARY_LOCALE_CHANGE_EVENT, rememberPosition);
  }, [activeHref, hasReadingNavigation]);

  useLayoutEffect(() => {
    const savedPosition = positionBeforeLocaleChange.current;
    if (!savedPosition) return;
    const position = savedPosition;
    positionBeforeLocaleChange.current = null;

    // Translated content can change the order and height of the POS groups.
    function restorePosition() {
      const target = document.getElementById(position.id);
      if (!target || target.offsetParent === null) return;
      const rect = target.getBoundingClientRect();
      const compact = document.querySelector<HTMLElement>("[data-vocabulary-sticky='true']");
      const headerBottom = compact?.getBoundingClientRect().bottom ?? learnerHeaderOffset();
      const landingTop = Number.parseFloat(window.getComputedStyle(target).scrollMarginTop) || 0;
      const top = position.top >= 0
        ? Math.max(position.top, landingTop)
        : Math.max(position.top, headerBottom + 16 - rect.height);
      if (Math.abs(rect.top - top) >= 1) {
        window.scrollBy({ top: rect.top - top, behavior: "instant" });
      }
    }

    let followUpFrame = 0;
    const frame = window.requestAnimationFrame(() => {
      restorePosition();
      // Scroll anchoring may still adjust the viewport after translated content lays out.
      followUpFrame = window.requestAnimationFrame(restorePosition);
    });
    return () => {
      window.cancelAnimationFrame(frame);
      window.cancelAnimationFrame(followUpFrame);
    };
  }, [interfaceLocaleCode, knowledgeLanguage]);

  useEffect(() => {
    let frame = 0;

    const update = () => {
      frame = 0;
      const header = document.getElementById("vocabulary-entry-header");
      const card = document.getElementById("vocabulary-entry-card");
      if (!header || !card) {
        setActive(false);
        setGeometry(null);
        return;
      }

      const resolvedItems = resolveEffectiveNavItems(navItems);
      setEffectiveNavItems((previous) => sameNavItems(previous, resolvedItems) ? previous : resolvedItems);

      const offset = learnerHeaderOffset();
      const headerRect = header.getBoundingClientRect();
      const cardRect = card.getBoundingClientRect();
      const nextGeometry = {
        left: Math.max(0, cardRect.left),
        top: offset,
        width: Math.max(0, cardRect.width),
      };
      setGeometry((previous) => sameGeometry(previous, nextGeometry) ? previous : nextGeometry);
      setActive(headerRect.bottom <= offset + 4 && cardRect.bottom > offset + 96);

      const compact = document.querySelector<HTMLElement>("[data-vocabulary-sticky='true']");
      const compactHeight = compact?.getBoundingClientRect().height ?? 0;
      if (compactHeight > 0) {
        const anchorOffset = `${Math.ceil(offset + compactHeight + 12)}px`;
        if (card.style.getPropertyValue("--vocabulary-anchor-offset") !== anchorOffset) {
          card.style.setProperty("--vocabulary-anchor-offset", anchorOffset);
        }
      }

      const visibleItems = resolvedItems.flatMap((item) => {
        const target = targetFor(item);
        return target && target.offsetParent !== null ? [{ item, target }] : [];
      });

      if (visibleItems.length > 0) {
        // Account for the actual compact navigation height when selecting the active POS.
        const threshold = Math.max(offset + 116, (compact?.getBoundingClientRect().bottom ?? 0) + 16);
        let current = visibleItems[0].item.href;
        const hash = window.location.hash;
        for (const entry of visibleItems) {
          const href = entry.item.href;
          const top = entry.target.getBoundingClientRect().top;
          // A selected anchor can settle just below the scroll-spy line when the drawer closes.
          const nearSelectedPos = hasReadingNavigation
            && href === hash
            && href.startsWith("#pos-")
            && top <= threshold + 16;
          if (top <= threshold || nearSelectedPos) current = href;
        }

        const reachedDocumentEnd =
          window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
        if (reachedDocumentEnd) {
          const terminal = visibleItems.at(-1);
          if (terminal) current = terminal.item.href;
        }

        setActiveHref(current);
      }
    };

    const schedule = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    window.addEventListener("hashchange", schedule);
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("hashchange", schedule);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [hasReadingNavigation, navItems]);

  useEffect(() => {
    const links = document.querySelectorAll<HTMLAnchorElement>("#vocabulary-entry-card > nav a[href^='#']");
    links.forEach((link) => {
      const current = link.getAttribute("href") === activeHref;
      if (current) {
        link.setAttribute("data-current", "true");
        link.setAttribute("aria-current", "location");
      } else {
        link.removeAttribute("data-current");
        link.removeAttribute("aria-current");
      }
    });
  }, [activeHref]);

  const readingLinks = effectiveNavItems.filter((item) => item.href.startsWith("#reading-"));
  const sectionLinks = effectiveNavItems.filter((item) => !item.href.startsWith("#reading-"));
  const sectionNavLabel = activeReadingHref ? `${sectionsLabel} · ${pronunciation}` : sectionsLabel;

  function renderLinks(items: NavItem[], kind: "reading" | "section", compact: boolean) {
    const currentHref = kind === "reading" ? activeReadingHref : activeHref;
    return items.map((item) => {
      const current = item.href === currentHref;
      return (
        <a
          key={item.href}
          href={item.href}
          className={compact && item.mobileOnly ? styles.mobileOnlyNavItem : undefined}
          data-current={current ? "true" : undefined}
          aria-current={current ? (kind === "reading" ? "true" : "location") : undefined}
        >
          {item.label}
        </a>
      );
    });
  }

  const compactStyle = geometry
    ? { left: geometry.left, top: geometry.top, width: geometry.width, right: "auto" as const }
    : undefined;

  return (
    <>
      <div
        className={styles.compactSticky}
        data-active={active ? "true" : "false"}
        data-vocabulary-sticky="true"
        aria-hidden={!active}
        style={compactStyle}
      >
        <div className={styles.compactStickyInner}>
          <div data-sticky-top-row>
            <div className={styles.compactIdentity}>
              <strong>{headword}</strong>
              {pronunciation ? <span>{pronunciation}</span> : null}
            </div>
            <div data-sticky-action-slot>
              <KnowledgeLanguageToggle
                value={knowledgeLanguage}
                userLanguageLabel={userLanguageLabel}
                compact
              />
            </div>
          </div>
          {readingLinks.length > 0 ? (
            <nav className={`${styles.compactNav} ${styles.stickyReadings}`} aria-label={readingsLabel}>
              {renderLinks(readingLinks, "reading", true)}
            </nav>
          ) : null}
          {sectionLinks.length > 0 ? (
            <nav className={styles.compactNav} data-sticky-nav aria-label={sectionNavLabel}>
              {renderLinks(sectionLinks, "section", true)}
            </nav>
          ) : null}
        </div>
      </div>

      <aside
        className={styles.landscapeRail}
        data-active={active ? "true" : "false"}
        data-vocabulary-landscape-rail="true"
        aria-hidden={!active}
      >
        <div className={styles.landscapeIdentity}>
          <strong>{headword}</strong>
          {pronunciation ? <span>{pronunciation}</span> : null}
        </div>
        {readingLinks.length > 0 ? (
          <nav className={styles.stickyReadings} aria-label={readingsLabel}>
            {renderLinks(readingLinks, "reading", false)}
          </nav>
        ) : null}
        {sectionLinks.length > 0 ? (
          <nav aria-label={sectionNavLabel}>
            {renderLinks(sectionLinks, "section", false)}
          </nav>
        ) : null}
      </aside>
    </>
  );
}
