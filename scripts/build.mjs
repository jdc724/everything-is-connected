// Writes every generated file from assets/js/data.js:
//   concepts/*.html, situations/*.html, sitemap.xml, 404.html, and the marked blocks in index.html.
// Run "npm run build" after editing the data. "npm run build -- --check" fails if output is out of date.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { DOMAINS, SOURCES, concept, concepts, link, links, lower, situations, starts } from './content.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const {
  site: SITE,
  updated: UPDATED,
  connect: CONNECT,
  repository,
} = JSON.parse(readFileSync(join(ROOT, 'site.json'), 'utf8'));
const VERSION = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')).version;
const checking = process.argv.includes('--check');
const NAME = 'Everything Is Connected';

const esc = (s) =>
  String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const list = (items, render) => items.map(render).join('\n');
const jsonLd = (data) =>
  `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', ...data }).replace(/</g, '\\u003c')}</script>`;

/* ---------- shared pieces ---------- */
function seo({ title, description, path, base, data }) {
  return `<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${SITE}${path}">
<meta name="theme-color" content="#3d1024">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${NAME}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${SITE}${path}">
<meta property="og:image" content="${SITE}assets/img/social-card.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="A ring of concepts joined by colored threads beside the words Everything Is Connected">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${base}assets/img/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="${base}assets/img/apple-touch-icon.png">
${jsonLd(data)}`;
}

const inDomain = (d) => concepts.filter((c) => c.domain === d);
const browse = (base) => `<div class="browse"><div>
<nav aria-labelledby="browse-c"><h2 id="browse-c">Browse all concepts</h2><ul>
${list(Object.entries(DOMAINS), ([d, [name]]) => `<li><a href="${base}concepts/#${d}">${name}</a> <span class="mut">${inDomain(d).length} concepts</span></li>`)}
</ul></nav>
<nav aria-labelledby="browse-s"><h2 id="browse-s">Browse by situation</h2><ul>
${list(situations, (x) => `<li><a href="${base}situations/${x.id}.html">${esc(x.name)}</a></li>`)}
</ul></nav>
</div></div>`;

// Floating invitation. It stays hidden unless connect.js runs, so it can always be closed.
const connect = (base) =>
  CONNECT
    ? `
<aside class="connect" id="connect" aria-label="Connect with ${esc(CONNECT.name)}" hidden>
<img src="${base}${CONNECT.photo}" alt="${esc(CONNECT.name)}" width="72" height="72">
<div><p><strong>${esc(CONNECT.message)}</strong></p>
<p>${esc(CONNECT.invitation)}</p>
<a href="${esc(CONNECT.url)}" target="_blank" rel="noopener"><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="4"/><path d="M2 21c0-4 3-7 7-7s7 3 7 7M19 8v6M16 11h6"/></svg>${esc(CONNECT.button)}<span class="vh"> with ${esc(CONNECT.name)} on LinkedIn (opens in a new tab)</span></a></div>
<button type="button" id="connect-close"><span class="vh">Close this message</span><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="m3 3 10 10M13 3 3 13"/></svg></button>
</aside>
<script src="${base}assets/js/connect.js" defer></script>`
    : '';

const footer = (base, app) => `<footer>
${app ? '<p>Your board is saved only in this browser. Nothing you save or type is sent anywhere.</p>\n' : ''}<p>Connections are short summaries of commonly reported relationships. Strength of evidence varies, and local conditions matter. Check the sources and your own data before you act or cite. Your state’s laws and local protocols come first.</p>
<p>Updated <time datetime="${UPDATED}">${new Date(UPDATED + 'T12:00:00Z').toLocaleDateString('en-US', { dateStyle: 'long', timeZone: 'UTC' })}</time>. Content is free to reuse with credit under <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>.</p>
<nav aria-label="Footer"><ul><li><a href="${base || './'}">Open the map</a></li><li><a href="${repository}">Source code on GitHub</a></li><li><a href="${repository}/issues/new/choose">Report a problem</a></li></ul></nav>
</footer>${connect(base)}`;

