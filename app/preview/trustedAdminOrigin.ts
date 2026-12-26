/** The Admin sites that may hand a draft to a preview page. */
export function trustedAdminOrigin(origin: string) {
  return origin === "https://admin.yunchinese.com"
    || origin === "https://listen-to-chinese-staging.vercel.app"
    || /^https:\/\/listen-to-chinese-staging-[a-z0-9]+-listening-chinese-with-me\.vercel\.app$/u.test(origin)
    || (process.env.NODE_ENV === "development" && origin === "http://127.0.0.1:3087");
}
