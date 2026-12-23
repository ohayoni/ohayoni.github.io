import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { categories } from "../src/data/categories.js";
import { registry } from "../src/data/registry.js";
import { SITE_URL, TEST_SEO, CATEGORY_SEO, getSeoForRoute } from "../src/data/seo.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");

// 1. robots.txt
const robots = read("robots.txt");
assert.ok(robots.includes("Allow: /"));
assert.ok(robots.includes("Disallow: /history/"));
assert.ok(robots.includes("Disallow: /settings/"));
assert.ok(robots.includes("Disallow: /result/"));
assert.ok(robots.includes(`Sitemap: ${SITE_URL}/sitemap.xml`));

// 2. site.webmanifest & 404.html
const manifest = JSON.parse(read("site.webmanifest"));
assert.equal(manifest.lang, "ru");
assert.ok(Array.isArray(manifest.icons) && manifest.icons.length >= 2);
const notFound = read("404.html");
assert.ok(notFound.includes('content="noindex, nofollow"'));

// 3. sitemap.xml
const sitemap = read("sitemap.xml");
const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const expectedCount = 1 + categories.length + registry.length;
assert.equal(locs.length, expectedCount, "sitemap URL count mismatch");
assert.equal(new Set(locs).size, expectedCount, "duplicate URLs in sitemap");
assert.ok(locs.includes(`${SITE_URL}/`));

// 4. Все 25 статических HTML-страниц: уникальные title/description, canonical, OG, JSON-LD, H1
const pages = [
  { file: "index.html", url: `${SITE_URL}/` },
  ...categories.map((c) => ({
    file: `category/${c.id}/index.html`,
    url: `${SITE_URL}/category/${c.id}/`,
  })),
  ...registry.map((t) => ({
    file: `test/${t.id}/index.html`,
    url: `${SITE_URL}/test/${t.id}/`,
  })),
];

const titles = new Set();
const descs = new Set();

for (const p of pages) {
  assert.ok(locs.includes(p.url), `sitemap missing ${p.url}`);
  const html = read(p.file);
  const titleMatch = html.match(/<title>([^<]+)<\/title>/);
  const descMatch = html.match(/<meta name="description" content="([^"]+)">/);
  const canonMatch = html.match(/<link rel="canonical" href="([^"]+)">/);
  const ldMatch = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);

  assert.ok(titleMatch, `${p.file} missing <title>`);
  assert.ok(descMatch, `${p.file} missing meta description`);
  assert.ok(canonMatch, `${p.file} missing canonical`);
  assert.ok(ldMatch, `${p.file} missing JSON-LD`);
  assert.equal(canonMatch[1], p.url, `${p.file} canonical mismatch`);
  assert.ok(html.includes(`hreflang="ru" href="${p.url}"`), `${p.file} missing hreflang`);
  assert.ok(html.includes(`property="og:url" content="${p.url}"`), `${p.file} missing og:url`);
  assert.ok(html.includes("<h1>") || html.includes("<h1 "), `${p.file} missing static <h1>`);
  assert.ok(html.includes('href="/'), `${p.file} missing internal links`);

  const title = titleMatch[1];
  const desc = descMatch[1];
  assert.ok(!titles.has(title), `duplicate title: ${title}`);
  assert.ok(!descs.has(desc), `duplicate description: ${desc}`);
  titles.add(title);
  descs.add(desc);

  const parsedLd = JSON.parse(ldMatch[1]);
  assert.equal(parsedLd["@context"], "https://schema.org");
  assert.ok(Array.isArray(parsedLd["@graph"]) && parsedLd["@graph"].length >= 2);
}

// 5. Проверка отсутствия упоминаний источников для criticism
const critHtml = read("test/criticism/index.html");
assert.ok(!/psytests|сильченков|санников|эко|1989/i.test(critHtml), "criticism page must not mention sources");
assert.ok(
  !/psytests|сильченков|санников|эко|1989/i.test(JSON.stringify(TEST_SEO.criticism)),
  "criticism SEO metadata must not mention sources",
);

// 6. Проверка динамического getSeoForRoute для noindex-разделов
assert.equal(getSeoForRoute({ name: "history" }, { categories, getTest: () => null }).robots, "noindex, nofollow");
assert.equal(getSeoForRoute({ name: "settings" }, { categories, getTest: () => null }).robots, "noindex, nofollow");
assert.equal(Object.keys(CATEGORY_SEO).length, categories.length);
assert.equal(Object.keys(TEST_SEO).length, registry.length);

console.log(`OK: SEO audit passed (${pages.length} static pages, sitemap, robots, manifest, JSON-LD, 404)`);
