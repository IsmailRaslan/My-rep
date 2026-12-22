// Opens every page in Chromium: layout, console errors, accessibility (axe), then each interactive part.
// Usage: node test/browser.mjs [layout|a11y|behaviour] [ar|en]   (no argument runs everything)
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { server, received, doctors } from '../serve.mjs';
import { pages } from '../src/pages.mjs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const only = process.argv[2];
const all = (process.argv[3] ? [process.argv[3]] : ['ar', 'en']).flatMap(l => [...pages.map(p => l + p.path), `${l}/missing-page`]);
const fails = [];
const ok = (name, pass, extra = '') => { if (!pass) fails.push(`${name} ${extra}`); };

await new Promise(r => server.listen(0, r));
const base = `http://localhost:${server.address().port}`;
const browser = await chromium.launch();
const pool = async (jobs, n = 4) => { const q = [...jobs]; await Promise.all(Array.from({ length: n }, async () => { while (q.length) await q.shift()(); })); };
const DECIDED = JSON.stringify({ version: '2026-11-26', analytics: false, marketing: false });
const open = async (path, { width = 1440, consent = true, ...opts } = {}) => {
  const ctx = await browser.newContext({ viewport: { width, height: width < 700 ? 800 : 900 }, reducedMotion: 'reduce', ...opts });
  if (consent) await ctx.addInitScript(c => localStorage.setItem('ahsan-web.consent', c), DECIDED);
  const page = await ctx.newPage();
  page.on('pageerror', e => fails.push(`${path} script error: ${e.message}`));
  page.on('console', m => { if (m.type() === 'error' && !/404|ERR_FAILED/.test(m.text())) fails.push(`${path} console: ${m.text()}`); });
  await page.goto(`${base}/${path}`, { waitUntil: 'load' });
  if (opts.javaScriptEnabled !== false) await page.evaluate(() => document.fonts.ready);
  page.done = () => ctx.close();
  return page;
};

if (!only || only === 'layout') await pool(all.map(path => async () => {
  const page = await open(path, { width: 360 });
  for (const width of [360, 768, 1080, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const wide = await page.evaluate(() => {
      const w = document.documentElement.clientWidth;
      const clipped = e => e.closest('.hero,.hp,.phone,.skip,.dial');
      return [document.documentElement.scrollWidth > w && 'page', ...[...document.querySelectorAll('main *, header *, footer *')].filter(e => !clipped(e) && e.checkVisibility() && (e.getBoundingClientRect().right > w + 1 || e.getBoundingClientRect().left < -1)).slice(0, 2).map(e => e.outerHTML.slice(0, 80))].filter(Boolean);
    });
    ok(`${path} at ${width}px overflows:`, !wide.length, wide.join(' | '));
  }
  await page.done();
}));

if (!only || only === 'a11y') {
  const axe = readFileSync(require.resolve('axe-core/axe.min.js', { paths: [process.cwd(), process.env.AXE_DIR].filter(Boolean) }), 'utf8');
  await pool(all.flatMap(path => [390, 1440].map(width => async () => {
    const page = await open(path, { width, bypassCSP: true });
    await page.evaluate(axe);
    const v = await page.evaluate(() => window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] }).then(r => r.violations.map(x => `${x.id}: ${x.nodes[0].html.slice(0, 110)}`)));
    ok(`${path} at ${width}px`, !v.length, v.join('\n   '));
    await page.done();
  })));
}

