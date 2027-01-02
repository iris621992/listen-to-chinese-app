import { resolveInterfaceLocale } from "@/lib/interfaceLocaleRegistry";
import { LIST_PAGES, pageMetadata } from "@/lib/pageMetadata";

type Query = Record<string, string | string[] | undefined>;
// A search or a filter shows part of a page, so it is not given the page's own address.
const PARTIAL = ["q", "family", "searchBy", "cursor", "by", "value", "page"];
const one = (value: string | string[] | undefined) => typeof value === "string" ? value : undefined;

/** The generateMetadata of a page that lists lessons. */
export const listMetadata = (name: keyof typeof LIST_PAGES) => async ({ searchParams }: { searchParams?: Promise<Query> }) => {
  const query = (await searchParams) ?? {};
  const { code } = resolveInterfaceLocale(one(query.uiLang), one(query.lang));
  const page = LIST_PAGES[name];
  return pageMetadata(page[code === "vi" ? "vi" : "en"], code, PARTIAL.some((key) => query[key]) ? undefined : page.path);
};
