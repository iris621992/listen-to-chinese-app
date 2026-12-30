"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import HanziWriter from "hanzi-writer";
import { correctStrokeData } from "@/lib/strokeDataCorrections";
import type { VocabularyCharacterWriting } from "@/lib/vocabularyCharacterDelivery";
import styles from "./CharacterWritingPreview.module.css";

type Props = {
  glyph: string;
  writing: VocabularyCharacterWriting;
  sourceStrokeIndices?: readonly number[];
  labels: {
    replay: string;
    unavailable: string;
  };
};

const LOCKED_REPOSITORY = "chanind/hanzi-writer-data";
const LOCKED_COMMIT = "68d10a4b21150cae5e1ebbd223eed289cf32d90c";
const AUTOPLAY_DELAY_MS = 420;
const STROKE_ANIMATION_SPEED = 0.55;
const DELAY_BETWEEN_STROKES_MS = 260;
// The demo's 104px static glyph occupies materially more visual ink than a 104px Hanzi Writer
// viewport because the source stroke geometry has its own internal whitespace. 16% padding keeps
// the real stroke drawing close to that approved visual footprint without changing the 176px pad.
const GLYPH_PADDING_RATIO = 0.16;
// Stroke-order playback is essential learning content, not decorative motion.
// Keep the full character hidden before playback even when the OS asks to reduce motion.
const prefersReducedMotion = false;

export function writingDataUrl(glyph: string, writing: VocabularyCharacterWriting) {
  if (
    writing.sourceRepository !== LOCKED_REPOSITORY
    || writing.sourceCommit !== LOCKED_COMMIT
    || writing.sourcePath !== `data/${glyph}.json`
  ) {
    return null;
  }

  return `https://raw.githubusercontent.com/${LOCKED_REPOSITORY}/${LOCKED_COMMIT}/data/${encodeURIComponent(glyph)}.json`;
}

