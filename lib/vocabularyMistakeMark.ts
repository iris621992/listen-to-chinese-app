/**
 * An approved copy marks a sentence that is wrong (✕) or one that is possible elsewhere but not
 * what the learner means here (△). Vocabulary v5 has no field for the mark, so △ is written at the
 * start of the sentence. The mark is shown on its own and never as part of the Chinese.
 */
export function splitMistakeMark(expression: string): { mark: "✕" | "△"; expression: string } {
  const text = expression.replace(/^\s*△\s*/u, "");
  return text === expression ? { mark: "✕", expression } : { mark: "△", expression: text };
}
