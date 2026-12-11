"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import rail from "@/app/knowledge/vocabulary/[publicId]/VocabularyCharacterRail.module.css";
import previewSource from "./specimens.json";
import styles from "./CharacterDesignPreview.module.css";

type CaseKey = "dong" | "qing" | "chang" | "ma";
type Orientation = { vi: string; zh: string };
type Reading = { pinyin: string; hanViet: string | null; orientations: Orientation[] };
type ComponentNote = { glyph: string; name: string | null; zhName: string | null; analysis: { vi: string; zh: string } | null };
type CharacterCase = {
  glyph: string;
  trad: string | null;
  readings: Reading[];
  caption?: string | null;
  formLabel: string;
  radical?: string | null;
  radicalBase?: string | null;
  strokes?: number | null;
  structure?: string | null;
  formula?: string | null;
  structureDetail?: { vi: string; zh: string } | null;
  components?: ComponentNote[] | null;
  strokeOrder?: string | null;
  contentStatus: "candidate" | "fixture";
};
const cases = previewSource.DATA as unknown as Record<CaseKey, CharacterCase>;
const dong = previewSource.DONG;

const samples: { key: CaseKey; label: string }[] = [
  { key: "dong", label: "懂 · Bài chuyên sâu" },
  { key: "qing", label: "清" },
  { key: "chang", label: "长 / 長" },
  { key: "ma", label: "妈 / 媽" },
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

export default function CharacterDesignPreview() {
  const [selected, setSelected] = useState<CaseKey>("dong");
  const [readingIndex, setReadingIndex] = useState(0);
  const [isTraditional, setTraditional] = useState(false);
  const [language, setLanguage] = useState<"vi" | "zh">("vi");
  const [activeSection, setActiveSection] = useState("recognition");
  const [compactActive, setCompactActive] = useState(false);
  const [compactGeometry, setCompactGeometry] = useState<{left:number; top:number; width:number} | null>(null);
  const data = cases[selected];
  const activeReading = data.readings[readingIndex] ?? data.readings[0];
  const hasDistinctTraditional = Boolean(data.trad && data.trad !== data.glyph);
  const chosenTrad = isTraditional && hasDistinctTraditional;
  const activeGlyph = chosenTrad ? (data.trad ?? data.glyph) : data.glyph;
  const formFactsAvailable = !chosenTrad;
  const switchCase = (key: CaseKey) => {
    setSelected(key);
    setReadingIndex(0);
    setTraditional(false);
    setLanguage("vi");
    setActiveSection(key === "dong" ? "recognition" : "orientations");
    if (window.location.hash) {
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
    }
    window.scrollTo({ top: 0, behavior: "instant" });
  };
  const menu = selected === "dong"
    ? [...deepSections.map(({id}) => ({id,title:navLabels[id]})), {id:"recap",title:"Ghi nhớ"}, {id:"sources",title:"Nguồn"}]
    : [{id:"orientations",title:"Hướng nghĩa"}, {id:"structure",title:"Cấu trúc"}, {id:"writing",title:"Cách viết"}];
  useEffect(() => {
    const ids = selected === "dong"
      ? [...deepSections.map(section => section.id), "recap", "sources"]
      : ["orientations", "structure", "writing"];
    const entryHeader = document.getElementById("character-entry-header");
    const column = document.getElementById("character-main-column");
    const compact = column?.querySelector<HTMLElement>("[data-character-sticky='true']");
    if (!entryHeader || !column || !compact) return;

    const targets = ids.flatMap(id => {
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
  }, [selected]);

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

  const fact = (label: string, value: string | number | null | undefined, highlight=false) =>
    value === null || value === undefined || value === "" ? null :
      <div className={rail.characterFactLine} key={label}>
        <span>{label}</span><strong className={highlight ? rail.bigChinese : undefined}>{value}</strong>
      </div>;

  return <main className={styles.page} data-testid="character-detail-design-preview">
    <div className={styles.reviewStrip}>
      <div className={styles.reviewInfo}><strong>BẢN MẪU ĐỂ DUYỆT THIẾT KẾ</strong> · Chưa phải nội dung Character đã xuất bản.</div>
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
            <span className={styles.compactIdentity}><strong>{activeGlyph}</strong><span>{activeReading.pinyin}</span></span>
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
          <div className={styles.headerTop}><span className={styles.eyebrow}>THƯ VIỆN HÁN TỰ</span><span className={styles.reviewState}>{selected === "dong" ? "Ứng viên nội dung ZH · chưa duyệt" : "Golden Fixture / Pilot"}</span></div>
          <div className={styles.identity}>
            <h1 data-testid="character-glyph" className={styles.glyph}>{activeGlyph}</h1>
            <div className={styles.identityDetails}>
              <div className={styles.readings} aria-label="Chọn cách đọc">
                {data.readings.map((r,i) => <button type="button" data-testid={`reading-${i}`} key={`${r.pinyin}-${i}`} aria-pressed={readingIndex===i} onClick={()=>setReadingIndex(i)}><strong>{r.pinyin}</strong>{r.hanViet ? <small>Hán Việt: {r.hanViet}</small>:<small>Hán Việt chưa có dữ liệu</small>}</button>)}
              </div>
              <div className={styles.scriptNote}>
                {hasDistinctTraditional
                  ? <button type="button" className={styles.formLink} data-testid={chosenTrad ? "form-simplified" : "form-traditional"}
                      onClick={() => setTraditional(!chosenTrad)}
                      aria-label={chosenTrad ? `Xem Giản thể ${data.glyph}` : `Xem Phồn thể ${data.trad}`}>
                      {chosenTrad ? "Giản thể" : "Phồn thể"} <b>{chosenTrad ? data.glyph : data.trad}</b>
                    </button>
                  : <span>Phồn thể <b>{data.glyph}</b></span>}
              </div>
            </div>
          </div>
          {data.caption && <p className={styles.captionChinese} lang="zh-Hans">{data.caption}</p>}
          {selected === "dong" && <div className={styles.candidateNote}><strong>Chỉ để duyệt giao diện:</strong> Bài <b>懂</b> là nội dung tiếng Trung ứng viên chưa được Owner chấp thuận. Chưa có bản VI/EN độc lập; không tự dịch thành kết luận đã công bố.</div>}
        </header>
        {selected === "dong" && <aside className={styles.recognitionCue}><b>Manh mối nhận diện</b><p lang="zh-Hans">左边的“忄”帮助联系意义，右边的“董”帮助记住读音。</p></aside>}
        <nav className={styles.sectionNav} aria-label="Các phần của bài Hán tự">
          {menu.map(({id,title})=><a key={id} href={`#${id}`} aria-current={activeSection === id ? "location" : undefined} onClick={event => selectSection(event, id)}>{title}</a>)}
        </nav>
        {selected === "dong" ? <div className={styles.sections} data-testid="dong-depth-content">
          {deepSections.map(section=><section key={section.id} id={section.id} className={styles.panel}>
            {section.collapsed
              ? <details className={styles.disclosure}><summary>{section.title}<small>Đọc thêm</small></summary><div lang="zh-Hans" className={styles.chineseContent} dangerouslySetInnerHTML={{__html:dong.sections[section.cn]}} /></details>
              : <><h2>{section.title}</h2><div lang="zh-Hans" className={styles.chineseContent} dangerouslySetInnerHTML={{__html:dong.sections[section.cn]}} /></>}
          </section>)}
          <section id="recap" className={styles.panel}><div lang="zh-Hans" className={styles.chineseContent} dangerouslySetInnerHTML={{__html:dong.recap}} /></section>
          <section id="sources" className={styles.panel}><details className={styles.disclosure}><summary>Tra cứu nguồn<small>Tài liệu tham khảo</small></summary><div lang="zh-Hans" className={styles.chineseContent} dangerouslySetInnerHTML={{__html:dong.refs}} /></details></section>
        </div> : <div className={styles.sections} data-testid="fixture-depth-content">
          <section className={styles.panel} id="orientations">
            <div className={styles.sectionHeading}><h2>Hướng nghĩa của Hán tự · <span>{activeReading.pinyin}</span></h2><div className={styles.languageChoice} aria-label="Ngôn ngữ giải thích">
              <button type="button" aria-pressed={language==="vi"} onClick={()=>setLanguage("vi")}>VI</button><button type="button" aria-pressed={language==="zh"} onClick={()=>setLanguage("zh")}>中文</button>
            </div></div>
            <p className={styles.helper}>Định hướng nghĩa theo Reading Context của Character, không phải Vocabulary Sense.</p>
            <ol className={styles.orientationList}>{activeReading.orientations.map((o,i)=><li key={i}><span>{i+1}</span><p lang={language==="zh" ? "zh-Hans" : "vi"}>{o[language]}</p></li>)}</ol>
          </section>
          <section className={styles.panel} id="structure"><h2>Hình chữ và cấu trúc · {activeGlyph}</h2>
            {formFactsAvailable ? <>
              <div className={styles.structureFormula}>{data.formula}</div>
              {data.structureDetail && <p className={styles.prose}>{data.structureDetail[language]}</p>}
              {data.components && data.components.length>0 && <div className={styles.componentList}>
                {data.components.map((component,i)=><div key={i} className={styles.componentRow}><span className={styles.componentGlyph}>{component.glyph}</span><div>
                  {component.name && <strong>{language==="zh" ? component.zhName : component.name}</strong>}
                  {component.analysis && <p lang={language==="zh"?"zh-Hans":"vi"}>{component.analysis[language]}</p>}
                </div></div>)}
              </div>}
              {selected === "chang" && <p className={styles.helper}>Chữ đơn thể: không hiển thị phân tách hình thể hay chức năng bộ phận khi dữ liệu đánh dấu không áp dụng.</p>}
              {selected === "ma" && <p className={styles.helper}>Các bộ phận được hiển thị theo hình thể; chưa có phân tích chức năng được biên soạn để gắn nhãn gợi nghĩa/gợi âm.</p>}
            </> : <div className={styles.pendingNote}>Dữ liệu cấu trúc riêng cho dạng Phồn thể này đang chờ xác nhận. Không dùng dữ liệu Giản thể để thay thế.</div>}
          </section>
          <section className={styles.panel} id="writing"><h2>Cách viết · {activeGlyph}</h2>
            {formFactsAvailable ? <><p className={styles.prose}>Số nét: {data.strokes ?? "chưa có dữ liệu"}. {data.strokeOrder ? <>Chuỗi thứ tự nét được tác giả ghi nhận: <strong>{data.strokeOrder}</strong>.</> : null}</p><p className={styles.helper}>Chuỗi thứ tự nét không phải tài nguyên hoạt họa. Không tự tạo animation từ thông tin này.</p></> : <div className={styles.pendingNote}>Cách viết của dạng chữ <b>{activeGlyph}</b> chưa có dữ liệu được xác nhận. Không sử dụng thứ tự nét của dạng <b>{data.glyph}</b>.</div>}
          </section>
        </div>}
      </div>
      <aside className={styles.rightRail} aria-label="Khung Hán tự và cách viết">
        <div className={rail.characterRailInner}>
          <h2 className={styles.railHeading}>Hán tự trong mục này</h2><p className={rail.railSubtitle}>Xem nhanh đúng hình chữ và cách đọc trong ngữ cảnh đang chọn.</p>
          <div className={rail.characterSelector} aria-label="Hình chữ đang xem"><span className={rail.characterSelectorButton} aria-current="true"><span className={rail.selectorGlyph}>{activeGlyph}</span></span></div>
          <p className={rail.writingLabel}>Cách viết</p>
          {formFactsAvailable ? <div className={styles.writingBox} aria-label={`Hình chữ ${activeGlyph} (tĩnh, không phải hoạt họa)`}><span>{activeGlyph}</span><button disabled type="button" aria-label="Chưa có dữ liệu hoạt họa nét viết" title="Chưa có tài nguyên nét viết hợp lệ">↻</button></div>
            : <div className={rail.writingUnavailable}><div className={rail.fallbackGlyph}>{activeGlyph}</div><p>Chưa có dữ liệu cách viết cho dạng chữ này.</p></div>}
          <div className={rail.characterFacts}>
            {fact("",activeGlyph,true)}
            {fact("Pinyin", activeReading.pinyin)}
            {activeReading.hanViet ? fact("Hán Việt",activeReading.hanViet) : null}
            {formFactsAvailable && <>
              {fact("Kết cấu",data.structure ? `${data.structure} · ${data.formula}` : data.formula)}
              {fact("Bộ thủ",data.radical ? `${data.radical}${data.radicalBase && data.radicalBase!==data.radical ? ` (${data.radicalBase})`: ""}` : null)}
              {fact("Số nét",data.strokes)}
            </>}
          </div>
          <p className={rail.attribution}>Khung hiển thị tĩnh · Chưa tích hợp tài nguyên hoạt họa nét viết cho mẫu này.</p>
        </div>
      </aside>
    </div>
    <p className={styles.footerNote}>Bản mẫu giao diện Character Learner · Dữ liệu ứng viên và fixture chỉ phục vụ duyệt thiết kế. Không có chức năng xuất bản hay điều hướng tới mục từ chưa resolved.</p>
  </main>;
}
