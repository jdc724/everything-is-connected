// Browser tests: main features, keyboard use, page errors, sideways scrolling and axe accessibility rules.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { chromium } from 'playwright';
import { concepts, links, situations } from './content.mjs';
import { serve } from './serve.mjs';

const axe = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
const server = await serve(0);
const url = `http://127.0.0.1:${server.address().port}/`;
// CHROMIUM lets a machine with its own browser skip Playwright's download
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined });
const problems = [];

async function open(options) {
  const page = await (await browser.newContext({ reducedMotion: 'reduce', ...options })).newPage();
  page.on('pageerror', (e) => problems.push(`Script error: ${e.message}`));
  page.on('response', (r) => r.status() >= 400 && problems.push(`${r.status()} ${r.url()}`));
  return page;
}
async function audit(page, label) {
  if (!(await page.evaluate('!!window.axe'))) await page.evaluate(axe);
  const found = await page.evaluate(
    `axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] }).then((r) => r.violations.map((v) => v.id + ': ' + v.nodes[0].html.slice(0, 140)))`,
  );
  problems.push(...found.map((f) => `${label}: ${f}`));
  if (await page.evaluate('document.documentElement.scrollWidth > innerWidth'))
    problems.push(`${label}: scrolls sideways`);
}
const focused = (page) => page.evaluate('document.activeElement.id || document.activeElement.dataset.go');

try {
  // the map
  const page = await open({ viewport: { width: 1300, height: 900 } });
  await page.goto(url);
  assert.equal(await page.locator('#map .node').count(), concepts.length);
  assert.equal(await page.locator('#map .thread').count(), links.length);
  await page.focus('#map .node[tabindex="0"]');
  const first = await focused(page);
  await page.keyboard.press('ArrowRight');
  const second = await focused(page);
  assert.notEqual(second, first, 'arrow keys move between concepts');
  await page.keyboard.press('Enter');
  await page.waitForFunction((id) => location.hash === `#${id}`, second);
  assert.equal(await focused(page), 'ph', 'focus moves to the new heading');
  const count = links.filter((l) => [l.from, l.to].includes(second)).length;
  assert.equal(await page.locator('#map .thread.lit').count(), count, 'a chosen concept lights its threads');
  assert.equal(await page.locator('#panel .links > li').count(), count, 'the list matches the map');
  assert.equal(await page.inputValue('#pick'), second);

  // saving, notes and the board
  await page.goto(`${url}#heat`);
  await page.click('[data-keep="heat>heart"]');
  assert.equal(await page.getAttribute('[data-keep="heat>heart"]', 'aria-pressed'), 'true');
  await page.click('header a[href="#board"]');
  await page.fill('[data-note]', 'Three cooling centers, "none" on Sundays');
  await page.reload();
  assert.match(await page.inputValue('[data-note]'), /cooling centers/, 'notes survive a reload');
  const [file] = await Promise.all([page.waitForEvent('download'), page.click('#b-csv')]);
  assert.match(readFileSync(await file.path(), 'utf8'), /"Extreme heat","worsens","Heart disease".*""none""/);
  await page.click('#b-clear');
  await page.click('#reset-yes');
  assert.equal(await page.locator('.board').count(), 0, 'the board clears');

  // routes: every pair finds one, and each step joins the next
  await page.goto(`${url}#path`);
  await page.selectOption('#from', 'broadband');
  assert.equal(await focused(page), 'from', 'choosing keeps focus on the control');
  await page.selectOption('#to', 'heart');
  assert.match(await page.innerText('#route-h'), /Broadband internet reaches heart disease in \d step/);
  for (const c of concepts)
    for (const to of ['heat', 'trust', 'birth', 'ai']) {
      if (c.id === to) continue;
      await page.evaluate((h) => (location.hash = h), `path-${c.id}-${to}`);
      await page.waitForFunction(
        ([a, b]) =>
          document.querySelector('#from')?.value === a && document.querySelector('#to')?.value === b,
        [c.id, to],
      );
      const keys = await page.$$eval('#route [data-keep]', (b) => b.map((x) => x.dataset.keep.split('>')));
      let ends = new Set([c.id, to]);
      const degree = {};
      keys.flat().forEach((k) => (degree[k] = (degree[k] || 0) + 1));
      const loose = Object.keys(degree).filter((k) => degree[k] === 1);
      assert.deepEqual(new Set(loose), ends, `route from ${c.id} to ${to} is one unbroken chain`);
    }

  // menu links point at real sections, and ?view= opens the same view as the hash
  await page.goto(url);
  assert.deepEqual(
    await page.$$eval('header nav a', (a) =>
      a.filter((x) => !document.querySelector(x.hash)).map((x) => x.hash),
    ),
    [],
    'every menu link has a target',
  );
  await page.goto(`${url}?view=heat`);
  assert.equal(await page.innerText('#ph'), 'Extreme heat');
  await page.goto('about:blank');
  await page.goto(`${url}#board`);
  assert.equal(await page.evaluate('scrollY'), 0, 'opening straight to a page keeps the header in view');

  // search
  await page.click('#find-open');
  await page.fill('#find-q', 'formula');
  assert.ok((await page.locator('#find-list li').count()) > 0);
  await page.keyboard.press('Escape');
  assert.equal(await focused(page), 'find-open', 'focus returns after the dialog closes');

  // accessibility
  const views = [
    '',
    '#heat',
    '#path',
    '#path-broadband-heart',
    '#situations',
    '#try-heat-wave',
    '#board',
    '#sources',
    'concepts/',
    'situations/',
    ...concepts.map((c) => `concepts/${c.slug}.html`),
    ...situations.map((x) => `situations/${x.id}.html`),
  ];
  for (const [width, colorScheme] of [
    [1300, 'light'],
    [1300, 'dark'],
    [320, 'light'],
    [360, 'dark'],
  ]) {
    const view = await open({ viewport: { width, height: 800 }, colorScheme });
    await view.goto(`${url}#heat`);
    await view.click('[data-keep="heat>heart"]');
    for (const path of views) {
      await view.goto('about:blank');
      await view.goto(url + path);
      await audit(view, `${path || 'home'} at ${width}px ${colorScheme}`);
    }
    await view.goto(url);
    await view.click('#find-open');
    await audit(view, `find dialog at ${width}px ${colorScheme}`);
  }
  assert.deepEqual([...new Set(problems)], []);
  console.log(
    `Features work and ${views.length} views have no automated accessibility violations, wide and narrow, light and dark.`,
  );
} finally {
  await browser.close();
  server.close();
}
