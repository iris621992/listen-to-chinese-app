import styles from "./CharacterDesignPreview.module.css";

type Box = readonly [x: number, y: number, width: number, height: number];
const FRAME: Box = [2, 2, 16, 16];

// Drawn rather than typed: many phone fonts have no glyph for the ideographic description characters.
const shapes: Record<string, readonly Box[]> = {
  "⿰": [[2, 2, 7, 16], [11, 2, 7, 16]],
  "⿱": [[2, 2, 16, 7], [2, 11, 16, 7]],
  "⿲": [[1, 2, 5, 16], [7.5, 2, 5, 16], [14, 2, 5, 16]],
  "⿳": [[2, 1, 16, 5], [2, 7.5, 16, 5], [2, 14, 16, 5]],
  "⿴": [FRAME, [6, 6, 8, 8]],
  "⿵": [FRAME, [6, 7, 8, 11]],
  "⿶": [FRAME, [6, 2, 8, 11]],
  "⿷": [FRAME, [7, 6, 11, 8]],
  "⿸": [FRAME, [7, 7, 11, 11]],
  "⿹": [FRAME, [2, 7, 11, 11]],
  "⿺": [FRAME, [7, 2, 11, 11]],
  "⿻": [[2, 2, 11, 11], [7, 7, 11, 11]],
  single: [FRAME],
  pin_shaped: [[6, 2, 8, 7], [2, 11, 7, 7], [11, 11, 7, 7]],
};

// semi_enclosure is absent: the code does not say which side is open, only a formula such as "⿺辶文" does.
const shapeOfCode: Record<string, string> = {
  single: "single", left_right: "⿰", top_bottom: "⿱", left_middle_right: "⿲", top_middle_bottom: "⿳",
  full_enclosure: "⿴", pin_shaped: "pin_shaped", inlaid: "⿻",
};

/** The structure as a small diagram followed by the parts; the name stays for screen readers and as a tooltip. */
export default function CharacterStructure({ code, name, formula }: {
  code: string | null;
  name: string | null;
  formula: string | null;
}) {
  const sign = formula?.[0] ?? "";
  const written = /[⿰-⿻]/u.test(sign);
  const boxes = shapes[written ? sign : shapeOfCode[code ?? ""] ?? ""];
  if (!boxes) return <>{[name, formula].filter(Boolean).join(" · ")}</>;
  const parts = written ? formula?.slice(1).trim() : formula;
  return (
    <span className={styles.structureFact}>
      <svg viewBox="0 0 20 20" role={name ? "img" : undefined} aria-label={name ?? undefined} aria-hidden={name ? undefined : true}>
        {name && <title>{name}</title>}
        {boxes.map(([x, y, width, height]) => <rect key={`${x}-${y}-${width}`} x={x} y={y} width={width} height={height} rx={1} />)}
      </svg>
      {parts && <span lang="zh">{parts}</span>}
    </span>
  );
}
