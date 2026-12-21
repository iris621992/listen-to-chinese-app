"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import CharacterGlyphArt from "./CharacterGlyphArt";
import CharacterWritingPreview from "@/app/knowledge/vocabulary/[publicId]/CharacterWritingPreview";
import rail from "@/app/knowledge/vocabulary/[publicId]/VocabularyCharacterRail.module.css";
import { buildCharacterWritingAsset } from "@/lib/vocabularyCharacterDelivery";
import previewSource from "./specimens.json";
import styles from "./CharacterDesignPreview.module.css";

type CaseKey = "dong" | "ma";
type ContentLanguage = "vi" | "en" | "zh";

const { DONG: dong, MA: ma } = previewSource;
const samples: { key: CaseKey; label: string }[] = [
  { key: "dong", label: "懂 · Bài chuyên sâu" },
  { key: "ma", label: "妈 / 媽" },
];
const contentLanguages: { key: ContentLanguage; label: string; name: string }[] = [
  { key: "vi", label: "VI", name: "Tiếng Việt" },
  { key: "zh", label: "中文", name: "Tiếng Trung" },
  { key: "en", label: "EN", name: "Tiếng Anh" },
];
const navLabels: Record<string, string> = {
  recognition: "Nhận diện chữ",
  construction: "Hiểu cấu tạo",
  confusables: "Phân biệt",
  writing: "Cách viết",
  history: "Nguồn gốc chữ",
  related: "Chữ và từ liên quan",
};

const deepSections: { id: string; cn: keyof typeof dong.sections; title: string; collapsed?: boolean }[] = [
  { id: "recognition", cn: "一", title: "Nhận diện chữ · 认识字形" },
  { id: "construction", cn: "二", title: "Hiểu cấu tạo · 忄 và 董" },
  { id: "confusables", cn: "三", title: "Phân biệt · 懂 / 憧 / 董" },
  { id: "writing", cn: "四", title: "Cách viết · 15 nét" },
  { id: "history", cn: "五", title: "Nguồn gốc chữ · 字源", collapsed: true },
  { id: "related", cn: "六", title: "Chữ và từ liên quan", collapsed: true },
];

const sectionMenus = {
  dong: [
    ...deepSections.map(({ id }) => ({ id, title: navLabels[id] })),
    { id: "recap", title: "Ghi nhớ" },
    { id: "sources", title: "Nguồn" },
  ],
  ma: [
    { id: "orientations", title: "Nhận biết chữ" },
    { id: "structure", title: "Hiểu cấu tạo" },
    { id: "writing", title: "Cách viết" },
    { id: "related", title: "Từ liên quan" },
  ],
};

