// Local preview: clean URLs, plus stand-ins for the API so the forms can be tried without sending anything.
import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
const dist = fileURLToPath(new URL('./dist', import.meta.url));
const type = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.xml': 'application/xml', '.txt': 'text/plain', '.webmanifest': 'application/manifest+json' };
const csp = "default-src 'self'; script-src 'self'; style-src 'self'; style-src-attr 'unsafe-inline'; img-src 'self' data: https:; font-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'";
export const doctors = [];
export const received = [];
export const server = createServer((req, res) => {
  const url = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (url.startsWith('/api/')) {
    let body = '';
    req.on('data', d => (body += d)).on('end', () => {
      if (req.method === 'POST') received.push({ url, body: JSON.parse(body || '{}') });
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ success: true, data: url.endsWith('/doctors') ? doctors : {}, errors: [] }));
    });
    return;
  }
  const base = join(dist, normalize(url));
  let file = [base, `${base.replace(/\/$/, '')}.html`, join(base, 'index.html')].find(f => f.startsWith(dist) && existsSync(f) && statSync(f).isFile());
  const status = file ? 200 : 404;
  file ??= join(dist, url.startsWith('/en') ? 'en/404.html' : '404.html');
  const ext = extname(file), text = /html|css|js|svg|xml|txt/.test(ext);
  const data = readFileSync(file);
  res.writeHead(status, { 'content-type': type[ext] ?? 'application/octet-stream', 'content-security-policy': csp, 'cache-control': ext === '.html' ? 'no-cache' : 'public, max-age=31536000', ...(text && { 'content-encoding': 'gzip' }) });
  res.end(text ? gzipSync(data) : data);
});
if (process.argv[1] === fileURLToPath(import.meta.url)) server.listen(process.env.PORT ?? 4173, () => console.log(`http://localhost:${process.env.PORT ?? 4173}/en`));