function page({
  title,
  description,
  path,
  heading,
  lead,
  cta,
  main,
  crumbs,
  type = 'WebPage',
  extra = {},
  section,
}) {
  const base = '../';
  const trail = [['Home', '', base], ...crumbs];
  const data = {
    '@graph': [
      {
        '@type': type,
        name: heading,
        description,
        url: SITE + path,
        inLanguage: 'en',
        dateModified: UPDATED,
        isPartOf: { '@type': 'WebSite', name: NAME, url: SITE },
        license: 'https://creativecommons.org/licenses/by/4.0/',
        ...extra,
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: trail.map(([name, to], i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name,
          item: SITE + to,
        })),
      },
    ],
  };
  const current = (s) => (s === section ? ` aria-current="${path.endsWith('/') ? 'page' : 'true'}"` : '');
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
${seo({ title, description, path, base, data })}
<link rel="stylesheet" href="${base}assets/css/app.css">
<link rel="stylesheet" href="${base}assets/css/pages.css">
</head>
<body>
<a class="skip" href="#main">Skip to main content</a>
<header>
<a class="brand" href="${base}">Everything is connected</a>
<nav aria-label="Main"><ul><li><a href="${base}concepts/"${current('concepts')}>Concepts</a></li><li><a href="${base}situations/"${current('situations')}>Situations</a></li></ul></nav>
</header>
<main id="main" tabindex="-1">
<div class="hero">
${crumbs.length > 1 ? `<nav class="crumbs" aria-label="Breadcrumb"><ol>${trail.map(([name, , href], i) => (i === trail.length - 1 ? `<li aria-current="page">${esc(name)}</li>` : `<li><a href="${href}">${esc(name)}</a></li>`)).join('')}</ol></nav>` : ''}
<h1>${esc(heading)}</h1>
<p>${esc(lead)}</p>
${cta}
</div>
<div class="doc">
${main}
</div>
</main>
${browse(base)}
${footer(base)}
</body>
</html>
`;
}

/* ---------- pages ---------- */
const out = new Map();
const to = (id, first) => {
  const c = concept.get(id);
  return `<a href="../concepts/${c.slug}.html" style="--c:var(--${c.domain})">${esc(first ? starts(c.name) : lower(c.name))}</a>`;
};
const linkLi = (l, here) =>
  `<li><p class="say">${l.from === here ? esc(starts(concept.get(here).name)) : to(l.from, true)} ${esc(l.verb)} ${l.to === here ? esc(lower(concept.get(here).name)) : to(l.to)}.</p><p class="why">${esc(l.why)}</p></li>`;
const itemList = (items) => ({
  '@type': 'ItemList',
  numberOfItems: items.length,
  itemListElement: items.map(([name, url], i) => ({
    '@type': 'ListItem',
    position: i + 1,
    name,
    url: SITE + url,
  })),
});

for (const c of concepts) {
  const affects = links.filter((l) => l.from === c.id);
  const affected = links.filter((l) => l.to === c.id);
  const near = [...affects.map((l) => l.to), ...affected.map((l) => l.from)].map((id) => concept.get(id));
  const seen = situations.filter((x) => x.keys.some((k) => k.split('>').includes(c.id)));
  out.set(
    `concepts/${c.slug}.html`,
    page({
      title: `${c.name}: What It Connects To in Public Health`,
      description: `How ${lower(c.name)} connects to ${near
        .slice(0, 3)
        .map((n) => lower(n.name))
        .join(', ')} and more, and what a local health department can do.`,
      path: `concepts/${c.slug}.html`,
      section: 'concepts',
      heading: c.name,
      lead: c.summary,
      crumbs: [
        ['Concepts', 'concepts/', './'],
        [c.name, `concepts/${c.slug}.html`],
      ],
      cta: `<a class="cta" href="../#${c.id}">See it on the map</a>`,
      extra: { mainEntity: itemList(near.map((n) => [n.name, `concepts/${n.slug}.html`])) },
      main: `<div class="try"><h2 class="first">At your health department</h2><p>${esc(c.act)}</p><p><strong>Partners:</strong> ${esc(c.partners.join(', '))}</p></div>
