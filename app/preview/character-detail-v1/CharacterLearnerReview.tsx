import { Fragment, type ReactNode } from "react";
import { VocabularyRichInline } from "@/app/knowledge/vocabulary/[publicId]/VocabularyRichText";
import { parseVocabularyRichTextBlocks } from "@/lib/vocabularyRichTextBlocks";
import type { CharacterLessonSection } from "./CharacterLessonLayout";

function safeSource(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password ? url.href : null;
  } catch {
    return null;
  }
}

export function CharacterMarkdownInline({ text }: { text: string }) {
  const parts: ReactNode[] = [];
  const pattern = /\[([^\]\n]+)\]\(([^\s()]+)\)|`([^`\n]+)`/gu;
  let cursor = 0;
  for (const match of text.matchAll(pattern)) {
    const index = match.index;
    if (index > cursor) parts.push(<VocabularyRichInline key={cursor} text={text.slice(cursor, index)} />);
    const url = match[2] && safeSource(match[2]);
    parts.push(match[3] !== undefined ? <code key={index}>{match[3]}</code>
      : url ? <a key={index} href={url}><VocabularyRichInline text={match[1]} /></a>
      : <VocabularyRichInline key={index} text={match[0]} />);
    cursor = index + match[0].length;
  }
  if (cursor < text.length) parts.push(<VocabularyRichInline key={cursor} text={text.slice(cursor)} />);
  return <>{parts}</>;
}

function ReviewLines({ lines }: { lines: string[] }) {
  return lines.map((line, index) => <Fragment key={index}>
    {index > 0 && <br />}<CharacterMarkdownInline text={line} />
  </Fragment>);
}

export function CharacterMarkdown({ markdown }: { markdown: string }) {
  const chunks = markdown.split(/(^#{1,6} .+$)/mu).filter(part => part.trim());
  return chunks.map((part, index) => {
    const heading = part.match(/^(#{1,6}) (.+)$/u);
    if (heading) {
      const Heading = heading[1].length <= 3 ? "h3" : "h4";
      return <Heading key={index}><CharacterMarkdownInline text={heading[2]} /></Heading>;
    }
    return <Fragment key={index}>
      {parseVocabularyRichTextBlocks(part).map((block, i) => {
        if (block.kind === "heading") return <h4 key={i}><CharacterMarkdownInline text={block.text} /></h4>;
        if (block.kind === "list") return <ul key={i}>
          {block.items.map((item, j) => <li key={j}><ReviewLines lines={item} /></li>)}
        </ul>;
        if (block.kind === "table") {
          const width = block.headers.length;
          const strokes = width === 3 && block.rows.every(row => /^\d+$/u.test(row[0]));
          return <div key={i} className={strokes ? "character-content-table character-stroke-table" : "character-content-table"}>
            <table>
              <thead><tr>{block.headers.map((cell, j) => <th key={j} scope="col"><CharacterMarkdownInline text={cell} /></th>)}</tr></thead>
              <tbody>{block.rows.map((row, j) => <tr key={j}>{row.map((cell, k) =>
                <td key={k}><CharacterMarkdownInline text={cell} /></td>)}</tr>)}</tbody>
            </table>
          </div>;
        }
        if (block.lines.length === 1 && /^-{3,}$/u.test(block.lines[0])) return <hr key={i} />;
        return <p key={i}><ReviewLines lines={block.lines} /></p>;
      })}
    </Fragment>;
  });
}

export function characterLearnerReviewSections(markdown: string, fallbackLabel: string): CharacterLessonSection[] {
  const sections: { id: string; label: string; lines: string[] }[] = [];
  let preamble: string[] = [];
  let mainSection = 0;
  const started = new Set<string>();
  for (const line of markdown.split(/\r?\n/u)) {
    const heading = line.match(/^(#{3,4}) (.+)$/u);
    let id: string | undefined;
    if (heading?.[1] === "###") id = ["recognition", "construction", "related"][mainSection++] ?? `review-${mainSection}`;
    else if (heading && /笔顺|thứ tự nét|stroke order/iu.test(heading[2])) id = "writing";
    else if (heading && /^(参考资料|参考資料|tài liệu tham khảo|references)$/iu.test(heading[2])) id = "sources";
    if (id && heading && !started.has(id)) {
      started.add(id);
      sections.push({ id, label: heading[2], lines: preamble });
      preamble = [];
    } else if (sections.length) {
      sections.at(-1)?.lines.push(line);
    } else {
      preamble.push(line);
    }
  }
  if (!sections.length) sections.push({ id: "recognition", label: fallbackLabel, lines: preamble });
  return sections.map((section, index) => ({
    id: section.id,
    label: section.label,
    overview: index === 0,
    content: <CharacterMarkdown markdown={section.lines.join("\n")} />,
  }));
}
