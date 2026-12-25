import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { categories, categoryOf } from "../src/data/categories.js";
import { getTest, registry } from "../src/data/registry.js";
import {
  CATEGORY_SEO,
  HOME_SEO,
  OG_IMAGE,
  SITE_NAME,
  SITE_URL,
  TEST_SEO,
} from "../src/data/seo.js";
import { escapeHTML, pluralMethods } from "../src/utils.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const LASTMOD = new Date().toISOString().slice(0, 10);

// Извлекаем SVG-спрайт и диалоги из текущего index.html, чтобы не дублировать их вручную
const currentIndex = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
const svgMatch = currentIndex.match(/<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"[\s\S]*?<\/svg>/);
if (!svgMatch) throw new Error("SVG sprite not found in index.html");
const SVG_SPRITE = svgMatch[0];

const GTM_HEAD = `<script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
})(window,document,'script','dataLayer','GTM-WRXZ69JC');</script>`;

const GTM_BODY = `<noscript><iframe src="https://www.googletagmanager.com/ns.html?id=GTM-WRXZ69JC" height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>`;

const DIALOGS = `<dialog id="dlg" aria-labelledby="dlg-msg"><form method="dialog"><p id="dlg-msg"></p><div class="dlg-actions"><button class="btn btn-outline" value="cancel">Отмена</button><button class="btn btn-primary" id="dlg-ok" value="ok">OK</button></div></form></dialog>
<dialog id="share-dlg" aria-labelledby="share-title"><div class="share-box"><div class="row-between"><h2 id="share-title">Поделиться результатом</h2><button class="btn btn-ghost btn-sm" data-action="share-close">Закрыть</button></div><canvas id="share-canvas" class="share-canvas" role="img" aria-label="Карточка с результатом"></canvas><p class="share-note">Картинка собирается прямо на вашем устройстве, ничего не отправляется на сервер.</p><div class="stack"><button class="btn btn-primary" id="share-send" data-action="share-send"></button><button class="btn btn-outline" id="share-copy-img" data-action="share-copy-img" hidden></button><button class="btn btn-outline" id="share-copy-text" data-action="share-copy-text"></button></div></div></dialog>
<dialog id="search-dlg" aria-label="Поиск по методикам"><div class="search-box"><div class="search-field"><svg class="ico" aria-hidden="true" focusable="false"><use href="#i-search"/></svg><input id="search-input" type="search" placeholder="Поиск методик и категорий…" autocomplete="off" spellcheck="false" role="combobox" aria-expanded="true" aria-autocomplete="list" aria-controls="search-results" aria-label="Поиск по методикам"><button type="button" class="search-esc" data-action="search-close" aria-label="Закрыть поиск">Esc</button></div><ul id="search-results" class="search-results" role="listbox" aria-label="Найденные методики"></ul><div class="search-foot"><span><kbd>↑</kbd> <kbd>↓</kbd> выбрать</span><span><kbd>Enter</kbd> открыть</span><span><kbd>Ctrl</kbd>+<kbd>K</kbd> поиск</span></div></div></dialog>
<div id="toast" role="status" aria-live="polite"></div>
<noscript><p style="padding:20px">Для интерактивного прохождения методик нужен включённый JavaScript.</p></noscript>`;

function jsonLdScript(graph) {
  const safe = JSON.stringify({ "@context": "https://schema.org", "@graph": graph })
    .replace(/</g, "\\u003c");
  return `<script type="application/ld+json">${safe}</script>`;
}

function faqSchema(faq) {
  if (!faq || !faq.length) return null;
  return {
    "@type": "FAQPage",
    mainEntity: faq.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.a,
      },
    })),
  };
}

function breadcrumbSchema(items) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

function renderFaqHtml(faq) {
  if (!faq || !faq.length) return "";
  return `<section class="card card-secondary" style="margin-top:24px"><div class="card-content"><h2>Частые вопросы</h2>${faq
    .map(
      (item) =>
        `<div style="margin-top:12px"><h3>${escapeHTML(item.q)}</h3><p class="small muted">${escapeHTML(item.a)}</p></div>`,
    )
    .join("")}</div></section>`;
}

