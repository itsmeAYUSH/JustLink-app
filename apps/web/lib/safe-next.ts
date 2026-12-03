/**
 * Where to go after signing in or confirming an email (the `next` parameter): a path on this
 * site, or "/". The value is read the way a browser reads it, so tricks that only look like a
 * path stay on the site: "//evil.com", "/\evil.com", and "/<tab>/evil.com" (browsers drop tabs
 * and line breaks, which turns it into "//evil.com").
 */
export function safeNextPath(value: unknown): string {
  if (typeof value !== "string" || !value.startsWith("/")) return "/";
  const base = "https://same-site.invalid";
  try {
    const url = new URL(value, base);
    return url.origin === base ? `${url.pathname}${url.search}${url.hash}` : "/";
  } catch {
    return "/";
  }
}
