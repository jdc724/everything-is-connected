// Checks the content in assets/js/data.js and every internal link in the built pages.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DOMAINS, SOURCES, concept, concepts, link, links, situations } from './content.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const errors = [];
const need = (ok, message) => ok || errors.push(message);

need(concept.size === concepts.length, 'Concept ids must be unique');
need(new Set(concepts.map((c) => c.slug)).size === concepts.length, 'Concept names must be unique');
need(link.size === links.length, 'Each pair of concepts can be connected once in each direction');
const used = new Set();
for (const c of concepts) {
  need(/^[a-z]+$/.test(c.id), `${c.id}: ids use lowercase letters only, because addresses depend on them`);
  need(DOMAINS[c.domain], `${c.id}: unknown domain "${c.domain}"`);
  need(c.label.length <= 21, `${c.id}: map label is longer than 21 characters`);
  need(c.partners.length > 0, `${c.id}: needs at least one partner`);
  need(c.sources.length > 0, `${c.id}: needs at least one source`);
  for (const s of c.sources) {
    need(SOURCES[s], `${c.id}: unknown source "${s}"`);
    used.add(s);
  }
  need(
    links.filter((l) => l.from === c.id || l.to === c.id).length >= 3,
    `${c.id}: needs at least three connections`,
  );
}
for (const l of links) {
  need(concept.has(l.from) && concept.has(l.to), `Connection ${l.key}: unknown concept`);
  need(l.from !== l.to, `Connection ${l.key}: joins a concept to itself`);
  need(l.verb && l.why?.endsWith('.'), `Connection ${l.key}: needs a verb and a full-sentence explanation`);
}
for (const x of situations) {
  for (const k of x.keys) need(link.has(k), `Situation ${x.id}: unknown connection "${k}"`);
  need(x.questions.length > 0 && x.partners.length > 0, `Situation ${x.id}: needs questions and partners`);
}
for (const [id, s] of Object.entries(SOURCES)) {
  need(
    s.length === 3 && s[2].startsWith('https://'),
    `Source ${id}: needs a title, publisher and https link`,
  );
  need(used.has(id), `Source ${id}: not used by any concept`);
}

const views = new Set([
  ...concepts.map((c) => c.id),
  ...situations.map((x) => `try-${x.id}`),
  ...['map', 'path', 'situations', 'board', 'sources', 'main'],
]);
const files = [
  'index.html',
  ...['concepts', 'situations'].flatMap((d) => readdirSync(join(ROOT, d)).map((f) => `${d}/${f}`)),
];
const text = new Map(files.map((f) => [f, readFileSync(join(ROOT, f), 'utf8')]));
const titles = new Map();
for (const [file, html] of text) {
  const title = html.match(/<title>(.*?)<\/title>/)[1];
  need(!titles.has(title), `${file}: same title as ${titles.get(title)}`);
  titles.set(title, file);
  const description = html.match(/<meta name="description" content="(.*?)"/)[1];
  need(description.length <= 175, `${file}: description is ${description.length} characters`);
  for (const [, json] of html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g))
    JSON.parse(json);
  for (const [, href] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    if (/^(https?:|mailto:)/.test(href)) continue;
    const [address, hash] = href.split('#');
    const path = address.split('?')[0];
    let target = path ? normalize(join(dirname(file), path)) : file;
    if (target === '.' || target === './') target = 'index.html';
    if (target.endsWith('/') || ['concepts', 'situations'].includes(target))
      target = join(target, 'index.html');
    need(existsSync(join(ROOT, target)), `${file}: broken link ${href}`);
    if (hash && target !== 'index.html')
      need(text.get(target)?.includes(`id="${hash}"`), `${file}: no section for ${href}`);
    if (hash && target === 'index.html') need(views.has(hash), `${file}: unknown view ${href}`);
  }
}
if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log(
  `${concepts.length} concepts, ${links.length} connections, ${situations.length} situations, ${Object.keys(SOURCES).length} sources and ${files.length} pages are valid.`,
);