function renderPage({
  prefix = "",
  title,
  description,
  canonical,
  ogType = "website",
  ogAlt,
  robots = "index, follow, max-image-preview:large, max-snippet:-1",
  preloadHero = false,
  jsonLd = [],
  staticBody = "",
}) {
  const rel = (p) => `${prefix}${p}`;
  const preload = preloadHero
    ? `\n<link rel="preload" as="image" href="${rel("picture.jpeg")}">`
    : "";
  return `<!doctype html>
<html lang="ru" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHTML(title)}</title>
<meta name="description" content="${escapeHTML(description)}">
<meta name="robots" content="${escapeHTML(robots)}">
<meta name="google-site-verification" content="yY58B69H6i-hP19LcG1EGNR7GVqlaTwQNzHjG4FpS0w">
<meta name="theme-color" content="#ffffff">
<link rel="canonical" href="${escapeHTML(canonical)}">
<link rel="alternate" hreflang="ru" href="${escapeHTML(canonical)}">
<link rel="alternate" hreflang="x-default" href="${escapeHTML(canonical)}">
<link rel="manifest" href="${rel("site.webmanifest")}">
<meta property="og:type" content="${escapeHTML(ogType)}">
<meta property="og:locale" content="ru_RU">
<meta property="og:site_name" content="${escapeHTML(SITE_NAME)}">
<meta property="og:title" content="${escapeHTML(title)}">
<meta property="og:description" content="${escapeHTML(description)}">
<meta property="og:url" content="${escapeHTML(canonical)}">
<meta property="og:image" content="${OG_IMAGE}">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="2400">
<meta property="og:image:height" content="1260">
<meta property="og:image:alt" content="${escapeHTML(ogAlt || title)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${escapeHTML(title)}">
<meta name="twitter:description" content="${escapeHTML(description)}">
<meta name="twitter:image" content="${OG_IMAGE}">
<link rel="icon" type="image/png" sizes="64x64" href="${rel("favicon.png")}">
<link rel="apple-touch-icon" sizes="180x180" href="${rel("apple-touch-icon.png")}">${preload}
<!-- Icons: Lucide (ISC) https://lucide.dev -->
<link rel="stylesheet" href="${rel("styles/tokens.css")}">
<link rel="stylesheet" href="${rel("styles/layout.css")}">
<link rel="stylesheet" href="${rel("styles/components.css")}">
<link rel="stylesheet" href="${rel("styles/features.css")}">
${jsonLd.length ? jsonLdScript(jsonLd) : ""}
${GTM_HEAD}
</head>
<body>
${GTM_BODY}
${SVG_SPRITE}
<a class="skip-link" href="#main">К содержимому</a>
<div id="app">${staticBody}</div>
${DIALOGS}
<script type="module" src="${rel("src/main.js")}"></script>
</body>
</html>
`;
}

function writeOut(relPath, content) {
  const full = path.join(ROOT, relPath);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content, "utf8");
}

// 1. Главная страница (index.html)
const homeGraph = [
  {
    "@type": "WebSite",
    "@id": `${SITE_URL}/#website`,
    url: `${SITE_URL}/`,
    name: SITE_NAME,
    description: HOME_SEO.description,
    inLanguage: "ru-RU",
  },
  {
    "@type": "WebApplication",
    "@id": `${SITE_URL}/#app`,
    name: `${SITE_NAME} — диагностический комплекс`,
    url: `${SITE_URL}/`,
    applicationCategory: "EducationalApplication",
    operatingSystem: "Any",
    inLanguage: "ru-RU",
    isAccessibleForFree: true,
    offers: { "@type": "Offer", price: "0", priceCurrency: "RUB" },
    description: HOME_SEO.description,
  },
  {
    "@type": "ItemList",
    name: "Методики и практики профориентации",
    numberOfItems: registry.length,
    itemListElement: registry.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.title,
      url: `${SITE_URL}/test/${item.id}/`,
    })),
  },
  faqSchema(HOME_SEO.faq),
].filter(Boolean);

const homeStatic = `<main id="main"><div class="container" style="padding:32px 16px">
  <h1>${escapeHTML(HOME_SEO.h1)}</h1>
  <p class="muted" style="margin:12px 0 24px">${escapeHTML(HOME_SEO.lead)}</p>
  <nav aria-label="Категории методик">
    ${categories
      .map((cat) => {
        const items = cat.tests.map(getTest).filter(Boolean);
        return `<section style="margin-bottom:24px">
          <h2><a href="/category/${escapeHTML(cat.id)}/">${escapeHTML(cat.title)}</a></h2>
          <p class="small muted">${escapeHTML(cat.brief)}</p>
          <ul>${items
            .map(
              (t) =>
                `<li><a href="/test/${escapeHTML(t.id)}/">${escapeHTML(t.title)}</a> — ${escapeHTML(t.brief)}</li>`,
            )
            .join("")}</ul>
        </section>`;
      })
      .join("")}
  </nav>
  ${renderFaqHtml(HOME_SEO.faq)}
</div></main>`;