export default function CharacterDesignPreview({ initialSample }: { initialSample: CaseKey }) {
  const [selected, setSelected] = useState(initialSample);
  const [isTraditional, setTraditional] = useState(false);
  const [language, setLanguage] = useState<ContentLanguage>("vi");
  const [activeSection, setActiveSection] = useState(sectionMenus[initialSample][0].id);
  const [compactActive, setCompactActive] = useState(false);
  const [compactGeometry, setCompactGeometry] = useState<{left:number; top:number; width:number} | null>(null);
  const isDong = selected === "dong";
  const maForm = ma.forms[isTraditional ? "traditional" : "simplified"];
  const otherMaForm = ma.forms[isTraditional ? "simplified" : "traditional"];
  const form = isDong ? dong.overview : maForm;
  const activeGlyph = form.glyph;
  const writingFormLabel = isDong ? "Giản thể và phồn thể" : isTraditional ? "Phồn thể" : "Giản thể";
  const pinyin = isDong ? dong.overview.pinyin : ma.pinyin;
  const taiwanWriting = !isDong && isTraditional ? ma.forms.traditional.strokeOrderReference : null;
  const writing = isDong || maForm.strokeOrder || taiwanWriting ? buildCharacterWritingAsset(activeGlyph) : null;
  const lang = language === "zh" ? "zh-Hans" : language;
  const menu = sectionMenus[selected];

  const switchCase = (key: CaseKey) => {
    if (selected === key) return;
    setSelected(key);
    setTraditional(false);
    setLanguage("vi");
    setActiveSection(sectionMenus[key][0].id);
    const url = new URL(window.location.href);
    if (key === "ma") url.searchParams.set("sample", key);
    else url.searchParams.delete("sample");
    url.hash = "";
    window.history.replaceState(null, "", url);
    window.scrollTo({ top: 0, behavior: "instant" });
  };

  useEffect(() => {
    const entryHeader = document.getElementById("character-entry-header");
    const column = document.getElementById("character-main-column");
    const compact = column?.querySelector<HTMLElement>("[data-character-sticky='true']");
    if (!entryHeader || !column || !compact) return;

    const targets = menu.flatMap(({ id }) => {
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
  }, [menu]);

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

  const fact = (label: string, value: string | number) => (
    <div className={rail.characterFactLine}>
      <span>{label}</span><strong>{value}</strong>
    </div>
  );

  return <main className={styles.page} data-testid="character-detail-design-preview">
    <div className={styles.reviewStrip}>
      <div className={styles.reviewInfo}><strong>Bản xem trước Hán tự</strong></div>
      <div className={styles.switcher} role="group" aria-label="Chọn mẫu Hán tự">
        {samples.map(sample => <button key={sample.key} data-testid={`case-${sample.key}`} type="button" aria-pressed={selected===sample.key} onClick={() => switchCase(sample.key)}>{sample.label}</button>)}
      </div>
    </div>
    <nav className={styles.breadcrumb} aria-label="Đường dẫn">
      <Link href="/knowledge">Kiến thức</Link><span>/</span><span>Hán tự</span><span>/</span><strong>{activeGlyph}</strong>
    </nav>
    <div className={styles.workspace}>
      <div className={styles.primary} id="character-main-column">
        <div
          className={styles.compactSticky}
          data-character-sticky="true"
          data-active={compactActive ? "true" : "false"}
          data-testid="character-compact-sticky"
          aria-hidden={!compactActive}
          style={compactGeometry
            ? {left:compactGeometry.left,top:compactGeometry.top,width:compactGeometry.width}
            : undefined}
        >
          <div className={styles.compactTopRow}>
            <span className={styles.compactIdentity}><strong lang="zh">{activeGlyph}</strong><span>{pinyin}</span></span>
          </div>
          <nav className={styles.compactNav} aria-label="Điều hướng cố định các phần Hán tự">
            {menu.map(({id,title}) => <a
              key={id}
              href={`#${id}`}
              tabIndex={compactActive ? 0 : -1}
              aria-current={activeSection === id ? "location" : undefined}
              onClick={event => selectSection(event, id)}
            >{title}</a>)}
          </nav>
        </div>
        <header className={styles.entryHeader} id="character-entry-header">
          <div className={styles.headerTop}>
            <span className={styles.eyebrow}>THƯ VIỆN HÁN TỰ</span>
            <span className={styles.reviewState}>{isDong ? "Bài tiếng Trung đang chờ duyệt" : "Bản xem thử nội dung"}</span>
          </div>
          <div className={styles.identity}>
            <CharacterGlyphArt glyph={activeGlyph} className={styles.glyph} />
            <div className={styles.identityDetails}>
              <p className={styles.primaryPinyin}>{pinyin}</p>
              {isDong && <p className={styles.hanViet}>Hán Việt: {dong.overview.hanViet}</p>}
              <div className={styles.scriptNote}>
                {isDong
                  ? <span>Phồn thể <b lang="zh">{activeGlyph}</b></span>
                  : <button type="button" className={styles.formLink}
                      data-testid={isTraditional ? "form-simplified" : "form-traditional"}
                      onClick={() => setTraditional(!isTraditional)}
                      aria-label={`Xem ${isTraditional ? "giản thể" : "phồn thể"} ${otherMaForm.glyph}`}>
                      {isTraditional ? "Giản thể" : "Phồn thể"} <b lang="zh">{otherMaForm.glyph}</b>
                    </button>}
              </div>
            </div>
          </div>
          {isDong && <p className={styles.captionChinese} lang="zh-Hans">{dong.overview.caption}</p>}
        </header>
        {isDong && (
          <aside className={styles.recognitionCue}>
            <b>Manh mối nhận diện</b><p lang="zh-Hans">左边的“忄”帮助联系意义，右边的“董”帮助记住读音。</p>
          </aside>
        )}
        <nav className={styles.sectionNav} aria-label="Các phần của bài Hán tự">
          {menu.map(({id,title})=><a key={id} href={`#${id}`} aria-current={activeSection === id ? "location" : undefined} onClick={event => selectSection(event, id)}>{title}</a>)}
        </nav>
        {isDong ? <div className={styles.sections} data-testid="dong-depth-content">
          {deepSections.map(section=><section key={section.id} id={section.id} className={styles.panel}>
            {section.collapsed
              ? <details className={styles.disclosure}><summary>{section.title}<small>Đọc thêm</small></summary><div lang="zh-Hans" className={styles.chineseContent} dangerouslySetInnerHTML={{__html:dong.sections[section.cn]}} /></details>
              : <><h2>{section.title}</h2><div lang="zh-Hans" className={styles.chineseContent} dangerouslySetInnerHTML={{__html:dong.sections[section.cn]}} /></>}
          </section>)}
          <section id="recap" className={styles.panel}><div lang="zh-Hans" className={styles.chineseContent} dangerouslySetInnerHTML={{__html:dong.recap}} /></section>
          <section id="sources" className={styles.panel}><details className={styles.disclosure}><summary>Tra cứu nguồn<small>Tài liệu tham khảo</small></summary><div lang="zh-Hans" className={styles.chineseContent} dangerouslySetInnerHTML={{__html:dong.refs}} /></details></section>
        </div> : <div className={styles.sections} data-testid="ma-depth-content">
          <section className={styles.panel} id="orientations">
            <div className={styles.sectionHeading}>
              <h2>Nhận biết chữ <b lang="zh">{activeGlyph}</b></h2>
              <div className={styles.languageChoice} role="group" aria-label="Ngôn ngữ giải thích">
                {contentLanguages.map(({ key, label, name }) => (
                  <button type="button" key={key} aria-label={name} aria-pressed={language === key}
                    onClick={() => setLanguage(key)}>{label}</button>
                ))}
              </div>
            </div>
            <ul className={styles.orientationList}>
              {ma.orientations.map(orientation => <li key={orientation.zh} lang={lang}>{orientation[language]}</li>)}
            </ul>
          </section>
          <section className={styles.panel} id="structure">
            <h2>Hình chữ và cấu trúc · <b lang="zh">{activeGlyph}</b></h2>
            <div className={styles.structureFormula} lang="zh">{maForm.formula}</div>
            <p className={styles.prose} lang={lang}>{maForm.structureDetail[language]}</p>
          </section>
          <section className={styles.panel} id="writing">
            <h2>Cách viết · <b lang="zh">{activeGlyph}</b></h2>
            <p className={styles.prose}>Số nét: <strong>{maForm.strokes}</strong></p>
            {maForm.strokeOrder
              ? <p className={styles.prose}>Mã thứ tự nét: <code>{maForm.strokeOrder}</code></p>
              : taiwanWriting && (
                <p className={styles.prose}>
                  <a className={styles.writingReference} href={taiwanWriting.sourceUrl}
                    target="_blank" rel="noopener noreferrer">
                    Xem thứ tự nét theo chuẩn Đài Loan
                  </a>
                </p>
              )}
          </section>
          <section className={styles.panel} id="related">
            <h2>Từ liên quan</h2>
            <p className={styles.prose}>
              <strong lang="zh">{ma.representativeWord.glyph}</strong>{" "}
              <span className={styles.primaryPinyin}>{ma.representativeWord.pinyin}</span>
            </p>
            <p className={styles.prose} lang={lang}>{ma.representativeWord[language]}</p>
          </section>
        </div>}
      </div>
      <aside className={styles.rightRail} aria-label="Khung Hán tự và cách viết">
        <div className={rail.characterRailInner}>
          <h2 className={styles.railHeading}>Hán tự trong mục này</h2><p className={rail.railSubtitle}>Xem nhanh đúng hình chữ và cách đọc trong ngữ cảnh đang chọn.</p>
          <div className={rail.characterSelector} aria-label="Hình chữ đang xem"><span className={rail.characterSelectorButton} aria-current="true"><span className={rail.selectorGlyph}>{activeGlyph}</span></span></div>
          <p className={rail.writingLabel}>
            {writing ? "Cách viết" : "Hình chữ"} · {writingFormLabel}
          </p>
          {writing ? (
            <CharacterWritingPreview
              key={activeGlyph}
              glyph={activeGlyph}
              writing={writing}
              sourceStrokeIndices={taiwanWriting?.sourceStrokeIndices}
              labels={{ replay: "Phát lại thứ tự nét", unavailable: "Không tải được hoạt họa nét viết." }}
            />
          ) : (
            <div className={styles.writingBox}><span lang="zh">{activeGlyph}</span></div>
          )}
          <div className={rail.characterFacts}>
            {fact("Pinyin", pinyin)}
            {isDong && fact("Hán Việt", dong.overview.hanViet)}
            {fact("Kết cấu", `${form.structure} · ${form.formula}`)}
            {fact("Bộ thủ", form.radical)}
            {fact("Số nét", form.strokes)}
          </div>
          <p className={rail.attribution}>
            {writing ? `Nguồn hoạt họa: Hanzi Writer Data · ${writing.licenseCode}` : "Thứ tự nét đang chờ xác nhận."}
          </p>
        </div>
      </aside>
    </div>
  </main>;
}
