# ahsan-care.com

The public website, in Arabic and English. Static HTML, one stylesheet and one script, with no runtime dependencies. It keeps the addresses of the previous site and talks to the same API.

```sh
npm run dev      # build, then preview at http://localhost:4173/en (forms are answered locally, nothing is sent)
npm run build    # write dist/
npm test         # links, language pairs, leftovers, prices
```

Browser checks need Playwright and axe-core: `npm i --no-save playwright axe-core`, then `node test/browser.mjs`.

## Where things are

| To change | Edit |
|---|---|
| Licence number, address, hours, store links, prices | `src/content/site.mjs` |
| Copy carried over from the previous site | `src/content/copy.json` (English to Arabic) |
| Copy written for this version, to be reviewed | `src/content/new.mjs` |
| Terms, privacy, refunds | `src/content/legal.json` |
| Pages | `src/pages.mjs` |
| Look and behaviour | `src/assets/css/site.css`, `src/assets/js/site.js` |

Text missing in either language stops the build.

## Before launch

`npm run build:production` stops until every `null` in `src/content/site.mjs` is filled in. Until then the pages leave those facts out.

## Deploying

Serve `dist/` so that `/en/pricing` returns `en/pricing.html`, unknown addresses return `404.html` with status 404, and `/` redirects to `/ar`. Leave `/web`, `/provider`, `/labs` and `/api` with the applications that answer them now. `web.config` does this for IIS; it has not been run on a server yet, so try it on staging first.

Analytics or advertising tags should load only after the `ahsan:consent` event says so. The site ships none.
