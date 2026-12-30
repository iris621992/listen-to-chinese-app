type StrokeCorrection = {
  strokeIndex: number;
  /** The exact upstream outline this replaces; any other outline is left alone. */
  upstream: string;
  stroke: string;
  median: number[][];
};

/**
 * Modifications (2026-12-30) to the locked chanind/hanzi-writer-data outlines, which
 * derive from the Arphic fonts and stay under the Arphic Public License.
 *
 * 开: upstream starts the left-falling stroke below the first horizontal, leaving a
 * gap. GF 0023-2020 (no. 0076) shows it starting at that horizontal.
 */
const CORRECTIONS: Readonly<Record<string, StrokeCorrection>> = {
  开: {
    strokeIndex: 2,
    upstream: "M 407 421 Q 411 464 413 514 Q 417 535 419 546 Q 425 568 403 578 Q 354 603 337 601 Q 316 597 333 574 Q 354 535 350 414 L 347 366 Q 347 245 264 128 Q 216 77 200 61 Q 185 48 182 41 Q 179 34 192 34 Q 208 34 230 49 Q 273 77 300 106 Q 373 187 394 314 Q 398 342 403 375 L 407 421 Z",
    stroke: "M 407 421 Q 414 490 422 566 Q 427 590 433 608 Q 438 630 420 642 Q 398 658 376 670 Q 351 674 357 657 Q 367 636 365 590 Q 360 510 350 414 L 347 366 Q 347 245 264 128 Q 216 77 200 61 Q 185 48 182 41 Q 179 34 192 34 Q 208 34 230 49 Q 273 77 300 106 Q 373 187 394 314 Q 398 342 403 375 L 407 421 Z",
    median: [[366, 665], [389, 640], [398, 606], [391, 520], [378, 400], [357, 262], [332, 196], [281, 115], [229, 66], [190, 42]],
  },
};

/** Applies the reviewed correction for a glyph, if any, to validated upstream stroke data. */
export function correctStrokeData<T extends { strokes: string[]; medians?: number[][][] }>(glyph: string, data: T): T {
  const fix = CORRECTIONS[glyph];
  if (!fix || data.strokes[fix.strokeIndex] !== fix.upstream) return data;
  return {
    ...data,
    strokes: data.strokes.map((stroke, index) => (index === fix.strokeIndex ? fix.stroke : stroke)),
    ...(data.medians && {
      medians: data.medians.map((median, index) => (index === fix.strokeIndex ? fix.median : median)),
    }),
  };
}
