/**
 * Lesson pages are the same for every reader, so Vercel keeps finished copies of them close to each reader.
 * A kept page cannot read the address's query, so next.config.ts sends the plain language choices here as a path:
 * /knowledge/characters?uiLang=vi&lang=vi is served by app/shared/[context] with the context "vi.vi.none".
 * Links to a word or character say prefetch={false}: a list would otherwise have dozens of lessons made at the same
 * time, which the database cannot answer.
 * Any other query (a search, a level, a filter) is left to the ordinary page, which is made for each request.
 */
const NONE = "none";
/** The enabled languages of config/interface-locales.v1.json. A test keeps the two the same. */
const LOCALE = "en|vi|ar";
const CHOICES = [
  { name: "uiLang", group: "ui", value: LOCALE },
  { name: "lang", group: "lang", value: LOCALE },
  { name: "knowledgeLang", group: "know", value: "user|zh" },
] as const;

/**
 * A lesson's address is the word or character, which arrives percent-encoded (lib/lessonAddress.ts). Old addresses with an
 * id are not kept: the ordinary page sends them on with their whole query.
 */
const WRITTEN = "[A-Za-z0-9]*(?:%[0-9A-Fa-f]{2}|[^\\x00-\\x7F])[^/]*";
/** Kept pages and the query names that change what each one shows. */
const PAGES = [
  { source: "/", path: "/home", changes: [] },
  { source: "/knowledge", path: "/knowledge", changes: ["q", "family", "searchBy", "cursor"] },
  { source: "/knowledge/vocabulary", path: "/knowledge/vocabulary", changes: ["q", "family", "searchBy"] },
  { source: "/knowledge/vocabulary/all", path: "/knowledge/vocabulary/all", changes: ["by", "value", "page"] },
  { source: `/knowledge/vocabulary/:publicId(${WRITTEN})`, path: "/knowledge/vocabulary/:publicId", changes: [] },
  { source: "/knowledge/characters", path: "/knowledge/characters", changes: [] },
  { source: "/knowledge/characters/all", path: "/knowledge/characters/all", changes: ["by", "value", "page"] },
  { source: `/knowledge/characters/:characterKey(${WRITTEN})`, path: "/knowledge/characters/:characterKey", changes: [] },
] as const;
const NEVER_KEPT = ["level", "levelSystem", "contentLang"];

type Query = { type: "query"; key: string; value?: string };

export function sharedPageRewrites() {
  const combinations = Array.from({ length: 2 ** CHOICES.length }, (_, bits) => CHOICES.map((_, index) => Boolean(bits & (1 << index))));
  return PAGES.flatMap(({ source, path, changes }) => combinations.map((given) => {
    const has: Query[] = CHOICES.filter((_, index) => given[index])
      .map(({ name, group, value }) => ({ type: "query", key: name, value: `(?<${group}>${value})` }));
    const missing: Query[] = [...CHOICES.filter((_, index) => !given[index]).map(({ name }) => name), ...NEVER_KEPT, ...changes]
      .map((key) => ({ type: "query", key }));
    const context = CHOICES.map(({ group }, index) => given[index] ? `:${group}` : NONE).join(".");
    return { source, destination: `/shared/${context}${path}`, ...(has.length ? { has } : {}), missing };
  }));
}

/** The query a kept page stands for, or null when the context is not one of ours. */
export function sharedPageQuery(context: unknown): Record<string, string> | null {
  const values = typeof context === "string" ? context.split(".") : [];
  if (values.length !== CHOICES.length) return null;
  const query: Record<string, string> = {};
  for (const [index, { name, value }] of CHOICES.entries()) {
    if (values[index] === NONE) continue;
    if (!value.split("|").includes(values[index])) return null;
    query[name] = values[index];
  }
  return query;
}

/** The address the reader sees, for a page that may be a kept one. */
export function visiblePath(pathname: string) {
  const inner = pathname.match(/^\/shared\/[^/]+(\/.*)$/u)?.[1];
  return inner ? inner.replace(/^\/home$/u, "/") : pathname;
}
