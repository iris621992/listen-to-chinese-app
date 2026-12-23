"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import CharacterGlyphArt from "./CharacterGlyphArt";
import CharacterWritingPreview from "@/app/knowledge/vocabulary/[publicId]/CharacterWritingPreview";
import rail from "@/app/knowledge/vocabulary/[publicId]/VocabularyCharacterRail.module.css";
import { buildCharacterWritingAsset } from "@/lib/vocabularyCharacterDelivery";
import { knowledgeLanguageUserLabel } from "@/app/knowledge/vocabulary/[publicId]/VocabularyDetailLabels";
import type { CharacterUserLanguage } from "@/lib/characterContentLanguage";
import type { KnowledgeLanguage } from "@/lib/knowledgeLanguage";
import { characterFrameLabels } from "./characterFrameLabels";
import type { OverviewLocale } from "./characterOverview";
import styles from "./CharacterDesignPreview.module.css";

export type CharacterLessonSection = {
  id: string;
  label: string;
  content: ReactNode;
  collapsed?: boolean;
  overview?: boolean;
};

function LanguageToggle({ user, active, onSelect }: {
  user: CharacterUserLanguage;
  active: OverviewLocale;
  onSelect: (value: KnowledgeLanguage) => void;
}) {
  return <div className={styles.languageChoice} role="group" aria-label={characterFrameLabels(user).languageChoice}>
    <button type="button" lang={user} aria-pressed={active !== "zh"} onClick={() => onSelect("user")}>
      {knowledgeLanguageUserLabel(user)}
    </button>
    <button type="button" lang="zh-Hans" aria-pressed={active === "zh"} onClick={() => onSelect("zh")}>中文</button>
  </div>;
}

const headings = {
  vi: { more: "Đọc thêm", hanViet: "Hán Việt", cue: "Manh mối nhận diện" },
  zh: { more: "展开", hanViet: "汉越音", cue: "认字线索" },
  en: { more: "Read more", hanViet: "Sino-Vietnamese", cue: "Recognition cue" },
};