${affects.length ? `<h2>What it affects</h2>\n<ul class="links">\n${list(affects, (l) => linkLi(l, c.id))}\n</ul>` : ''}
${affected.length ? `<h2>What affects it</h2>\n<ul class="links">\n${list(affected, (l) => linkLi(l, c.id))}\n</ul>` : ''}
${seen.length ? `<h2>Situations where it matters</h2>\n<ul class="toc">\n${list(seen, (x) => `<li><a href="../situations/${x.id}.html">${esc(x.name)}</a></li>`)}\n</ul>` : ''}
<h2>Sources to start with</h2>
<ul class="res">
${list(c.sources, (r) => `<li><a href="${esc(SOURCES[r][2])}">${esc(SOURCES[r][0])}</a><span>${esc(SOURCES[r][1])}</span></li>`)}
</ul>`,
    }),
  );
}

for (const x of situations) {
  const ids = [...new Set(x.keys.flatMap((k) => k.split('>')))];
  out.set(
    `situations/${x.id}.html`,
    page({
      title: `${x.name}: A Public Health Discussion Guide`,
      description: `${x.opening} Follow ${x.keys.length} connections and work through ${x.questions.length} questions with your health department team.`,
      path: `situations/${x.id}.html`,
      section: 'situations',
      heading: x.name,
      lead: x.opening,
      crumbs: [
        ['Situations', 'situations/', './'],
        [x.name, `situations/${x.id}.html`],
      ],
      cta: `<a class="cta" href="../#try-${x.id}">Follow it on the map</a>`,
      extra: {
        mainEntity: itemList(
          ids.map((id) => [concept.get(id).name, `concepts/${concept.get(id).slug}.html`]),
        ),
      },
      main: `<h2 class="first">Follow the connections</h2>
