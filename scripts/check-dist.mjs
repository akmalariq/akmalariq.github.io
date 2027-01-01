#!/usr/bin/env node
// Check the finished site in dist/ before anyone can release it:
//   - every page has a title, and every public page a description and canonical
//   - every internal link, image, stylesheet and script points at a real file
//   - structured data is valid JSON
//   - every address in both sitemaps exists
//
//   node scripts/check-dist.mjs [dist folder]

import { readdir, readFile } from "node:fs/promises";
import { existsSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = new URL("..", import.meta.url).pathname.replace(/\/$/, "");
const OUT = process.argv[2] || join(ROOT, "dist");
const SITE = "https://akmalariq.dev";

// Search-engine ownership files are one line of text, not pages.
const NOT_A_PAGE = /^(google[0-9a-f]+|[A-Za-z0-9_-]{40,})\.html$/;
// Served by Cloudflare Functions or by other projects on the same domain.
const ELSEWHERE = [/^\/api\//, /^\/guides\/files\//, /^\/projects\/(ooh-media-planner|dompet|dashboard-factory)/, /^\/cdn-cgi\//];

const problems = [];
const add = (page, text) => problems.push(`${page}: ${text}`);

const files = (await readdir(OUT, { recursive: true, withFileTypes: true }))
  .filter((e) => e.isFile() && e.name.endsWith(".html"))
  .map((e) => join(e.parentPath, e.name));

function exists(pathname) {
  const full = join(OUT, decodeURIComponent(pathname));
  if (existsSync(full) && statSync(full).isFile()) return true;
  return existsSync(join(full, "index.html")) || existsSync(`${full.replace(/\/$/, "")}.html`);
}

for (const file of files) {
  const page = "/" + relative(OUT, file);
  if (NOT_A_PAGE.test(page.slice(1))) continue;
  const html = (await readFile(file, "utf8")).replace(/<!--[\s\S]*?-->/g, "");
  const has = (re) => re.test(html);

  if (!has(/<title>[^<]+<\/title>/i)) add(page, "no title");
  const hidden = has(/<meta[^>]+name="robots"[^>]+noindex/i) || has(/http-equiv="refresh"/i) || page === "/404.html";
  if (!hidden) {
    if (!has(/<meta[^>]+name="description"[^>]+content="[^"]+"/i)) add(page, "no description");
    if (!has(/<link[^>]+rel="canonical"/i)) add(page, "no canonical address");
  }

  for (const [, json] of html.matchAll(/<script[^>]+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)) {
    try { JSON.parse(json); } catch (err) { add(page, `broken structured data (${err.message})`); }
  }

  const base = new URL(page.replace(/index\.html$/, ""), SITE);
  const markup = html.replace(/<script\b(?![^>]*\bsrc=)[\s\S]*?<\/script>/gi, "").replace(/<(pre|code)\b[\s\S]*?<\/\1>/gi, "");
  for (const [, raw] of markup.matchAll(/<[a-z][^>]*?\s(?:href|src)="([^"]*)"/gi)) {
    const link = raw.replaceAll("&amp;", "&").trim();
    if (!link || /^(#|mailto:|tel:|data:|blob:|javascript:)/i.test(link)) continue;
    let url;
    try { url = new URL(link, base); } catch { add(page, `unreadable link ${link}`); continue; }
    if (url.origin !== SITE || ELSEWHERE.some((re) => re.test(url.pathname))) continue;
    if (!exists(url.pathname)) add(page, `link to missing ${url.pathname}`);
  }
}

for (const map of ["sitemap.xml", "blog/sitemap.xml"]) {
  const file = join(OUT, map);
  if (!existsSync(file)) { add(map, "missing"); continue; }
  for (const [, loc] of (await readFile(file, "utf8")).matchAll(/<loc>([^<]+)<\/loc>/g)) {
    const url = new URL(loc);
    if (url.origin === SITE && !ELSEWHERE.some((re) => re.test(url.pathname)) && !exists(url.pathname)) add(map, `lists missing ${url.pathname}`);
  }
}

if (problems.length) {
  console.error(`${problems.length} problem(s) in ${files.length} pages:\n  ${[...new Set(problems)].join("\n  ")}`);
  process.exit(1);
}
console.log(`${files.length} pages checked: links, metadata, structured data and sitemaps are fine.`);
