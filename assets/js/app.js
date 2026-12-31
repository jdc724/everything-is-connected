'use strict';
// Map, route finder, situations and board. Content lives in data.js, which loads first.
{
  const TITLE = document.title;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const C = Object.fromEntries(
    CONCEPTS.map(([id, name, label, domain, sum, act, partners, sources]) => [
      id,
      { id, name, label, domain, sum, act, partners, sources },
    ]),
  );
  const IDS = Object.keys(C);
  const L = Object.fromEntries(
    LINKS.map(([from, to, verb, why]) => [`${from}>${to}`, { key: `${from}>${to}`, from, to, verb, why }]),
  );
  const ALL = Object.values(L);
  const outOf = (id) => ALL.filter((l) => l.from === id);
  const into = (id) => ALL.filter((l) => l.to === id);
  const SIT = Object.fromEntries(
    SITUATIONS.map(([id, name, open, keys, asks, partners]) => [
      id,
      { id, name, open, keys, asks, partners },
    ]),
  );
  // how a name reads inside a sentence
  const lower = (name) =>
    /^.[A-Z]/.test(name)
      ? name
      : (NEEDS_THE.includes(name) ? 'the ' : '') + name[0].toLowerCase() + name.slice(1);
  const starts = (name) => lower(name).replace(/^./, (x) => x.toUpperCase());
  const sentence = (l) => `${starts(C[l.from].name)} ${l.verb} ${lower(C[l.to].name)}`;
  const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

  /* ---------- saved board ---------- */
  const KEY = 'everything-connected-v1';
  let board = {}; // key -> { t: time saved, n: note }
  try {
    const old = JSON.parse(localStorage.getItem(KEY) || '{}');
    for (const k in old) if (C[k] || L[k]) board[k] = { t: +old[k].t || 0, n: String(old[k].n || '') };
  } catch {}
  const store = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify(board));
    } catch {}
  };
  const say = (text) => {
    $('say').textContent = '';
    setTimeout(() => ($('say').textContent = text), 60);
  };
  const nameOf = (key) => (C[key] ? C[key].name : sentence(L[key]));
  function keep(key, on) {
    if (on) board[key] ??= { t: Date.now(), n: '' };
    else delete board[key];
    store();
    document.querySelectorAll(`[data-keep="${key}"]`).forEach(paintKeep);
  }
  const keepBtn = (key, long) =>
    `<button type="button" class="${long ? '' : 'keep'}" data-keep="${key}" ${long ? 'data-long' : ''} aria-pressed="${!!board[key]}">${keepText(key, long)}</button>`;
  const keepText = (key, long) =>
    long
      ? board[key]
        ? 'Saved to my board'
        : 'Save to my board'
      : `${board[key] ? 'Saved' : 'Save'}<span class="vh">: ${esc(nameOf(key))}</span>`;
  const paintKeep = (b) => {
    b.setAttribute('aria-pressed', !!board[b.dataset.keep]);
    b.innerHTML = keepText(b.dataset.keep, 'long' in b.dataset);
  };

  /* ---------- map ---------- */
  const at = (r, deg) => {
    const a = (deg * Math.PI) / 180;
    return [500 + r * Math.sin(a), 500 - r * Math.cos(a)];
  };
  const xy = (r, deg) =>
    at(r, deg)
      .map((v) => v.toFixed(1))
      .join(' ');
  let lit = new Set(), // connection keys to light up
    chosen = null, // concept in focus
    focusNode = IDS[0],
    small = false;

  function drawMap() {
    const near = new Set(chosen ? [chosen] : []);
    lit.forEach((k) => near.add(L[k].from).add(L[k].to));
    const picked = near.size > 0;
    const center = small && chosen ? chosen : null;
    const shown = small && picked ? IDS.filter((id) => near.has(id) && id !== center) : IDS;
    const compact = small && picked;
    // angles: even spacing, with a gap between domains on the full ring
    const gap = compact ? 0 : 1.6;
    const step = 360 / (shown.length + gap * 5);
    const angle = {},
      span = {};
    let a = compact ? 0 : (gap * step) / 2;
    shown.forEach((id, i) => {
      if (i && C[id].domain !== C[shown[i - 1]].domain) a += gap * step;
      angle[id] = a;
      (span[C[id].domain] ??= [a, a])[1] = a;
      a += step;
    });
    const R = compact ? 205 : small ? 400 : 300;
    const hub = (id) => (span[C[id].domain][0] + span[C[id].domain][1]) / 2;
    const curve = (l) => {
      if (l.from === center) return `M500 500L${xy(R, angle[l.to])}`;
      if (l.to === center) return `M${xy(R, angle[l.from])}L500 500`;
      const p = angle[l.from],
        q = angle[l.to];
      if (compact) return `M${xy(R, p)}C${xy(R * 0.45, p)} ${xy(R * 0.45, q)} ${xy(R, q)}`;
      if (C[l.from].domain === C[l.to].domain)
        return `M${xy(R, p)}C${xy(R * 0.66, p)} ${xy(R * 0.66, q)} ${xy(R, q)}`;
      return `M${xy(R, p)}C${xy(R * 0.42, hub(l.from))} ${xy(R * 0.42, hub(l.to))} ${xy(R, q)}`;
    };
    const threads = ALL.filter((l) => !compact || lit.has(l.key)).sort(
      (x, y) => lit.has(x.key) - lit.has(y.key),
    );
    const node = (id) => {
      const c = C[id],
        isOn = id === chosen,
        w = c.label.length * (small ? 15.5 : 9) + 22;
      const cls = `node${isOn ? ' on' : ''}${near.has(id) ? ' near' : ''}`;
      const attrs = `class="${cls}" data-go="${id}" role="button" tabindex="${id === focusNode ? 0 : -1}" aria-pressed="${isOn}" aria-label="${esc(`${c.label}, ${DOMAINS[c.domain][0]}, ${plural(outOf(id).length + into(id).length, 'connection')}`)}" style="--c:var(--${c.domain})"`;
      if (id === center)
        return `<g ${attrs}><rect x="${500 - w / 2}" y="474" width="${w}" height="52" rx="26"/><text x="500" y="510" text-anchor="middle">${esc(c.label)}</text></g>`;
      const deg = angle[id],
        left = deg > 180,
        h = small ? 40 : 22;
      if (small && !compact)
        return `<g ${attrs} transform="rotate(${deg.toFixed(2)} 500 500)"><rect x="484" y="${500 - R - 16}" width="32" height="32" rx="16"/><circle cx="500" cy="${500 - R}" r="9"/></g>`;
      return `<g ${attrs} transform="rotate(${(left ? deg + 90 : deg - 90).toFixed(2)} 500 500)"><rect x="${left ? 500 - R - 10 - w : 500 + R + 10}" y="${500 - h / 2}" width="${w}" height="${h}" rx="${h / 2}"/><circle cx="${left ? 500 - R : 500 + R}" cy="500" r="${small ? 9 : 5.5}"/><text x="${left ? 500 - R - 21 : 500 + R + 21}" y="${small ? 510 : 505.5}" text-anchor="${left ? 'end' : 'start'}">${esc(c.label)}</text></g>`;
    };
    const bands = compact
      ? ''
      : Object.keys(span)
          .map((d) => {
            const [from, to] = [span[d][0] - step / 2, span[d][1] + step / 2],
              mid = ((((from + to) / 2) % 360) + 360) % 360,
              under = mid > 95 && mid < 265,
              r = small ? 455 : under ? 507 : 492,
              big = to - from > 180 ? 1 : 0,
              rr = small && under ? r + 26 : r;
            return `<g style="--c:var(--${d})" aria-hidden="true"><path class="band" d="M${xy(R - 14, from)}A${R - 14} ${R - 14} 0 ${big} 1 ${xy(R - 14, to)}"/><path id="arc-${d}" fill="none" d="${under ? `M${xy(rr, to)}A${rr} ${rr} 0 ${big} 0 ${xy(rr, from)}` : `M${xy(rr, from)}A${rr} ${rr} 0 ${big} 1 ${xy(rr, to)}`}"/><text class="dom" text-anchor="middle"><textPath href="#arc-${d}" startOffset="50%">${DOMAINS[d][0]}</textPath></text></g>`;
          })
          .join('');
    const map = $('map');
    map.setAttribute('class', `${picked ? 'picked' : ''} ${small ? 'close' : ''}`);
    map.innerHTML =
      `<g aria-hidden="true">${threads.map((l) => `<path class="thread${lit.has(l.key) ? ' lit' : ''}" data-l="${l.key}" pathLength="1" d="${curve(l)}" style="--c:var(--${C[l.from].domain})"/>`).join('')}</g>${bands}` +
      shown.map(node).join('') +
      (center ? node(center) : '');
    if (!map.querySelector('.node[tabindex="0"]')) {
      focusNode = shown[0];
      map.querySelector('.node')?.setAttribute('tabindex', 0);
    }
    $('hint').textContent = picked
      ? `${plural(near.size, 'concept')} and ${plural(lit.size, 'connection')} shown`
      : `${IDS.length} concepts, ${ALL.length} connections. Choose one to follow its threads.`;
  }
  const preview = (id) =>
    $('map')
      .querySelectorAll('.thread')
      .forEach((p) => p.classList.toggle('pre', !!id && !lit.size && p.dataset.l.split('>').includes(id)));
  $('map').addEventListener('pointerover', (e) => preview(e.target.closest('.node')?.dataset.go));
  $('map').addEventListener('pointerleave', () => preview(null));
  $('map').addEventListener('focusin', (e) => preview(e.target.closest('.node')?.dataset.go));
  $('map').addEventListener('focusout', () => preview(null));
  $('map').addEventListener('keydown', (e) => {
    const now = e.target.closest('.node');
    if (!now) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      return go(now.dataset.go);
    }
    const nodes = [...$('map').querySelectorAll('.node')],
      i = nodes.indexOf(now);
    const to = {
      ArrowRight: i + 1,
      ArrowDown: i + 1,
      ArrowLeft: i - 1,
      ArrowUp: i - 1,
      Home: 0,
      End: nodes.length - 1,
    }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    const next = nodes[(to + nodes.length) % nodes.length];
    now.setAttribute('tabindex', -1);
    next.setAttribute('tabindex', 0);
    focusNode = next.dataset.go;
    next.focus();
  });

  /* ---------- shared panel pieces ---------- */
  const goTo = (id, first) =>
    `<button type="button" class="go-to" data-go="${id}" style="--c:var(--${C[id].domain})">${esc(first ? starts(C[id].name) : lower(C[id].name))}</button>`;
  // "here" is the concept on screen or linked just above, so it is plain text instead of a repeated button
  const linkLi = (l, here) =>
    `<li><p class="say">${here === l.from ? esc(starts(C[l.from].name)) : goTo(l.from, true)} ${esc(l.verb)} ${here === l.to ? esc(lower(C[l.to].name)) : goTo(l.to)}.</p><p class="why">${esc(l.why)}</p>${keepBtn(l.key)}</li>`;
  const sourceLi = (s) =>
    `<li><a href="${esc(SOURCES[s][2])}" target="_blank" rel="noopener">${esc(SOURCES[s][0])}<span class="vh"> (opens in a new tab)</span></a><span>${esc(SOURCES[s][1])}</span></li>`;
  const options = (value, blank) =>
    (blank ? `<option value="">${blank}</option>` : '') +
    Object.entries(DOMAINS)
      .map(
        ([d, [name]]) =>
          `<optgroup label="${name}">${IDS.filter((id) => C[id].domain === d)
            .map(
              (id) => `<option value="${id}"${id === value ? ' selected' : ''}>${esc(C[id].name)}</option>`,
            )
            .join('')}</optgroup>`,
      )
      .join('');

  /* ---------- panels ---------- */
  function startPanel() {
    $('panel').innerHTML = `<h2 id="ph" tabindex="-1">Pull one thread and see what moves</h2>
<p class="lead">Explore connections between concepts across science, society, economics, health and technology, from the view of a local health department. Choose one to see what it affects, what affects it, and what you can do.</p>
<div class="row"><button type="button" class="go" id="lucky">Surprise me</button><button type="button" data-view="path">Connect two concepts</button><button type="button" data-view="situations">Start from a situation</button></div>
<div>${Object.entries(DOMAINS)
      .map(
        ([d, [name, text]], i) =>
          `<details${i ? '' : ' open'} style="--c:var(--${d})"><summary>${name} <span>${text}</span></summary><div class="pills">${IDS.filter(
            (id) => C[id].domain === d,
          )
            .map((id) => `<button type="button" data-go="${id}">${esc(C[id].name)}</button>`)
            .join('')}</div></details>`,
      )
      .join('')}</div>`;
  }
  function conceptPanel(id) {
    const c = C[id],
      o = outOf(id),
      n = into(id);
    $('panel').innerHTML =
      `<p class="tag" style="--c:var(--${c.domain})">${DOMAINS[c.domain][0]}</p><h2 id="ph" tabindex="-1">${esc(c.name)}</h2><p class="lead">${esc(c.sum)}</p>
<div class="row">${keepBtn(id, true)}<button type="button" data-view="path-${id}">Connect it to something else</button></div>
<div class="try"><h3>At your health department</h3><p>${esc(c.act)}</p><p><strong>Partners:</strong> ${esc(c.partners.join(', '))}</p></div>
${o.length ? `<h3>What it affects</h3><ul class="links">${o.map((l) => linkLi(l, id)).join('')}</ul>` : ''}
${n.length ? `<h3>What affects it</h3><ul class="links">${n.map((l) => linkLi(l, id)).join('')}</ul>` : ''}
<h3>Sources to start with</h3><ul class="res">${c.sources.map(sourceLi).join('')}</ul>`;
  }
  function situationPanel(id) {
    const s = SIT[id];
    $('panel').innerHTML =
      `<button type="button" class="link" data-view="situations">All situations</button><h2 id="ph" tabindex="-1">${esc(s.name)}</h2><p class="lead">${esc(s.open)}</p>
<h3>Follow the connections</h3><ol class="links">${s.keys.map((k, i) => linkLi(L[k], L[s.keys[i - 1]]?.to)).join('')}</ol>
<button type="button" class="go" data-keep-all="${s.keys.join(' ')}">Save all ${s.keys.length} to my board</button>
<div class="try"><h3>Questions for your team</h3><ul class="dots">${s.asks.map((q) => `<li>${esc(q)}</li>`).join('')}</ul></div>
<h3>Who should be in the room</h3><p>${esc(s.partners.join(', '))}</p>`;
  }

  /* ---------- routes between two concepts ---------- */
  function routes(a, b) {
    const search = (next) => {
      // distance to b, so the walk below never leaves a useful path
      const dist = { [b]: 0 };
      const queue = [b];
      const back = {};
      for (const id of IDS) for (const [l, to] of next(id)) (back[to] ??= []).push(id);
      while (queue.length) {
        const id = queue.shift();
        for (const p of back[id] || []) if (!(p in dist)) ((dist[p] = dist[id] + 1), queue.push(p));
      }
      if (!(a in dist)) return [];
      const found = [],
        limit = Math.max(dist[a], 2) + (dist[a] < 4 ? 1 : 0);
      const walk = (id, path, seen) => {
        if (found.length > 400) return;
        if (id === b) return void found.push(path);
        for (const [l, to] of next(id))
          if (!seen.has(to) && path.length + 1 + (dist[to] ?? 99) <= limit)
            walk(to, [...path, l], new Set(seen).add(to));
      };
      walk(a, [], new Set([a]));
      const domains = (p) => new Set(p.flatMap((l) => [C[l.from].domain, C[l.to].domain])).size;
      return found.sort((p, q) => p.length - q.length || domains(q) - domains(p)).slice(0, 6);
    };
    const forward = search((id) => outOf(id).map((l) => [l, l.to]));
    if (forward.length) return { kind: 'forward', list: forward };
    const reverse = search((id) => into(id).map((l) => [l, l.from]));
    if (reverse.length) return { kind: 'reverse', list: reverse.map((p) => [...p].reverse()) };
    return {
      kind: 'mixed',
      list: search((id) => [...outOf(id).map((l) => [l, l.to]), ...into(id).map((l) => [l, l.from])]),
    };
  }
  let route = { key: '', i: 0 };
  function pathPanel(a, b, focusOn) {
    let result = '<p class="mut">Choose two concepts to see how one can reach the other.</p>',
      r = null;
    lit = new Set();
    if (a && b && a === b) result = '<p>Those are the same concept. Choose two different ones.</p>';
    else if (a && b) {
      r = routes(a, b);
      if (route.key !== `${a}-${b}`) route = { key: `${a}-${b}`, i: 0 };
      const path = r.list[route.i % r.list.length];
      lit = new Set(path.map((l) => l.key));
      const steps = plural(path.length, 'step');
      const intro = {
        forward: `${starts(C[a].name)} reaches ${lower(C[b].name)} in ${steps}.`,
        reverse: `The influence runs the other way: ${lower(C[b].name)} reaches ${lower(C[a].name)} in ${steps}.`,
        mixed: `Neither one leads straight to the other, but they meet through ${steps}.`,
      }[r.kind];
      result = `<h3 id="route-h" tabindex="-1">${esc(intro)}</h3><ol class="links">${path.map((l, i) => linkLi(l, path[i - 1]?.to)).join('')}</ol>
<div class="row"><button type="button" class="go" data-keep-all="${path.map((l) => l.key).join(' ')}">Save this route</button>${r.list.length > 1 ? `<button type="button" id="another">Show another route (${(route.i % r.list.length) + 1} of ${r.list.length})</button>` : ''}</div>
<p class="note">Each step is a commonly reported relationship. Together they show how influence can travel, not proof that the first thing causes the last.</p>`;
    }
    $('panel').innerHTML =
      `<h2 id="ph" tabindex="-1">Connect two concepts</h2><p class="lead">Pick any two and follow the route between them.</p>
<div class="pickers"><div class="f"><label for="from">From</label><select id="from">${options(a, 'Choose a concept')}</select></div><div class="f"><label for="to">To</label><select id="to">${options(b, 'Choose a concept')}</select></div></div>
<div class="row"><button type="button" id="swap">Swap</button><button type="button" id="pair">Surprise me</button></div>
<div id="route">${result}</div>`;
    drawMap();
    if (focusOn) $(focusOn)?.focus();
    if (r) say($('route-h').textContent);
  }

  /* ---------- pages ---------- */
  const scenes = () =>
    ($('scenes').innerHTML = Object.values(SIT)
      .map(
        (s) =>
          `<li><h2>${esc(s.name)}</h2><p>${esc(s.open)}</p><p class="mut">${plural(s.keys.length, 'connection')}, ${plural(s.asks.length, 'question')}</p><p><button type="button" data-view="try-${s.id}">Work through it<span class="vh">: ${esc(s.name)}</span></button></p></li>`,
      )
      .join(''));
  const saved = () => Object.keys(board).sort((a, b) => board[a].t - board[b].t);
  function partnersFor(keys) {
    const count = {};
    new Set(keys.flatMap((k) => (C[k] ? [k] : [L[k].from, L[k].to]))).forEach((id) =>
      C[id].partners.forEach((p) => (count[p] = (count[p] || 0) + 1)),
    );
    return Object.entries(count)
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 8);
  }
  function drawBoard() {
    const keys = saved();
    if (!keys.length) {
      $('board-body').innerHTML =
        '<p>Nothing saved yet. Use the Save buttons beside any concept or connection.</p><p class="row"><button type="button" class="go" data-view="map">Explore the map</button><button type="button" data-view="situations">Start from a situation</button></p>';
      return;
    }
    $('board-body').innerHTML =
      `<div class="row"><button type="button" class="go" id="b-copy">Copy as text</button><button type="button" id="b-txt">Download text</button><button type="button" id="b-csv">Download spreadsheet (CSV)</button><button type="button" id="b-clear">Clear board</button></div>
<ul class="board">${keys
        .map((k) => {
          const c = C[k];
          return `<li><div><p><strong>${esc(nameOf(k))}</strong></p><p class="why">${esc(c ? c.sum : L[k].why)}</p><p><button type="button" class="link" data-drop="${k}">Remove<span class="vh">: ${esc(nameOf(k))}</span></button></p></div><div class="f"><label for="n-${k.replace('>', '-')}">What this looks like here<span class="vh">: ${esc(nameOf(k))}</span></label><textarea id="n-${k.replace('>', '-')}" data-note="${k}">${esc(board[k].n)}</textarea></div></li>`;
        })
        .join('')}</ul>
<section aria-labelledby="b-who"><h2 id="b-who">Partners who touch the most of this</h2><p>Counted from the concepts on your board. A starting list for the invitation.</p><ul class="dots">${partnersFor(
        keys,
      )
        .map(([p, n]) => `<li>${esc(p)} <span class="mut">(${plural(n, 'concept')})</span></li>`)
        .join('')}</ul></section>`;
  }
  const boardText = () => {
    const keys = saved();
    return [
      'Everything Is Connected: my board',
      '',
      ...keys.flatMap((k) => [
        `- ${nameOf(k)}`,
        `  ${C[k] ? C[k].sum : L[k].why}`,
        ...(board[k].n.trim() ? [`  Here: ${board[k].n.trim().replace(/\n/g, '\n  ')}`] : []),
        '',
      ]),
      'Partners to invite',
      ...partnersFor(keys).map(([p]) => `- ${p}`),
      '',
    ].join('\n');
  };
  const cell = (v) => {
    // a leading = + - or @ would run as a formula in a spreadsheet
    const s = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
    return `"${s.replace(/"/g, '""')}"`;
  };
  const boardCsv = () =>
    '\ufeff' +
    [
      ['Type', 'From', 'Connection', 'To', 'Explanation', 'What this looks like here'],
      ...saved().map((k) =>
        C[k]
          ? ['Concept', C[k].name, '', '', C[k].sum, board[k].n]
          : ['Connection', C[L[k].from].name, L[k].verb, C[L[k].to].name, L[k].why, board[k].n],
      ),
    ]
      .map((row) => row.map(cell).join(','))
      .join('\r\n');
  function download(name, type, text) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type }));
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  function drawSources() {
    const q = $('src-q').value.trim().toLowerCase();
    const list = Object.keys(SOURCES)
      .filter((s) => SOURCES[s].slice(0, 2).join(' ').toLowerCase().includes(q))
      .sort((a, b) => SOURCES[a][0].localeCompare(SOURCES[b][0]));
    $('src-n').textContent = plural(list.length, 'source');
    $('src-list').innerHTML = list.map(sourceLi).join('');
  }

  /* ---------- find ---------- */
  function drawFind() {
    const words = $('find-q').value.toLowerCase().split(/\s+/).filter(Boolean);
    const score = (id) => {
      const c = C[id],
        name = c.name.toLowerCase(),
        text = [
          name,
          c.sum,
          c.act,
          c.partners.join(' '),
          ...ALL.filter((l) => l.from === id || l.to === id).map((l) => l.why),
        ]
          .join(' ')
          .toLowerCase();
      if (!words.every((w) => text.includes(w))) return 0;
      return words.every((w) => name.includes(w))
        ? 3
        : words.every((w) => `${c.sum} ${c.act}`.toLowerCase().includes(w))
          ? 2
          : 1;
    };
    const list = words.length
      ? IDS.map((id) => [id, score(id)])
          .filter((x) => x[1])
          .sort((a, b) => b[1] - a[1])
          .map((x) => x[0])
      : IDS;
    $('find-n').textContent = list.length
      ? plural(list.length, 'concept')
      : 'Nothing matches. Try a shorter or more general word.';
    $('find-list').innerHTML = list
      .map(
        (id) =>
          `<li><button type="button" data-go="${id}"><b>${esc(C[id].name)}</b><small>${DOMAINS[C[id].domain][0]}. ${esc(C[id].sum)}</small></button></li>`,
      )
      .join('');
  }

  /* ---------- routing: every view has an address ---------- */
  const go = (hash) => {
    if (location.hash === `#${hash}`) show(true);
    else location.hash = hash;
  };
  // ?view=heat opens the same view as #heat, for tools and links that drop the part after #
  const asked = new URL(document.baseURI).searchParams.get('view') || '';
  let started = false;
  function show(moveFocus = started) {
    const hash = decodeURIComponent(location.hash.slice(1)) || (started ? '' : asked);
    if (hash === 'main') return;
    started = true;
    const [head, x, ...rest] = hash.split('-');
    const page = ['situations', 'board', 'sources'].includes(hash) ? hash : 'map';
    for (const v of ['map', 'situations', 'board', 'sources'])
      $(v === 'map' ? 'v-map' : v).hidden = v !== page;
    let title = '',
      tab = page === 'map' ? 'map' : hash,
      focus = page === 'map' ? 'ph' : `h-${page}`;
    if (page === 'map') {
      chosen = null;
      lit = new Set();
      if (C[hash]) {
        chosen = focusNode = hash;
        lit = new Set([...outOf(hash), ...into(hash)].map((l) => l.key));
        title = C[hash].name;
        conceptPanel(hash);
      } else if (head === 'try' && SIT[[x, ...rest].join('-')]) {
        const s = SIT[[x, ...rest].join('-')];
        lit = new Set(s.keys);
        title = s.name;
        tab = 'situations';
        situationPanel(s.id);
      } else if (head === 'path') {
        tab = 'path';
        title = 'Connect two concepts';
        pathPanel(C[x] ? x : '', C[rest[0]] ? rest[0] : '');
      } else startPanel();
      if (head !== 'path') drawMap();
      $('pick').value = chosen || '';
    } else {
      title = { situations: 'Situations', board: 'My board', sources: 'Sources' }[page];
      if (page === 'board') drawBoard();
      if (page === 'sources') drawSources();
    }
    document.title = title ? `${title} | Everything Is Connected` : TITLE;
    document
      .querySelectorAll('header nav a')
      .forEach((a) =>
        a.getAttribute('href') === `#${tab}`
          ? a.setAttribute('aria-current', 'page')
          : a.removeAttribute('aria-current'),
      );
    if (moveFocus) {
      if (keepFocus) $(keepFocus)?.focus();
      else {
        const h = $(focus);
        h?.focus({ preventScroll: true });
        // on phones the panel sits below the map, so bring the new heading into view
        if (page !== 'map' || innerWidth >= 960) scrollTo(0, 0);
        else h?.scrollIntoView();
      }
    }
    keepFocus = '';
  }
  let keepFocus = ''; // set when a control should stay focused after the panel redraws

  /* ---------- events ---------- */
  const any = (list) => list[Math.floor(Math.random() * list.length)];
  document.addEventListener('click', (e) => {
    const t = e.target.closest('button, .node');
    if (!t) return;
    const d = t.dataset;
    if (d.go) {
      if ($('find').open) $('find').close();
      go(d.go);
    } else if (d.view) go(d.view);
    else if (d.keep) {
      const on = !board[d.keep];
      keep(d.keep, on);
      say(`${nameOf(d.keep)} ${on ? 'saved to' : 'removed from'} your board`);
    } else if (d.keepAll) {
      d.keepAll.split(' ').forEach((k) => keep(k, true));
      t.textContent = 'Saved to my board';
      say('Saved to your board');
    } else if (d.drop) {
      const name = nameOf(d.drop);
      keep(d.drop, false);
      drawBoard();
      $('h-board').focus();
      say(`${name} removed from your board`);
    } else if (t.id === 'lucky') go(any(IDS.filter((id) => id !== chosen)));
    else if (t.id === 'swap') {
      keepFocus = 'swap';
      go(`path-${$('to').value || 'x'}-${$('from').value || 'x'}`);
    } else if (t.id === 'pair') {
      keepFocus = 'pair';
      const a = any(IDS);
      const far = IDS.filter((id) => {
        if (id === a || C[id].domain === C[a].domain) return false;
        const r = routes(a, id);
        return r.kind === 'forward' && r.list[0].length > 1;
      });
      go(far.length ? `path-${a}-${any(far)}` : 'path-broadband-heart');
    } else if (t.id === 'another') {
      route.i++;
      pathPanel($('from').value, $('to').value, 'route-h');
    } else if (t.id === 'b-copy')
      navigator.clipboard.writeText(boardText()).then(
        () => {
          t.textContent = 'Copied';
          say('Copied to the clipboard');
        },
        () => say('Copying is blocked in this browser. Use a download instead.'),
      );
    else if (t.id === 'b-txt') download('everything-is-connected.txt', 'text/plain', boardText());
    else if (t.id === 'b-csv') download('everything-is-connected.csv', 'text/csv', boardCsv());
    else if (t.id === 'b-clear') $('reset').showModal();
    else if (t.id === 'reset-no') $('reset').close();
    else if (t.id === 'reset-yes') {
      board = {};
      store();
      $('reset').close();
      drawBoard();
      $('h-board').focus();
      say('Board cleared');
    } else if (t.id === 'find-open') {
      $('find-q').value = '';
      drawFind();
      $('find').showModal();
      $('find-q').focus();
    } else if (t.id === 'find-x') $('find').close();
  });
  document.addEventListener('change', (e) => {
    if (e.target.id === 'pick') {
      go(e.target.value || 'map');
    } else if (e.target.id === 'from' || e.target.id === 'to') {
      keepFocus = e.target.id;
      go(`path-${$('from').value || 'x'}-${$('to').value || 'x'}`);
    }
  });
  document.addEventListener('input', (e) => {
    if (e.target.dataset.note) {
      board[e.target.dataset.note].n = e.target.value;
      store();
    } else if (e.target.id === 'find-q') drawFind();
    else if (e.target.id === 'src-q') drawSources();
  });
  $('find-q').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') $('find-list').querySelector('button')?.click();
  });
  $('skip').addEventListener('click', (e) => {
    e.preventDefault();
    $('main').focus();
  });
  const fit = () => {
    const now = $('v-map').clientWidth ? $('map').clientWidth < 620 : small;
    if (now !== small) {
      small = now;
      drawMap();
    }
  };
  addEventListener('resize', fit);
  addEventListener('hashchange', () => {
    show();
    fit();
  });
  $('pick').innerHTML = options('', 'All concepts');
  scenes();
  small = innerWidth < 660;
  show(false);
  fit();
}
