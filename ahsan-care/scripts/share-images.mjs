// Draws the 1200x630 link-preview images from the built home page. Run after changing the headline or the dial:
//   node build.mjs && node scripts/share-images.mjs && node build.mjs
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { server } from '../serve.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');

await new Promise(r => server.listen(0, r));
const base = `http://localhost:${server.address().port}`;
const browser = await chromium.launch();
for (const lang of ['ar', 'en']) {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.goto(`${base}/${lang}`, { waitUntil: 'networkidle' });
  await page.evaluate(() => {
    for (const s of ['.consent', '.read', '.hero .acts', '.side', '#nav', '.hero ~ *', 'footer']) document.querySelectorAll(s).forEach(e => e.style.setProperty('display', 'none', 'important'));
    document.querySelector('header.site').style.cssText = 'position:absolute;inset-inline:0;background:none';
    document.querySelector('.hero .wrap').style.cssText = 'grid-template-rows:1fr;min-block-size:630px;column-gap:56px';
    document.querySelector('.say').style.cssText = 'align-self:center;padding:40px 0 0';
    document.querySelector('.hero h1').style.fontSize = '68px';
    document.querySelector('.hero .dial').style.cssText = 'grid-row:1;margin-block:0;inline-size:112%';
  });
  await page.waitForTimeout(400);
  await page.screenshot({ path: fileURLToPath(new URL(`../src/assets/img/share-${lang}.png`, import.meta.url)) });
}
await browser.close();
server.close();
