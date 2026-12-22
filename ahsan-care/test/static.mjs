// Checks the built HTML: links, language pairs, headings, ids, leftovers and prices. Run after `npm run build`.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { fresh } from '../src/content/new.mjs';
import { prices } from '../src/content/site.mjs';

const dist = fileURLToPath(new URL('../dist', import.meta.url));
const files = readdirSync(dist, { recursive: true }).filter(f => /^(ar|en)(\/|\.html)/.test(f) && f.endsWith('.html'));
const html = Object.fromEntries(files.map(f => [f, readFileSync(join(dist, f), 'utf8')]));
const problems = [];
const bad = (f, m) => problems.push(`${f}: ${m}`);
const count = (s, re) => (s.match(re) ?? []).length;
const APPS = /^\/(web|provider|labs)\//;

for (const [f, h] of Object.entries(html)) {
  const lang = f.slice(0, 2), other = lang === 'ar' ? 'en' : 'ar';
  const text = h.replace(/<(script|style)[\s\S]*?<\/\1>/g, '').replace(/<[^>]+>/g, ' ');
  if (!(other + f.slice(2) in html)) bad(f, 'no page in the other language');
  if (count(h, /<h1[ >]/g) !== 1) bad(f, 'needs exactly one h1');
  if (!h.includes(`<html lang="${lang}" dir="${lang === 'ar' ? 'rtl' : 'ltr'}">`)) bad(f, 'wrong lang or dir');
  if (/\[[^\]]{2,40}\]/.test(text)) bad(f, `unfilled placeholder ${text.match(/\[[^\]]{2,40}\]/)[0]}`);
  if (/\b(site|web)\.[a-z]+\.[a-z]+/i.test(text) || /undefined|\bnull\b|NaN|\{\w+\}/.test(text)) bad(f, 'raw key or empty value in the text');
  if (/\bUAT\b/.test(text)) bad(f, 'test account in the page');
  const ids = [...h.matchAll(/ id="([^"]+)"/g)].map(m => m[1]);
  if (new Set(ids).size !== ids.length) bad(f, 'repeated id');
  for (const m of h.matchAll(/(?:aria-controls|aria-labelledby|aria-describedby|for)="([^"]+)"/g)) if (!ids.includes(m[1])) bad(f, `points at missing id ${m[1]}`);
  for (const [, url] of h.matchAll(/(?:href|src)="([^"]+)"/g)) {
    if (/^(https?:|mailto:|tel:)/.test(url) || APPS.test(url)) continue;
    if (url.startsWith('#')) { if (!ids.includes(url.slice(1))) bad(f, `broken anchor ${url}`); continue; }
    const p = join(dist, url.split(/[?#]/)[0]);
    if (!existsSync(p) && !existsSync(`${p}.html`)) bad(f, `broken link ${url}`);
  }
  if (!f.endsWith('404.html')) {
    if (count(h, /hreflang="(ar|en|x-default)" href="https:/g) !== 3) bad(f, 'hreflang set incomplete');
    const d = h.match(/name="description" content="([^"]+)"/)?.[1] ?? '';
    if (d.length < 15 || d.length > 175) bad(f, `description is ${d.length} characters`);
  }
  for (const [, j] of h.matchAll(/ld\+json">([\s\S]*?)<\/script>/g)) if (JSON.stringify(JSON.parse(j)).includes('"telephone":"997"')) bad(f, '997 given as the company phone');
}
for (const [en, ar] of Object.entries(fresh)) {
  const n = s => (s.match(/\d[\d,]*|\{\w+\}/g) ?? []).sort().join();
  if (n(en) !== n(ar) && !/^1 \w+$/.test(en)) problems.push(`new.mjs: figures differ between languages in "${en.slice(0, 60)}"`);
}
for (const f of ['en/pricing.html', 'ar/pricing.html']) for (const n of [...Object.values(prices.care), ...Object.values(prices.app)]) if (!html[f]?.includes(n.toLocaleString('en-US'))) bad(f, `price ${n} missing`);

if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
console.log(`${files.length} pages checked, no problems.`);
