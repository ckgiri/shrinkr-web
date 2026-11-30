/** The site's public origin, without a trailing slash. Set NEXT_PUBLIC_SITE_URL on Vercel to use your own domain. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://shrinkr-app.vercel.app").replace(/\/$/, "");

export const SITE_NAME = "Shrinkr";
export const GITHUB_URL = "https://github.com/ckgiri/shrinkr";
export const NPM_URL = "https://www.npmjs.com/package/shrinkr";
export const SPONSOR_URL = "https://github.com/sponsors/ckgiri";
export const AUTHOR_URL = "https://github.com/ckgiri";

/** An absolute URL for a site path such as "/compress-image". */
export function absolute(path: string): string {
  return path === "/" ? `${SITE_URL}/` : `${SITE_URL}${path}`;
}