if (!only || only === 'behaviour') await pool([
  async () => { // dial
    for (const l of ['en', 'ar']) {
      const p = await open(l);
      const step = () => p.locator('.read li.on b').innerText();
      const first = await step();
      await p.locator('[data-turn="1"]').click();
      ok(`${l} dial moves on`, (await step()) !== first && (await p.locator('.hero .stop.on text').textContent()) === '2');
      await p.locator('[data-turn="-1"]').click(); await p.locator('[data-turn="-1"]').click();
      ok(`${l} dial wraps to 8`, (await p.locator('.hero .stop.on text').textContent()) === '8');
      await p.waitForTimeout(150);
      const at = await p.evaluate(() => { const d = document.querySelector('.hero .dial').getBoundingClientRect(), t = document.querySelector('.hero .stop.on text').getBoundingClientRect(), n = document.querySelector('.hero .needle').getBoundingClientRect(); return { level: Math.abs((t.top + t.bottom) / 2 - (n.top + n.bottom) / 2), gap: Math.abs((t.left + t.right) / 2 - (n.left + n.right) / 2), w: d.width }; });
      ok(`${l} current step sits at the needle`, at.level < 4 && at.gap < at.w * 0.2, JSON.stringify(at));
      await p.done();
    }
  },
  async () => { // scrolling dial
    const p = await open('en/how-it-works');
    await p.locator('.steps li').nth(5).scrollIntoViewIfNeeded();
    await p.locator('.steps li').nth(5).evaluate(e => e.scrollIntoView({ block: 'center' }));
    await p.waitForTimeout(300);
    ok('scrolling turns the dial to 6', (await p.locator('.walk .stop.on text').textContent()) === '6');
    ok('dial stays in view', await p.locator('.walk .dial').evaluate(e => { const r = e.getBoundingClientRect(); return r.top > 60 && r.bottom < innerHeight; }));
    await p.done();
  },
  async () => { // tabs by keyboard, chooser
    const p = await open('en');
    await p.locator('#tab-0').focus(); await p.keyboard.press('ArrowDown');
    ok('arrow key changes tab', (await p.locator('#scr-1').isVisible()) && !(await p.locator('#scr-0').isVisible()));
    await p.getByRole('button', { name: 'Medical care for my weight' }).click();
    await p.getByRole('button', { name: 'No', exact: true }).click();
    ok('under 18 is not sent to CARE', await p.locator('[data-q=young]').isVisible());
    await p.getByRole('button', { name: 'Start again' }).click();
    ok('chooser restarts', await p.locator('[data-q=need]').isVisible());
    await p.done();
  },
  async () => { // pricing
    const p = await open('en/pricing');
    await p.getByRole('radio', { name: '6 months' }).check();
    const q = await p.locator('.quote').innerText();
    ok('6-month quote', /399/.test(q) && /2,394/.test(q) && /SAR 600 less/.test(q), q);
    await p.done();
  },
  async () => { // FAQ search in Arabic without hamza
    const p = await open('ar/faq');
    await p.locator('#faq-q').fill('استرداد');
    ok('Arabic search narrows', (await p.locator('details:visible').count()) > 0 && (await p.locator('details:visible').count()) < 10);
    await p.locator('#faq-q').fill('zzzz');
    ok('empty search says so', await p.locator('.none').isVisible());
    await p.done();
  },
  async () => { // forms
    const p = await open('en/contact');
    await p.getByRole('button', { name: 'Send', exact: true }).click();
    ok('empty form shows errors and focuses the first', (await p.locator('.err:visible').count()) === 3 && (await p.evaluate(() => document.activeElement.id)) === 'c-name');
    await p.locator('#c-name').fill('Test'); await p.locator('#c-email').fill('test@example.com'); await p.locator('#c-message').fill('A question about my account.');
    await p.route('**/contact', r => r.request().method() === 'POST' ? r.abort() : r.continue(), { times: 1 });
    await p.getByRole('button', { name: 'Send', exact: true }).click();
    await p.locator('form [role=alert]').waitFor();
    ok('failure keeps the message', (await p.locator('#c-message').inputValue()).length > 5);
    await p.getByRole('button', { name: 'Send', exact: true }).click();
    await p.locator('.done').waitFor();
    const sent = received.find(r => r.url.endsWith('/public/contact') && r.body.topic === 'Technical');
    ok('contact payload', JSON.stringify(sent?.body) === JSON.stringify({ name: 'Test', email: 'test@example.com', mobile: null, topic: 'Technical', message: 'A question about my account.', hp: null }), JSON.stringify(sent));
    await p.done();
    const j = await open('ar/providers');
    await j.locator('#j-name').fill('Test'); await j.locator('#j-specialty').fill('Endocrinology'); await j.locator('#j-email').fill('d@example.com'); await j.locator('#j-mobile').fill('050 123 4567');
    await j.locator('form button').click(); await j.locator('.done').waitFor();
    const req = received.find(r => r.body.topic === 'Partnership');
    ok('doctor request payload', req?.body.mobile === '+966501234567' && /Endocrinology/.test(req.body.message), JSON.stringify(req));
    await j.done();
  },
  async () => { // consent, campaign
    const p = await open('en/pricing?utm_source=test&utm_campaign=c1', { consent: false });
    ok('banner asks', await p.locator('.consent').isVisible());
    ok('nothing sent before consent', !received.some(r => r.url.endsWith('campaign-visit')));
    await p.locator('.consent [data-all]').click();
    await p.waitForTimeout(300);
    const visit = received.find(r => r.url.endsWith('campaign-visit'));
    ok('campaign sent after consent', visit?.body.utmSource === 'test' && visit.body.landingPath === '/en/pricing', JSON.stringify(visit));
    await p.goto(`${base}/en/cookies`);
    ok('choice is remembered', !(await p.locator('.consent').isVisible()) && (await p.locator('#k-analytics').isChecked()));
    await p.done();
  },
  async () => { // menu on a phone
    const p = await open('ar', { width: 390 });
    await p.locator('.burger').click();
    ok('menu opens', await p.locator('#nav').isVisible());
    await p.keyboard.press('Escape');
    ok('escape closes it', !(await p.locator('#nav').isVisible()));
    await p.done();
  },
  async () => { // doctors
    doctors.push({ name: 'Dr. UAT Consultant', title: 'Consultant', specialty: 'Endocrinology', languages: ['Ar'] }, { name: 'Dr. <b>Example</b>', title: 'Consultant', specialty: 'Endocrinology', languages: ['Ar', 'En'] });
    const p = await open('en/doctors');
    ok('test doctor hidden, names escaped', (await p.locator('.docs article').count()) === 1 && (await p.locator('.docs h2').innerText()) === 'Dr. <b>Example</b>');
    await p.done();
  },
  async () => { // no JavaScript
    const p = await open('en', { javaScriptEnabled: false, consent: false });
    ok('all eight steps readable without scripts', (await p.locator('.read li:visible').count()) === 8);
    await p.done();
  },
]);

await browser.close();
server.close();
if (fails.length) { console.error(fails.join('\n')); process.exit(1); }
console.log(`${only ?? 'All'} checks passed on ${all.length} pages.`);