export default function CharacterWritingPreview({ glyph, writing, sourceStrokeIndices, labels }: Props) {
  const sourceUrl = useMemo(() => writingDataUrl(glyph, writing), [glyph, writing]);
  const targetRef = useRef<HTMLDivElement | null>(null);
  const writerRef = useRef<ReturnType<typeof HanziWriter.create> | null>(null);
  const autoplayTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [reloadNonce, setReloadNonce] = useState(0);

  useEffect(() => {
    if (failed || !sourceUrl || !targetRef.current) return;

    const target = targetRef.current;
    const pad = target.parentElement;
    if (!pad) return;
    let active = true;
    const loadController = new AbortController();
    let writer: ReturnType<typeof HanziWriter.create> | null = null;
    let lastDimensions = "";

    // Hanzi Writer 3.7.3 prefixes SVG clips with location.href. A client-side
    // locale/query change invalidates those URLs and exposes the wide animation
    // medians. Bind only masks owned by this pad to stable local fragments.
    const bindLocalStrokeClips = () => {
      if (!active) return;
      const maskIds = new Set(
        Array.from(target.querySelectorAll("clipPath[id]"), (mask) => mask.id),
      );
      for (const path of target.querySelectorAll("[clip-path]")) {
        const maskId = path.getAttribute("clip-path")?.match(/#([^"'()\s]+)["']?\)$/u)?.[1];
        if (maskId && maskIds.has(maskId)) {
          path.setAttribute("clip-path", `url("#${maskId}")`);
        }
      }
    };
    // The library's load-success callback precedes its SVG mount. Observe child
    // insertion so initial and resized renderers are rebound before painting.
    const clipObserver = new MutationObserver(bindLocalStrokeClips);
    clipObserver.observe(target, { childList: true, subtree: true });

    const clearAutoplayTimer = () => {
      if (autoplayTimerRef.current !== null) {
        clearTimeout(autoplayTimerRef.current);
        autoplayTimerRef.current = null;
      }
    };

    const renderOrResizeWriter = () => {
      if (!active) return;
      // The grid child's automatic minimum can retain the old SVG dimensions
      // when the pad shrinks. Use the CSS-sized pad's interior, not its child,
      // so the SVG does not determine the next size it is asked to render.
      const width = pad.clientWidth;
      const height = pad.clientHeight;
      const dimensions = `${width}:${height}`;
      if (width < 1 || height < 1 || dimensions === lastDimensions) return;
      lastDimensions = dimensions;
      const padding = Math.round(Math.min(width, height) * GLYPH_PADDING_RATIO);

      // Layout and language changes keep the current writer and animation state.
      if (writer) {
        writer.updateDimensions({ width, height, padding });
        bindLocalStrokeClips();
        return;
      }

      clearAutoplayTimer();
      target.replaceChildren();
      writerRef.current = null;
      setLoading(true);

      writer = HanziWriter.create(target, glyph, {
        width,
        height,
        padding,
        showOutline: true,
        showCharacter: prefersReducedMotion,
        strokeColor: "#2f4b3a",
        outlineColor: "#d9ded7",
        strokeAnimationSpeed: STROKE_ANIMATION_SPEED,
        delayBetweenStrokes: DELAY_BETWEEN_STROKES_MS,
        renderer: "svg",
        charDataLoader: (character, onLoad, onError) => {
          if (character !== glyph) {
            onError(new Error("writing-character-mismatch"));
            return;
          }

          fetch(sourceUrl, { cache: "force-cache", signal: loadController.signal })
            .then((response) => {
              if (!response.ok) throw new Error("writing-data-unavailable");
              return response.json();
            })
            .then((payload) => {
              if (
                !payload
                || typeof payload !== "object"
                || !Array.isArray(payload.strokes)
                || !Array.isArray(payload.medians)
                || payload.strokes.length === 0
                || payload.medians.length !== payload.strokes.length
              ) {
                throw new Error("writing-data-invalid");
              }
              payload = correctStrokeData(glyph, payload);
              if (!active) return;
              if (!sourceStrokeIndices) {
                onLoad(payload);
                return;
              }

              // A regional order references the exact glyph's original stroke indices.
              const count = payload.strokes.length;
              if (
                sourceStrokeIndices.length !== count
                || new Set(sourceStrokeIndices).size !== count
                || sourceStrokeIndices.some((index) => !Number.isInteger(index) || index < 0 || index >= count)
              ) {
                throw new Error("writing-stroke-order-invalid");
              }
              onLoad({
                ...payload,
                strokes: sourceStrokeIndices.map((index) => payload.strokes[index]),
                medians: sourceStrokeIndices.map((index) => payload.medians[index]),
                radStrokes: Array.isArray(payload.radStrokes)
                  ? sourceStrokeIndices.flatMap((index, resultIndex) => payload.radStrokes.includes(index) ? [resultIndex] : [])
                  : undefined,
              });
            })
            .catch((error) => {
              if (active) onError(error);
            });
        },
        onLoadCharDataSuccess: () => {
          if (!active || !writer) return;
          const loadedWriter = writer;
          writerRef.current = loadedWriter;
          setLoading(false);
          clearAutoplayTimer();
          autoplayTimerRef.current = setTimeout(() => {
            if (!active || writerRef.current !== loadedWriter) return;
            void loadedWriter.animateCharacter();
            autoplayTimerRef.current = null;
          }, AUTOPLAY_DELAY_MS);
        },
        onLoadCharDataError: () => {
          if (!active) return;
          clearAutoplayTimer();
          writerRef.current = null;
          setLoading(false);
          setFailed(true);
        },
      });
    };

    renderOrResizeWriter();
    const resizeObserver = new ResizeObserver(renderOrResizeWriter);
    resizeObserver.observe(pad);

    return () => {
      active = false;
      loadController.abort();
      clearAutoplayTimer();
      resizeObserver.disconnect();
      clipObserver.disconnect();
      if (writerRef.current === writer) writerRef.current = null;
      writer = null;
      target.replaceChildren();
    };
  }, [failed, glyph, reloadNonce, sourceStrokeIndices, sourceUrl]);

  if (!sourceUrl) return null;

  const replay = () => {
    if (autoplayTimerRef.current !== null) {
      clearTimeout(autoplayTimerRef.current);
      autoplayTimerRef.current = null;
    }

    if (failed || !writerRef.current) {
      setFailed(false);
      setReloadNonce((value) => value + 1);
      return;
    }

    void writerRef.current.animateCharacter();
  };

  return (
    <div className={styles.wrap}>
      <div className={styles.writingPad} aria-busy={loading}>
        {failed ? (
          <p className={styles.unavailable}>{labels.unavailable}</p>
        ) : (
          <>
            <div ref={targetRef} className={styles.writerTarget} aria-hidden="true" />
            {loading ? <span className={styles.loading} aria-hidden="true">…</span> : null}
          </>
        )}

        {!loading ? (
          <button
            type="button"
            className={styles.replayIcon}
            onClick={replay}
            aria-label={labels.replay}
            title={labels.replay}
          >
            <span aria-hidden="true">↻</span>
          </button>
        ) : null}
      </div>
    </div>
  );
}