<ol class="links">
${list(x.keys, (k, i) => linkLi(link.get(k), link.get(x.keys[i - 1])?.to))}
</ol>
<div class="try"><h2 class="first">Questions for your team</h2><ul class="dots">${x.questions.map((q) => `<li>${esc(q)}</li>`).join('')}</ul></div>
<h2>Who should be in the room</h2>
<ul class="dots">${x.partners.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>
<p class="mut">This is a made-up example for discussion, not a response plan.</p>`,
    }),
  );
}

out.set(
  'concepts/index.html',
  page({
    title: 'Public Health Concepts and How They Connect',
    description: `All ${concepts.length} concepts in science, society, economics, health and technology, with ${links.length} connections explained for local health departments.`,
    path: 'concepts/',
    section: 'concepts',
    heading: 'All concepts',
    lead: `${concepts.length} concepts in five domains, joined by ${links.length} connections.`,
    crumbs: [['Concepts', 'concepts/']],
    cta: '<a class="cta" href="../">Open the map</a>',
    type: 'CollectionPage',
    main: list(
      Object.entries(DOMAINS),
      ([d, [name, text]]) => `<h2 id="${d}">${name}</h2>
<p>${esc(text)}</p>
<ul class="cards">
${list(inDomain(d), (c) => `<li><a href="${c.slug}.html">${esc(c.name)}</a><p>${esc(c.summary)}</p></li>`)}
</ul>`,
    ),
  }),
);
out.set(
  'situations/index.html',
  page({
    title: 'Public Health Situations: Discussion Guides',
    description: `${situations.length} short discussion guides for local health department teams, from a heat wave to a plant closing. Each follows the connections and asks what to do next.`,
    path: 'situations/',
    section: 'situations',
    heading: 'Situations to work through',
    lead: 'Use one as a 20-minute exercise at a staff meeting, or with the partners it names.',
    crumbs: [['Situations', 'situations/']],
    cta: '<a class="cta" href="../">Open the map</a>',
    type: 'CollectionPage',
    main: `<ul class="cards">
${list(situations, (x) => `<li><a href="${x.id}.html">${esc(x.name)}</a><p>${esc(x.opening)}</p></li>`)}
</ul>`,
  }),
);

/* ---------- home page blocks ---------- */
const HOME = {
  title: 'Everything Is Connected: A Public Health Map',
  description: `A free, interactive map for local health departments. Follow ${links.length} connections between ${concepts.length} concepts in science, society, economics, health and technology.`,
};
const fill = (html, name, content) => {
  const mark = new RegExp(`(<!-- ${name}:start -->)[\\s\\S]*?(<!-- ${name}:end -->)`);
  if (!mark.test(html)) throw new Error(`index.html is missing the ${name} markers`);
  return html.replace(mark, (_, a, b) => `${a}\n${content}\n${b}`);
};
let home = readFileSync(join(ROOT, 'index.html'), 'utf8');
home = fill(
  home,
  'seo',
  seo({
    ...HOME,
    path: '',
    base: '',
    data: {
      '@graph': [
        { '@type': 'WebSite', name: NAME, url: SITE, inLanguage: 'en' },
        {
          '@type': 'WebApplication',
          name: NAME,
          url: SITE,
          description: HOME.description,
          applicationCategory: 'EducationalApplication',
          operatingSystem: 'Any',
          browserRequirements: 'Requires JavaScript',
          isAccessibleForFree: true,
          offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
          image: `${SITE}assets/img/social-card.png`,
          dateModified: UPDATED,
          audience: { '@type': 'Audience', audienceType: 'Local health department staff' },
        },
      ],
    },
  }),
);
home = fill(home, 'browse', browse(''));
home = fill(home, 'footer', footer('', true));
out.set('index.html', home);

/* ---------- 404 and sitemap ---------- */
out.set(
  '404.html',
  `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Page not found | ${NAME}</title>
<meta name="robots" content="noindex">
<link rel="icon" href="${SITE}assets/img/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="${SITE}assets/css/app.css">
<link rel="stylesheet" href="${SITE}assets/css/pages.css">
</head>
<body>
<main>
<div class="hero"><h1>Page not found</h1><p>The page may have moved. The map links to everything.</p><a class="cta" href="${SITE}">Open the map</a></div>
</main>
</body>
</html>
`,
);
const paths = [...out.keys()]
  .filter((p) => p !== '404.html')
  .map((p) => p.replace(/index\.html$/, ''))
  .sort();
out.set(
  'sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${list(paths, (p) => `<url><loc>${SITE}${p}</loc><lastmod>${UPDATED}</lastmod></url>`)}
</urlset>
`,
);

/* ---------- write or compare ---------- */
const stale = [];
for (const [path, raw] of out) {
  // The version stamp stops a browser from pairing a new page with old cached scripts or styles
  const text = raw
    .replace(/\n{2,}/g, '\n')
    .replace(/(assets\/(?:css|js)\/[\w-]+\.(?:css|js))(?:\?v=[\w.]+)?"/g, `$1?v=${VERSION}"`);
  const file = join(ROOT, path);
  if (existsSync(file) && readFileSync(file, 'utf8') === text) continue;
  stale.push(path);
  if (!checking) {
    mkdirSync(join(file, '..'), { recursive: true });
    writeFileSync(file, text);
  }
}
for (const dir of ['concepts', 'situations']) {
  for (const f of existsSync(join(ROOT, dir)) ? readdirSync(join(ROOT, dir)) : [])
    if (!out.has(`${dir}/${f}`)) stale.push(`${dir}/${f} (no longer generated: delete it)`);
}
if (checking && stale.length) {
  console.error(`Out of date. Run "npm run build" and commit:\n  ${stale.join('\n  ')}`);
  process.exit(1);
}
console.log(
  checking ? `${out.size} generated files are up to date.` : `Wrote ${stale.length} of ${out.size} files.`,
);
