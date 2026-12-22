// Packs the built site into one file, preview.html, that opens anywhere without a server.
// Forms and the doctors list have no service to talk to there, so they show their failure and empty states.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('..', import.meta.url)), dist = join(root, 'dist');
const read = f => readFileSync(join(dist, f), 'utf8');
const mime = { '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const data = f => `data:${mime[extname(f)]};base64,${readFileSync(join(dist, f)).toString('base64')}`;

const css = read('assets/css/site.css').replace(/url\(\.\.\/fonts\/([^)]+)\)/g, (m, f) => `url(${data(`assets/fonts/${f}`)})`);
const images = Object.fromEntries(readdirSync(join(dist, 'assets/img')).filter(f => mime[extname(f)]).map(f => [`/assets/img/${f}`, data(`assets/img/${f}`)]));
const pages = Object.fromEntries(readdirSync(dist, { recursive: true }).filter(f => /^(ar|en)(\/|\.html)/.test(f) && f.endsWith('.html')).map(f => [`/${f.slice(0, -5)}`, read(f)
  .replace(/<link rel="(preload|stylesheet|icon|manifest|canonical|alternate)"[^>]*>/g, '').replace(/<script[\s\S]*?<\/script>/g, '')]));
const safe = o => JSON.stringify(o).replace(/</g, '\\u003c');

writeFileSync(join(root, 'preview.html'), `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Ahsan redesign preview</title><meta name="viewport" content="width=device-width, initial-scale=1">
<style>html,body{margin:0;height:100%;background:#12383a}iframe{display:block;width:100%;height:100%;border:0}</style></head><body><iframe title="Ahsan redesign preview" id="f"></iframe><script>
const pages=${safe(pages)},images=${safe(images)},css=${safe(css)},js=${safe(read('assets/js/site.js'))};
const f=document.getElementById('f');
function go(url){
  const [path,hash]=url.split('#'),p=path.split('?')[0];
  const html=(pages[p]||pages[p.startsWith('/en')?'/en/404':'/ar/404']).replace(/\\/assets\\/img\\/[\\w.-]+/g,m=>images[m]||m)
    .replace('</head>',()=>'<style>'+css+'</style></head>').replace('</body>',()=>'<script type="module">'+js+'<\\/script></body>');
  f.onload=()=>{const d=f.contentDocument;
    d.addEventListener('click',e=>{const a=e.target.closest('a[href]');if(!a)return;const h=a.getAttribute('href');
      if(h[0]==='#'){e.preventDefault();d.getElementById(h.slice(1))?.scrollIntoView();return}
      if(/^\\/(ar|en)(\\/|$)/.test(h)){e.preventDefault();go(h)}
      else if(h[0]==='/'){e.preventDefault();window.open('https://ahsan-care.com'+h,'_blank','noopener')}
      else if(/^http/.test(h)){a.target='_blank';a.rel='noopener'}});
    if(hash)d.getElementById(hash)?.scrollIntoView()};
  f.srcdoc=html;
}
go('/en');
</script></body></html>`);
console.log('Wrote preview.html');