writeOut(
  "index.html",
  renderPage({
    prefix: "",
    title: HOME_SEO.title,
    description: HOME_SEO.description,
    canonical: `${SITE_URL}/`,
    ogAlt: `${SITE_NAME} — ${pluralMethods(registry.length)} и практик для выбора профессии`,
    preloadHero: true,
    jsonLd: homeGraph,
    staticBody: homeStatic,
  }),
);

// 2. Страницы категорий (/category/<id>/index.html)
for (const cat of categories) {
  const seo = CATEGORY_SEO[cat.id];
  if (!seo) throw new Error(`Missing CATEGORY_SEO for ${cat.id}`);
  const items = cat.tests.map(getTest).filter(Boolean);
  const canonical = `${SITE_URL}/category/${cat.id}/`;

  const graph = [
    {
      "@type": "CollectionPage",
      "@id": `${canonical}#webpage`,
      url: canonical,
      name: seo.title,
      description: seo.description,
      inLanguage: "ru-RU",
      isPartOf: { "@id": `${SITE_URL}/#website` },
    },
    breadcrumbSchema([
      { name: "Главная", url: `${SITE_URL}/` },
      { name: cat.title, url: canonical },
    ]),
    {
      "@type": "ItemList",
      name: cat.title,
      numberOfItems: items.length,
      itemListElement: items.map((t, idx) => ({
        "@type": "ListItem",
        position: idx + 1,
        name: t.title,
        url: `${SITE_URL}/test/${t.id}/`,
      })),
    },
  ];

  const staticBody = `<main id="main"><div class="container" style="padding:32px 16px">
    <nav aria-label="Хлебные крошки" class="small muted"><a href="/">Главная</a> / <span>${escapeHTML(cat.title)}</span></nav>
    <h1 style="margin-top:12px">${escapeHTML(cat.title)}</h1>
    <p class="muted" style="margin:10px 0 20px">${escapeHTML(seo.about)}</p>
    <ul>${items
      .map(
        (t) =>
          `<li style="margin-bottom:10px"><a href="/test/${escapeHTML(t.id)}/"><strong>${escapeHTML(t.title)}</strong></a> (${escapeHTML(t.meta)}) — ${escapeHTML(t.brief)}</li>`,
      )
      .join("")}</ul>
  </div></main>`;

  writeOut(
    `category/${cat.id}/index.html`,
    renderPage({
      prefix: "../../",
      title: seo.title,
      description: seo.description,
      canonical,
      ogAlt: `${cat.title} — ${pluralMethods(items.length)}`,
      jsonLd: graph,
      staticBody,
    }),
  );
}

// 3. Страницы всех методик (/test/<id>/index.html)
for (const item of registry) {
  const seo = TEST_SEO[item.id];
  if (!seo) throw new Error(`Missing TEST_SEO for ${item.id}`);
  const cat = categoryOf(item.id);
  const canonical = `${SITE_URL}/test/${item.id}/`;
  const siblings = cat
    ? cat.tests
        .filter((id) => id !== item.id)
        .map(getTest)
        .filter(Boolean)
    : [];

  const graph = [
    {
      "@type": item.kind === "workshop" || item.kind === "reflection" ? "WebApplication" : "Quiz",
      "@id": `${canonical}#main`,
      name: item.title,
      description: seo.description,
      url: canonical,
      inLanguage: "ru-RU",
      isAccessibleForFree: true,
      ...(item.kind === "workshop" || item.kind === "reflection"
        ? {
            applicationCategory: "EducationalApplication",
            operatingSystem: "Any",
            offers: { "@type": "Offer", price: "0", priceCurrency: "RUB" },
          }
        : {
            educationalAlignment: {
              "@type": "AlignmentObject",
              alignmentType: "educationalSubject",
              targetName: cat ? cat.title : "Профориентация",
            },
          }),
    },
    breadcrumbSchema([
      { name: "Главная", url: `${SITE_URL}/` },
      ...(cat ? [{ name: cat.title, url: `${SITE_URL}/category/${cat.id}/` }] : []),
      { name: item.title, url: canonical },
    ]),
    faqSchema(seo.faq),
  ].filter(Boolean);

  const staticBody = `<main id="main"><div class="container" style="padding:32px 16px">
    <nav aria-label="Хлебные крошки" class="small muted"><a href="/">Главная</a>${
      cat ? ` / <a href="/category/${escapeHTML(cat.id)}/">${escapeHTML(cat.title)}</a>` : ""
    } / <span>${escapeHTML(item.title)}</span></nav>
    <h1 style="margin-top:12px">${escapeHTML(item.title)}</h1>
    <p class="small muted">${escapeHTML(item.meta)}</p>
    <p style="margin:14px 0">${escapeHTML(seo.about)}</p>
    ${renderFaqHtml(seo.faq)}
    ${
      siblings.length
        ? `<section style="margin-top:24px"><h2>Другие методики раздела</h2><ul>${siblings
            .map(
              (s) =>
                `<li><a href="/test/${escapeHTML(s.id)}/">${escapeHTML(s.title)}</a> — ${escapeHTML(s.brief)}</li>`,
            )
            .join("")}</ul></section>`
        : ""
    }
  </div></main>`;

  writeOut(
    `test/${item.id}/index.html`,
    renderPage({
      prefix: "../../",
      title: seo.title,
      description: seo.description,
      canonical,
      ogType: "article",
      ogAlt: item.title,
      jsonLd: graph,
      staticBody,
    }),
  );
}

