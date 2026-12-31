// Loads assets/js/data.js (a plain browser script) so Node scripts can read it.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source = readFileSync(new URL('../assets/js/data.js', import.meta.url), 'utf8');
const data = vm.runInNewContext(`${source}\n;({ NEEDS_THE, SOURCES, DOMAINS, CONCEPTS, LINKS, SITUATIONS })`);
export const { SOURCES, DOMAINS } = data;

export const slug = (text) =>
  text
    .toLowerCase()
    .replace(/[’']/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

export const concepts = data.CONCEPTS.map(([id, name, label, domain, summary, act, partners, sources]) => ({
  id,
  name,
  label,
  domain,
  summary,
  act,
  partners,
  sources,
  slug: slug(name),
}));
export const concept = new Map(concepts.map((c) => [c.id, c]));
export const links = data.LINKS.map(([from, to, verb, why]) => ({
  key: `${from}>${to}`,
  from,
  to,
  verb,
  why,
}));
export const link = new Map(links.map((l) => [l.key, l]));
export const situations = data.SITUATIONS.map(([id, name, opening, keys, questions, partners]) => ({
  id,
  name,
  opening,
  keys,
  questions,
  partners,
}));
// how a name reads inside a sentence
export const lower = (name) =>
  /^.[A-Z]/.test(name)
    ? name
    : (data.NEEDS_THE.includes(name) ? 'the ' : '') + name[0].toLowerCase() + name.slice(1);
export const starts = (name) => lower(name).replace(/^./, (x) => x.toUpperCase());
