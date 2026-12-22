import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };

/** Serve this folder and open the page in headless Chrome with a software renderer. */
export async function open(hash = '', { w = 1280, h = 800 } = {}) {
  const server = http.createServer((q, r) => {
    const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' });
    r.end(fs.readFileSync(f));
  }).listen(0, '127.0.0.1');
  await new Promise((r) => server.once('listening', r));
  const browser = await puppeteer.launch({
    executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, protocolTimeout: 300000,
    args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const page = await browser.newPage(), errors = [];
  await page.setViewport({ width: w, height: h });
  page.on('pageerror', (e) => { errors.push(e.message); console.log('page error:', e.stack || e.message); });
  await page.goto(`http://127.0.0.1:${server.address().port}/index.html${hash}`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction('window.oic && window.started', { timeout: 40000 });
  return { page, errors, close: async () => { await browser.close(); server.close(); } };
}
