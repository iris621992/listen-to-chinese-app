"use client";

import { usePageQuery } from "@/components/usePageAddress";

const COPY = {
  vi: { body: "Chưa tải được trang này. Bạn thử lại sau ít phút nhé.", again: "Tải lại trang" },
  en: { body: "This page could not be loaded. Please try again in a few minutes.", again: "Reload the page" },
  ar: { body: "تعذر تحميل هذه الصفحة. يرجى المحاولة مرة أخرى بعد بضع دقائق.", again: "إعادة تحميل الصفحة" },
};

/** Shown when a kept page has no copy yet and the database cannot be read. */
export default function KeptPageError() {
  const query = usePageQuery();
  const locale = query.get("uiLang") ?? query.get("lang");
  const copy = locale === "vi" || locale === "ar" ? COPY[locale] : COPY.en;
  return <main className="grid min-h-[50vh] place-items-center p-8 text-center" dir={locale === "ar" ? "rtl" : "ltr"}>
    <div>
      <p>{copy.body}</p>
      <button type="button" className="mt-4 min-h-11 cursor-pointer underline" onClick={() => window.location.reload()}>{copy.again}</button>
    </div>
  </main>;
}