export default function CharacterLessonLayout({
  banner, bannerActions, headerAction, activeGlyph, pinyin, hanViet, formLinks, summary, cue, review,
  locale, userLanguage, onLanguageSelect, sections, writingFormLabel, sourceStrokeIndices, facts, contentTestId, knowledgeHref, characterCatalogHref,
}: {
  banner?: string;
  bannerActions?: ReactNode;
  headerAction?: ReactNode;
  activeGlyph: string;
  pinyin: string;
  hanViet: string;
  formLinks?: ReactNode;
  summary?: ReactNode;
  cue?: ReactNode;
  review?: string;
  locale: OverviewLocale;
  userLanguage: CharacterUserLanguage;
  onLanguageSelect: (value: KnowledgeLanguage) => void;
  sections: CharacterLessonSection[];
  writingFormLabel: string;
  sourceStrokeIndices?: readonly number[];
  facts: { label: string; value: string | number | null }[];
  contentTestId?: string;
  knowledgeHref: string;
  characterCatalogHref?: string;
}) {
  const [activeSection, setActiveSection] = useState<string | undefined>(sections[0]?.id);
  const [compactActive, setCompactActive] = useState(false);
  const [compactGeometry, setCompactGeometry] = useState<{ left: number; top: number; width: number } | null>(null);
  const lang = locale === "zh" ? "zh-Hans" : locale;
  const languageToggle = <LanguageToggle user={userLanguage} active={locale} onSelect={onLanguageSelect} />;
  // Frame headings follow the page language even when the content is shown in Chinese.
  const copy = headings[userLanguage];
  const labels = characterFrameLabels(userLanguage);
  const writing = buildCharacterWritingAsset(activeGlyph);

  useEffect(() => {
    const entryHeader = document.getElementById("character-entry-header");
    const column = document.getElementById("character-main-column");
    const compact = column?.querySelector<HTMLElement>("[data-character-sticky='true']");
    if (!entryHeader || !column || !compact) return;

    const targets = sections.flatMap(({ id }) => {
      const element = document.getElementById(id);
      return element ? [{ id, element }] : [];
    });
    let frame: number | null = null;
    let previousAnchorTop = 0;
    let siteHeader: HTMLElement | undefined;
    const refreshCurrent = () => {
      frame = null;
      // The localized Learner Header can replace its Suspense fallback after hydration.
      if (!siteHeader?.isConnected || !siteHeader.offsetHeight) {
        if (siteHeader) resize.unobserve(siteHeader);
        siteHeader = Array.from(document.querySelectorAll<HTMLElement>("body > header"))
          .find(header => header.offsetHeight > 0);
        if (siteHeader) resize.observe(siteHeader);
      }
      const offset = siteHeader?.getBoundingClientRect().bottom ?? 0;
      const compactBottom = offset + compact.offsetHeight;
      // Share the same offset between anchor scrolling and the active-link check.
      const anchorTop = Math.ceil(compactBottom + 20);
      if (anchorTop !== previousAnchorTop) {
        column.style.setProperty("--character-anchor-top", `${anchorTop}px`);
        previousAnchorTop = anchorTop;
      }

      const columnRect = column.getBoundingClientRect();
      const shown = entryHeader.getBoundingClientRect().bottom <= offset + 4
        && columnRect.bottom > compactBottom;
      setCompactActive(previous => previous === shown ? previous : shown);
      const nextGeometry = {
        left: Math.max(0, columnRect.left),
        top: offset,
        width: Math.max(0, columnRect.width),
      };
      setCompactGeometry(previous => previous
        && Math.abs(previous.left - nextGeometry.left) < 0.5
        && Math.abs(previous.top - nextGeometry.top) < 0.5
        && Math.abs(previous.width - nextGeometry.width) < 0.5
        ? previous : nextGeometry);
      let current = targets[0]?.id;
      for (const { id, element } of targets) {
        if (element.getBoundingClientRect().top <= anchorTop + 2) current = id;
      }
      if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2) {
        // A short last section can reach the viewport before it reaches the anchor offset.
        const requested = targets.find(({ id }) => window.location.hash === `#${id}`);
        const requestedTop = requested?.element.getBoundingClientRect().top ?? -1;
        current = requested && requestedTop >= compactBottom && requestedTop < window.innerHeight
          ? requested.id
          : targets.at(-1)?.id ?? current;
      }
      setActiveSection(previous => previous === current ? previous : current);
    };
    const onScroll = () => {
      if (frame === null) frame = window.requestAnimationFrame(refreshCurrent);
    };
    const syncHash = () => {
      const requested = targets.find(({ id }) => window.location.hash === `#${id}`);
      if (!requested) {
        onScroll();
        return;
      }
      const disclosure = requested.element.querySelector("details");
      if (disclosure) disclosure.open = true;
      if (frame !== null) window.cancelAnimationFrame(frame);
      refreshCurrent();
      requested.element.scrollIntoView({ block: "start", behavior: "instant" });
      onScroll();
    };

    const resize = new ResizeObserver(onScroll);
    resize.observe(column);
    resize.observe(compact);
    const headerReplacement = new MutationObserver(onScroll);
    headerReplacement.observe(document.body, { childList: true });
    const initialFrame = window.requestAnimationFrame(syncHash);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    window.addEventListener("hashchange", syncHash);
    return () => {
      window.cancelAnimationFrame(initialFrame);
      resize.disconnect();
      headerReplacement.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      window.removeEventListener("hashchange", syncHash);
      if (frame !== null) window.cancelAnimationFrame(frame);
    };
  }, [sections]);

  const selectSection = (event: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    const element = document.getElementById(id);
    if (!element) return;
    event.preventDefault();
    const disclosure = element.querySelector("details");
    if (disclosure && !disclosure.open) disclosure.open = true;
    setActiveSection(id);
    window.history.replaceState(null, "", `#${id}`);
    window.requestAnimationFrame(() => element.scrollIntoView({
      block: "start",
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    }));
  };


  return (
    <main className={styles.page} data-testid={characterCatalogHref ? "published-character-detail" : "character-detail-design-preview"}>
      {(banner || bannerActions) && <div className={styles.reviewStrip}>
        {banner && <div className={styles.reviewInfo}><strong>{banner}</strong></div>}
        {bannerActions}
      </div>}
      <nav className={styles.breadcrumb} aria-label={labels.breadcrumb}>
        <Link href={knowledgeHref}>{labels.knowledge}</Link><span>/</span>
        {characterCatalogHref ? <Link href={characterCatalogHref}>{labels.characters}</Link> : <span>{labels.characters}</span>}
        <span>/</span><strong lang="zh">{activeGlyph}</strong>
      </nav>
      <div className={styles.workspace}>
        <div className={styles.primary} id="character-main-column">
          <div
            className={styles.compactSticky}
            data-character-sticky="true"
            data-active={compactActive ? "true" : "false"}
            data-testid="character-compact-sticky"
            aria-hidden={!compactActive}
            style={compactGeometry ?? undefined}
          >
            <div className={styles.compactTopRow}>
              <span className={styles.compactIdentity}><strong lang="zh">{activeGlyph}</strong>{pinyin && <span>{pinyin}</span>}</span>
              {languageToggle}
            </div>
            <nav className={styles.compactNav} aria-label={labels.compactNav}>
              {sections.map(({ id, label }) => (
                <a key={id} href={`#${id}`} tabIndex={compactActive ? 0 : -1}
                  aria-current={activeSection === id ? "location" : undefined}
                  onClick={event => selectSection(event, id)}>{label}</a>
              ))}
            </nav>
          </div>
          <header className={styles.entryHeader} id="character-entry-header">
            <div className={styles.headerTop}>
              <span className={styles.eyebrow}>{labels.eyebrow}</span>
              {review && <span className={styles.reviewState}>{review}</span>}
              {headerAction ? <div className={styles.headerActions}>{headerAction}{languageToggle}</div> : languageToggle}
            </div>
            <div className={styles.identity}>
              <CharacterGlyphArt glyph={activeGlyph} className={styles.glyph} />
              <div className={styles.identityDetails}>
                {pinyin && <p className={styles.primaryPinyin}>{pinyin}</p>}
                {hanViet && <p className={styles.hanViet} lang={userLanguage}>{copy.hanViet}: {hanViet}</p>}
                {formLinks && <div className={styles.scriptNote}>{formLinks}</div>}
              </div>
            </div>
            {summary && <p className={styles.captionChinese} lang={lang}>{summary}</p>}
          </header>
          {cue && <aside className={styles.recognitionCue}>
            <b lang={userLanguage}>{copy.cue}</b><p lang={lang}>{cue}</p>
          </aside>}
          <nav className={styles.sectionNav} aria-label={labels.sectionNav}>
            {sections.map(({ id, label }) => (
              <a key={id} href={`#${id}`} aria-current={activeSection === id ? "location" : undefined}
                onClick={event => selectSection(event, id)}>{label}</a>
            ))}
          </nav>
          <div className={styles.sections} lang={lang} data-testid={contentTestId}>
            {sections.map(({ id, label, overview, content, collapsed }) => (
              <section key={id} id={id} className={styles.panel}>
                {collapsed ? (
                  <details className={styles.disclosure}>
                    <summary lang={userLanguage}>{label}<small>{copy.more}</small></summary>
                    <div className={styles.chineseContent}>{content}</div>
                  </details>
                ) : (
                  <>
                    <div className={styles.sectionHeading}>
                      <h2 lang={userLanguage}>{label}{overview && <> <b lang="zh">{activeGlyph}</b></>}</h2>
                    </div>
                    <div className={styles.chineseContent}>{content}</div>
                  </>
                )}
              </section>
            ))}
          </div>
        </div>
        <aside className={styles.rightRail} aria-label={labels.rail}>
          <div className={rail.characterRailInner}>
            <h2 className={styles.railHeading}>{labels.railTitle}</h2>
            <p className={rail.railSubtitle}>{labels.railSubtitle}</p>
            <div className={rail.characterSelector} aria-label={labels.selectedGlyph}>
              <span className={rail.characterSelectorButton} aria-current="true"><span className={rail.selectorGlyph} lang="zh">{activeGlyph}</span></span>
            </div>
            <p className={rail.writingLabel}>{labels.writing}{writingFormLabel && ` · ${writingFormLabel}`}</p>
            <CharacterWritingPreview key={activeGlyph} glyph={activeGlyph} writing={writing}
              sourceStrokeIndices={sourceStrokeIndices}
              labels={{ replay: labels.replay, unavailable: labels.writingUnavailable }} />
            <div className={rail.characterFacts}>
              {facts.filter(({ value }) => value !== null && value !== "").map(({ label, value }) => (
                <div key={label} className={`${rail.characterFactLine} ${styles.factLine}`}><span>{label}</span><strong>{value}</strong></div>
              ))}
            </div>
            <p className={rail.attribution}>{labels.writingSource}: Hanzi Writer Data · {writing.licenseCode}</p>
          </div>
        </aside>
      </div>
    </main>
  );
}
