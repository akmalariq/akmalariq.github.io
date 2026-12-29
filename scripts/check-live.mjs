#!/usr/bin/env node
// Compare a build with the public website.
//
//   node scripts/check-live.mjs before [dist]   every article that is live now is in dist/
//   node scripts/check-live.mjs after [dist]    the live site serves this build

import { readdir, readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join } from "node:path";

const OUT = process.argv[3] || join(new URL("..", import.meta.url).pathname, "dist");
const SITE = "https://akmalariq.dev";
const get = (path) => fetch(`${SITE}${path}`, { cache: "no-store", signal: AbortSignal.timeout(15_000) });
const paths = (xml) => [...xml.matchAll(/<loc>https:\/\/akmalariq\.dev([^<]+)<\/loc>/g)].map((m) => m[1]);
const mode = process.argv[2];

if (mode === "before") {
  const res = await get("/blog/sitemap.xml");
  if (!res.ok) throw new Error(`live blog sitemap: ${res.status}`);
  const articles = paths(await res.text()).filter((p) => /^\/blog\/[^/]+\/$/.test(p));
  const gone = articles.filter((p) => !existsSync(join(OUT, p, "index.html")));
  if (gone.length) {
    console.error(`This build would remove live articles:\n  ${gone.join("\n  ")}`);
    process.exit(1);
  }
  console.log(`All ${articles.length} live articles are in this build.`);
} else if (mode === "after") {
  const blog = paths(await readFile(join(OUT, "blog/sitemap.xml"), "utf8"));
  const assets = (await readdir(join(OUT, "blog/_assets"))).map((n) => `/blog/_assets/${n}`);
  const all = [...new Set(["/", "/projects/", "/guides/", "/blog/", "/blog/rss.xml", ...blog, ...assets])];
  // Cloudflare needs a moment to hand the new version to every location.
  let bad = all;
  for (let round = 0; round < 8 && bad.length; round++) {
    if (round) await new Promise((r) => setTimeout(r, 10_000));
    const results = await Promise.all(bad.map(async (p) => {
      try { return (await get(p)).status === 200 ? null : p; } catch { return p; }
    }));
    bad = results.filter(Boolean);
  }
  if (bad.length) {
    console.error(`Not reachable after the release:\n  ${bad.join("\n  ")}`);
    process.exit(1);
  }
  console.log(`${all.length} live addresses answer, including every article.`);
} else {
  console.error("usage: check-live.mjs before|after");
  process.exit(2);
}
