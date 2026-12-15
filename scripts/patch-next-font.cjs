const { readFileSync, writeFileSync } = require("node:fs");

// Next.js 15.5 does not have the fix for extensionless Google Fonts URLs.
// See https://github.com/vercel/next.js/pull/100158. The Chrome user agent
// used by next/font requests WOFF2 when a URL has no explicit extension.
const loader = require.resolve("next/dist/compiled/@next/font/dist/google/loader.js");
const source = readFileSync(loader, "utf8");
const legacy = String.raw`const ext = /\.(woff|woff2|eot|ttf|otf)$/.exec(googleFontFileUrl)[1];`;
const fixed = String.raw`const ext = /\.(woff|woff2|eot|ttf|otf)$/.exec(googleFontFileUrl.split(/[?#]/, 1)[0])?.[1] ?? "woff2";`;

if (source.includes(legacy)) {
  writeFileSync(loader, source.replace(legacy, fixed));
}
