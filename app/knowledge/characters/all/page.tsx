// The browser downloads only the small slices of this font that hold the characters on the page.
import "lxgw-wenkai-gb-web/lxgwwenkaigb-regular/result.min.css";
import Link from "next/link";
import { listCharacters, type LibraryCharacter } from "@/lib/knowledgeLibrary";
import { lessonPath } from "@/lib/lessonAddress";
import { readLibraryContext, type LibrarySearchParams } from "../../_library/context";
import { libraryCopy } from "../../_library/copy";
import { pinyinLetter } from "../../_library/browse";
import EntryBrowser, { type Mode } from "../../_library/EntryBrowser";
import styles from "../../_library/Library.module.css";
import { listMetadata } from "@/lib/listMetadata";

export const dynamic = "force-dynamic";

export const generateMetadata = listMetadata("allCharacters");

export default async function AllCharactersPage({ searchParams }: { searchParams: LibrarySearchParams }) {
  const { locale, context, one } = await readLibraryContext(searchParams);
  const copy = libraryCopy(locale).characters;
  const vi = locale === "vi";
  const modes: Mode<LibraryCharacter>[] = [
    { by: "pinyin", name: "Pinyin", values: character => character.pinyin.map(pinyinLetter) },
    { by: "radical", name: vi ? "Bộ thủ" : "Radical", values: character => character.radical ? [character.radical] : [] },
    {
      by: "strokes", name: vi ? "Số nét" : "Strokes",
      values: character => character.strokes ? [String(character.strokes)] : [],
      order: (left, right) => Number(left) - Number(right),
    },
  ];
  const characters = await listCharacters(locale);
  const byPinyin = new Intl.Collator("en");
  return <EntryBrowser family="characters" locale={locale} context={context} modes={modes}
    items={characters && [...characters].sort((left, right) => byPinyin.compare(left.pinyin[0] ?? "", right.pinyin[0] ?? ""))}
    view={{ by: one("by"), value: one("value"), page: one("page") }}>
    {shown => <div className={styles.characterGrid}>{shown.map(character => <Link key={character.key} href={{ pathname: lessonPath("characters", character.glyph), query: context }} prefetch={false}
      className={styles.characterCard}>
      <span lang="zh" className={styles.glyph}>{character.glyph}</span>
      <strong>{character.pinyin.join(", ")}</strong>
      <span>{vi ? character.hanViet.join(", ") : character.strokes ? copy.strokes(character.strokes) : ""}</span>
    </Link>)}</div>}
  </EntryBrowser>;
}