// 4. sitemap.xml
const sitemapUrls = [
  { loc: `${SITE_URL}/`, changefreq: "weekly", priority: "1.0" },
  ...categories.map((cat) => ({
    loc: `${SITE_URL}/category/${cat.id}/`,
    changefreq: "weekly",
    priority: "0.9",
  })),
  ...registry.map((item) => ({
    loc: `${SITE_URL}/test/${item.id}/`,
    changefreq: "monthly",
    priority: "0.8",
  })),
];

const sitemapXml =
  `<?xml version="1.0" encoding="UTF-8"?>\n` +
  `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
  sitemapUrls
    .map(
      (u) =>
        `  <url>\n    <loc>${u.loc}</loc>\n    <lastmod>${LASTMOD}</lastmod>\n    <changefreq>${u.changefreq}</changefreq>\n    <priority>${u.priority}</priority>\n  </url>`,
    )
    .join("\n") +
  `\n</urlset>\n`;
writeOut("sitemap.xml", sitemapXml);

// 5. robots.txt
const robotsTxt = `User-agent: *
Allow: /
Disallow: /history/
Disallow: /settings/
Disallow: /result/
Disallow: /profile/
Disallow: /compare/
Disallow: /team/

Host: ohayoni.github.io
Sitemap: ${SITE_URL}/sitemap.xml
`;
writeOut("robots.txt", robotsTxt);

// 6. site.webmanifest
const manifest = {
  name: "Профориентация — диагностический комплекс",
  short_name: "Профориентация",
  description: HOME_SEO.description,
  lang: "ru",
  start_url: "/",
  scope: "/",
  display: "standalone",
  background_color: "#ffffff",
  theme_color: "#ffffff",
  icons: [
    { src: "/favicon.png", sizes: "64x64", type: "image/png" },
    { src: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
  ],
};
writeOut("site.webmanifest", JSON.stringify(manifest, null, 2) + "\n");

// 7. 404.html (обработка прямых переходов на /history/, /settings/, /result/... и настоящая 404)
const notFoundHtml = `<!doctype html>
<html lang="ru" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Страница не найдена · ${SITE_NAME}</title>
<meta name="robots" content="noindex, nofollow">
<link rel="icon" type="image/png" sizes="64x64" href="/favicon.png">
<link rel="stylesheet" href="/styles/tokens.css">
<link rel="stylesheet" href="/styles/layout.css">
<link rel="stylesheet" href="/styles/components.css">
<script>
(function(){
  var p = location.pathname.replace(/^\\/+|\\/+$/g, "");
  if (/^(history|settings|profile|team|about|updates(\\/[\\w-]+)?|compare(\\/[^/]+)?|result\\/[\\w-]+(\\/[\\w-]+)?)$/.test(p)) {
    location.replace("/#/" + p);
  }
})();
</script>
</head>
<body>
<main id="main" class="container" style="padding:64px 16px;text-align:center">
  <h1>Страница не найдена</h1>
  <p class="muted" style="margin:12px 0 24px">Возможно, адрес устарел или в нём есть опечатка. Выберите нужный раздел на главной.</p>
  <p><a class="btn btn-primary" href="/">На главную</a></p>
</main>
</body>
</html>
`;
writeOut("404.html", notFoundHtml);

console.log(
  `SEO build complete: index.html, ${categories.length} category pages, ${registry.length} test pages, sitemap.xml (${sitemapUrls.length} URLs), robots.txt, site.webmanifest, 404.html`,
);
