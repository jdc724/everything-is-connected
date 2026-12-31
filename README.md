# Everything Is Connected

[![Checks](https://github.com/jdc724/everything-is-connected/actions/workflows/checks.yml/badge.svg)](https://github.com/jdc724/everything-is-connected/actions/workflows/checks.yml)
[![Code: MIT](https://img.shields.io/badge/code-MIT-8e1c48)](LICENSE)
[![Content: CC BY 4.0](https://img.shields.io/badge/content-CC%20BY%204.0-8e1c48)](LICENSE-CONTENT)

An interactive map for local health departments. Explore connections between concepts across science, society, economics, health and technology, and see what your department can do about them.

**[Open the map](https://jdc724.github.io/everything-is-connected/)** · [Browse concepts](https://jdc724.github.io/everything-is-connected/concepts/) · [Browse situations](https://jdc724.github.io/everything-is-connected/situations/)

[![A ring of 70 concepts joined by colored threads. Extreme heat is selected, and a panel beside it lists what heat affects.](assets/img/screenshot-map.png)](https://jdc724.github.io/everything-is-connected/)

## What it does

- **Shows how things connect.** 70 concepts and 203 connections, each written as a plain sentence with a short explanation.
- **Finds the route between any two.** Pick broadband and heart disease, and follow the steps from one to the other.
- **Starts from real situations.** Twelve discussion guides, such as a heat wave, a plant closing or a measles case at a school, with questions for your team and partners to invite.
- **Stays practical.** Every concept has one thing a health department can do, who to work with, and public sources.
- **Goes to the meeting with you.** Save connections to a board, note what they look like locally, and export text or a spreadsheet.
- **Keeps your notes private.** There are no accounts or analytics. The board stays in your browser.

| Connect two concepts | A saved board |
| --- | --- |
| ![The route from broadband internet to heart disease, step by step](assets/img/screenshot-route.png) | ![A board with saved connections, local notes and a list of partners](assets/img/screenshot-board.png) |

## The five domains

| Domain | Concepts | Examples |
| --- | --- | --- |
| Science | 12 | Extreme heat, lead exposure, community immunity |
| Society | 14 | Housing stability, public trust, language access |
| Economics | 13 | Household income, paid sick leave, hospital closures |
| Health | 17 | Asthma, drug overdose, maternal and infant health |
| Technology | 14 | Broadband, wastewater testing, the power grid |

## How to read a connection

Connections are short summaries of commonly reported relationships. Some rest on decades of research and others on newer or mixed evidence. They show how influence can travel, not proof that one thing causes another in your county. Use the sources on each concept, and your own data, before you act or cite.

The situations are made up. They are for discussion and are not response plans.

## Run it

You need [Node.js](https://nodejs.org/) 20 or later.

```sh
npm install
npm start          # http://127.0.0.1:8080/
npm run build      # refresh generated pages after editing data.js
npm run validate   # content and internal links
npm test           # features and accessibility, in a real browser
npm run links      # source links
```

The site is plain HTML, CSS and JavaScript with no framework, so any web server can host it.

```text
index.html               The app
assets/js/data.js        All concepts, connections, situations and sources
assets/js/app.js         Map, route finder and board
concepts/, situations/   Generated pages, readable without JavaScript
scripts/                 Build, checks and tests
site.json                Site address and last-updated date
```

## Make it yours

1. Edit [`assets/js/data.js`](assets/js/data.js). [CONTRIBUTING.md](CONTRIBUTING.md) explains the format.
2. Put your site address in [`site.json`](site.json), and replace or remove the `connect` message.
3. Run `npm run build` and `npm run validate`.

## Accessibility

The target is WCAG 2.1 AA. Everything on the map can also be done with form controls, lists and a keyboard. Tests run [axe-core](https://github.com/dequelabs/axe-core) on every view at wide and narrow widths, in light and dark themes. Automated tests can't find every barrier, so try changes with a keyboard and a screen reader too.

## Privacy

The board is saved in the browser's local storage. It isn't sent anywhere, doesn't follow you to another device, and is lost if browser data is cleared. The page loads nothing from other sites.

## License and credits

Code is under the [MIT License](LICENSE). Content, meaning `assets/js/data.js` and the pages generated from it, is under [CC BY 4.0](LICENSE-CONTENT). To credit it: "Everything Is Connected by jdc724, CC BY 4.0", with a link to this repository. The [Public Sans](https://github.com/uswds/public-sans) typeface is under the [SIL Open Font License](assets/fonts/OFL.txt).

A companion to the [Public Health Skill Tree](https://jdc724.github.io/public-health-skill-tree/). Linked sources belong to their publishers. The photo of John Corbin isn't covered by either license. This is an independent project, not affiliated with or endorsed by any agency it links to.
