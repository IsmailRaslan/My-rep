import { cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { site, requiredBeforeLaunch } from './src/content/site.mjs';
import { fresh } from './src/content/new.mjs';
import { pages, notFound, layout } from './src/pages.mjs';

const root = dirname(fileURLToPath(import.meta.url));
const out = join(root, 'dist');
const copy = JSON.parse(readFileSync(join(root, 'src/content/copy.json'), 'utf8'));
const keys = Object.keys(copy);
const unknown = new Set();

const missing = requiredBeforeLaunch.filter(k => !site[k]);
if (missing.length) {
  console.warn(`Not filled in (src/content/site.mjs): ${missing.join(', ')}. The site leaves these out.`);
  if (process.argv.includes('--production')) {
    console.error('A production build needs them. Stopped.');
    process.exit(1);
  }
}

/** t('Full English text') or t('Unique beginning…'). Unknown text stops the build. */
function translator(lang) {
  return (key, vars = {}) => {
    let en = key;
    if (!(key in fresh) && !(key in copy)) {
      const hit = key.endsWith('…') ? keys.filter(k => k.startsWith(key.slice(0, -1))).sort((a, b) => a.length - b.length)[0] : null;
      if (!hit) { unknown.add(key); return key; }
      en = hit;
    }
    const text = lang === 'en' ? en : (fresh[en] ?? copy[en]);
    return text.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
  };
}

mkdirSync(out, { recursive: true });
cpSync(join(root, 'src/assets'), join(out, 'assets'), { recursive: true });
cpSync(join(root, 'src/static'), out, { recursive: true });

const hash = f => createHash('sha256').update(readFileSync(join(root, 'src/assets', f))).digest('hex').slice(0, 8);
const v = { css: hash('css/site.css'), js: hash('js/site.js') };

const write = (path, html) => {
  const file = join(out, path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, html);
};
for (const lang of ['ar', 'en']) {
  const t = translator(lang);
  for (const page of pages) write(`${lang}${page.path}.html`, layout({ page, lang, t, v }));
  write(`${lang}/404.html`, layout({ page: notFound, lang, t, v }));
}
if (unknown.size) {
  console.error(`No copy for:\n  ${[...unknown].join('\n  ')}`);
  process.exit(1);
}
write('404.html', readFileSync(join(out, 'ar/404.html'), 'utf8'));

const loc = (lang, p) => `${site.origin}/${lang}${p}`;
const alts = p => [['ar', 'ar'], ['en', 'en'], ['x-default', 'ar']].map(([h, l]) => `<xhtml:link rel="alternate" hreflang="${h}" href="${loc(l, p)}"/>`).join('');
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${pages.flatMap(p => ['ar', 'en'].map(l => `<url><loc>${loc(l, p.path)}</loc>${alts(p.path)}</url>`)).join('\n')}
</urlset>
`);
console.log(`Built ${pages.length * 2} pages, plus 404 pages, into dist/`);
