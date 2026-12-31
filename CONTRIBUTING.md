# Contributing

Corrections from people who do this work are the most useful contribution. You don't need to write code: [open an issue](https://github.com/jdc724/everything-is-connected/issues/new/choose) and describe the change.

Never include client information or anything confidential. Everything here is public.

## Edit the content

Everything is in [`assets/js/data.js`](assets/js/data.js).

A **concept** is one list:

```js
['heat', 'Extreme heat', 'Extreme heat', 'sci',       // id, name, map label (21 characters or fewer), domain
  'Hot days and warm nights that…',                    // summary
  'Agree on the forecast level that…',                 // what a health department can do
  ['Emergency management', 'Libraries'],               // partners
  ['heat', 'tracking']],                               // source ids
```

A **connection** is a sentence plus a reason:

```js
['heat', 'grid', 'strains', 'Air conditioners all run at once…'],
```

It reads "Extreme heat strains the power grid." Read yours aloud before you add it.

- **Keep ids the same.** Saved boards and links depend on them.
- Point the connection the way the influence runs.
- Match the verb to the evidence. "Causes" is a stronger claim than "raises the risk of" or "is linked with".
- Give every concept at least three connections and one source from a public agency, university or professional association.

A **situation** lists connections in order, as `'from>to'`, with questions and partners.

## Build and test

```sh
npm install
npx playwright install chromium   # once, for the browser tests
npm run build
npm run validate
npm test
```

Don't edit files in `concepts/` or `situations/`, `sitemap.xml`, `404.html`, or the marked blocks in `index.html`. The build overwrites them. Update the date in `site.json` and the version in `package.json` with each release. The build stamps that version on scripts and styles, so browsers never mix old and new files.

## Accessibility

Changes must meet WCAG 2.1 AA. The tests catch common failures, but please also try your change with only a keyboard, at 200% zoom, and with a screen reader if you can.

## Licensing

By contributing, you agree that code is shared under the [MIT License](LICENSE) and content under [CC BY 4.0](LICENSE-CONTENT).
