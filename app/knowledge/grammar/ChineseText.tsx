import { Fragment } from "react";

const MARKS = "，。、：；“”？！…（）/";
const CHINESE = new RegExp(`([\\p{Script=Han}${MARKS}]*\\p{Script=Han}[\\p{Script=Han}${MARKS}]*)`, "u");
const WORDS = /(\p{L}+(?:[ /,]+\p{L}+)*)/u;

const escaped = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&");

/** The Chinese words written in a formula, such as 虽然 and 但是. */
export const wordsIn = (formula: string): string[] => formula.match(/\p{Script=Han}+/gu) ?? [];

/** Text in the page language with Chinese in it. The Chinese parts are marked as such. */
export function Mixed({ children }: { children: string }) {
  return children.split(CHINESE).map((part, index) => index % 2
    ? <span key={index} lang="zh">{part}</span> : <Fragment key={index}>{part}</Fragment>);
}

/** A formula such as “S + 把 + O + V + nơi chốn”. The words that describe a slot stand back. */
export function Formula({ children }: { children: string }) {
  return children.split(CHINESE).map((part, index) => index % 2
    ? <span key={index} lang="zh">{part}</span>
    : <Fragment key={index}>{part.split(WORDS).map((word, place) => place % 2 && !/^[A-Z /,]+$/u.test(word)
      ? <i key={place}>{word}</i> : word)}</Fragment>);
}

/** A Chinese sentence in which the words of the pattern stand out. */
export function Example({ text, words }: { text: string; words: readonly string[] }) {
  const longestFirst = [...new Set(words)].sort((left, right) => right.length - left.length).map(escaped);
  if (!longestFirst.length) return text;
  return text.split(new RegExp(`(${longestFirst.join("|")})`, "u")).map((part, index) => index % 2
    ? <mark key={index}>{part}</mark> : part);
}
