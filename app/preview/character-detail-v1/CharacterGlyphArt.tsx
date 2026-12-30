"use client";

import { useEffect, useState } from "react";
import { buildCharacterWritingAsset } from "@/lib/vocabularyCharacterDelivery";
import { writingDataUrl } from "@/app/knowledge/vocabulary/[publicId]/CharacterWritingPreview";
import { correctStrokeData } from "@/lib/strokeDataCorrections";
import styles from "./CharacterGlyphArt.module.css";

type Props = {
  glyph: string;
  className?: string;
  /** The page heading by default; "b" for an inline glyph such as the regular-script stage. */
  as?: "h1" | "b";
};

/**
 * A glyph (the large header one, or the regular-script stage) drawn from the same Hanzi Writer stroke data as the
 * stroke-order pad so both boxes share one hand. Until the data loads, or when a
 * glyph has no data, the plain text glyph stays visible. The text always stays
 * in the element for screen readers, search and copy.
 */
export default function CharacterGlyphArt({ glyph, className, as: Tag = "h1" }: Props) {
  const [strokes, setStrokes] = useState<{ glyph: string; paths: string[] } | null>(null);

  useEffect(() => {
    const sourceUrl = writingDataUrl(glyph, buildCharacterWritingAsset(glyph));
    if (!sourceUrl) return;
    const controller = new AbortController();
    // Same URL and cache mode as the stroke-order pad: the browser fetches it once.
    fetch(sourceUrl, { cache: "force-cache", signal: controller.signal })
      .then((response) => (response.ok ? response.json() : null))
      .then((payload) => {
        const paths = payload && Array.isArray(payload.strokes) ? payload.strokes : [];
        if (paths.length > 0 && paths.every((path: unknown) => typeof path === "string")) {
          setStrokes({ glyph, paths: correctStrokeData(glyph, { strokes: paths as string[] }).strokes });
        }
      })
      .catch(() => {});
    return () => controller.abort();
  }, [glyph]);

  const paths = strokes?.glyph === glyph ? strokes.paths : null;

  return (
    <Tag data-testid={Tag === "h1" ? "character-glyph" : undefined} className={`${className ?? ""} ${styles.glyph}`} lang="zh">
      <span className={paths ? styles.hiddenText : undefined}>{glyph}</span>
      {paths && (
        <svg className={styles.art} viewBox="0 0 1024 1024" aria-hidden="true" focusable="false">
          {/* Hanzi Writer data uses a 1024 grid with y pointing up and baseline at 900. */}
          <g transform="translate(0 900) scale(1 -1)">
            {paths.map((path, index) => <path key={index} d={path} />)}
          </g>
        </svg>
      )}
    </Tag>
  );
}
