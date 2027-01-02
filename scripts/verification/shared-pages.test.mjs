import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import { sharedPageQuery, sharedPageRewrites, visiblePath } from "../../lib/sharedPages.ts";

const read = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), "utf8");
const rewrites = sharedPageRewrites();
/** Where an address is sent, following the rules the way Next.js does; null means the ordinary page. */
function sentTo(address) {
  const url = new URL(address, "https://yunchinese.com");
  for (const { source, destination, has = [], missing = [] } of rewrites) {
    const path = new RegExp(`^${source.replace(/:(\w+)\((.*)\)$/u, "(?<$1>$2)")}$`, "u").exec(url.pathname);
    if (!path || missing.some(({ key }) => url.searchParams.has(key))) continue;
    const groups = { ...path.groups };
    const matches = has.every(({ key, value }) => {
      const found = new RegExp(`^${value}$`, "u").exec(url.searchParams.get(key) ?? "");
      Object.assign(groups, found?.groups);
      return found;
    });
    if (matches) return destination.replace(/:(\w+)/gu, (_, name) => groups[name]);
  }
  return null;
}
const WORD = `/knowledge/vocabulary/${encodeURIComponent("超市")}`;
const OLD_WORD = `/knowledge/vocabulary/vocab_${"a1".repeat(32)}`;

test("lesson pages with plain language choices are served from kept copies", () => {
  assert.equal(sentTo("/"), "/shared/none.none.none/home");
  assert.equal(sentTo("/knowledge/characters?uiLang=vi&lang=vi"), "/shared/vi.vi.none/knowledge/characters");
  assert.equal(sentTo(`${WORD}?uiLang=en&knowledgeLang=zh`), `/shared/en.none.zh${WORD}`);
  // The search that led to a lesson changes only its "back to results" link, which the browser adds.
  assert.equal(sentTo(`${WORD}?uiLang=vi&q=hao`), `/shared/vi.none.none${WORD}`);
});

test("searches, filters, levels and personal pages are still made for each request", () => {
  for (const address of ["/knowledge?uiLang=vi&q=hao", "/knowledge?family=characters", "/knowledge/vocabulary?q=hao",
    "/knowledge/characters/all?uiLang=vi&by=radical", "/knowledge/vocabulary/all?page=2", "/?uiLang=vi&levelSystem=HSK&level=HSK1",
    "/?uiLang=xx", "/knowledge/vocabulary/vocab_1", `${OLD_WORD}?uiLang=vi`, "/knowledge/characters/character_6bf827fb-93ac-4d3a-bd77-c958b321be6a", "/practice?uiLang=vi", "/account?uiLang=vi", "/login"]) {
    assert.equal(sentTo(address), null, address);
  }
});

test("a context gives back the query it stands for, and nothing else is accepted", () => {
  assert.deepEqual(sharedPageQuery("vi.vi.zh"), { uiLang: "vi", lang: "vi", knowledgeLang: "zh" });
  assert.deepEqual(sharedPageQuery("none.none.none"), {});
  for (const context of ["xx.none.none", "vi.vi", "vi|en.none.none", "", undefined]) assert.equal(sharedPageQuery(context), null);
});

test("readers and links see the ordinary address", () => {
  assert.equal(visiblePath("/shared/vi.none.none/home"), "/");
  assert.equal(visiblePath("/shared/vi.vi.none/knowledge/characters"), "/knowledge/characters");
  assert.equal(visiblePath("/account"), "/account");
});

test("every enabled language is kept, and every kept page exists and never holds personal data", () => {
  const enabled = JSON.parse(read("config/interface-locales.v1.json")).locales.filter(({ enabled }) => enabled);
  for (const { code } of enabled) assert.ok(sharedPageQuery(`${code}.${code}.none`), code);
  for (const path of new Set(rewrites.map(({ destination }) => destination.replace(/^\/shared\/[^/]+/u, "").replace(/:(\w+)/gu, "[$1]")))) {
    const file = `app/shared/[context]${path}/page.tsx`;
    assert.ok(existsSync(new URL(`../../${file}`, import.meta.url)), file);
    const ordinary = read(file).match(/import Page\b.* from "@\/(.*)";/u)[1];
    for (const source of [read(file), read(`${ordinary}.tsx`)]) assert.doesNotMatch(source, /authServer|next\/headers|cookies\(/u);
  }
});

test("links to a lesson never load it ahead, or a list would ask the database for dozens at the same time", () => {
  const files = ["app", "components"].flatMap((folder) => readdirSync(new URL(`../../${folder}`, import.meta.url), { recursive: true })
    .filter((name) => name.endsWith(".tsx")).map((name) => `${folder}/${name}`));
  let found = 0;
  for (const file of files) {
    for (const [link] of read(file).matchAll(/<Link\b(?:=>|[^>])*>/gu)) {
      if (!/(?:wordPath|lessonPath)\(|entry\.href|source\.href|href=\{href\}/u.test(link)) continue;
      if (file === "app/knowledge/_library/parts.tsx" && link === "<Link href={href}>") continue; // the practice banner
      found += 1;
      assert.match(link, /prefetch=\{false\}/u, `${file}: ${link}`);
    }
  }
  assert.ok(found >= 9, `only ${found} lesson links were found`);
});
