/* Regenerates the social share images in the SHUBHAM.OS style.
   - public/og-image.png: a capture of the real hero (neural sphere) from a running dev server
   - public/og/<slug>.png: one card per project from src/projects.json and its screenshot
   Run with the dev server up:  node tools/og.mjs [http://localhost:8889]
   Needs Playwright with Chromium. */
import { chromium } from 'playwright';
import { readFileSync, writeFileSync, existsSync, unlinkSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = process.env.OG_ROOT || resolve(dirname(fileURLToPath(import.meta.url)), '..');
const base = process.argv[2] || 'http://localhost:8889';
const projects = JSON.parse(readFileSync(resolve(root, 'src/projects.json'), 'utf8'));
const font = (p) => pathToFileURL(resolve(root, 'node_modules/@fontsource-variable', p)).href;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });

/* 1. home: the live hero, cropped to 1200x630 */
{
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.addInitScript(() => { try { sessionStorage.setItem('osBooted', '1'); } catch {} });
  await page.goto(base + '/?quality=high', { waitUntil: 'load' });
  await page.addStyleTag({ content: '.cursor,.rail,.hero-foot,.menu-btn,.bar-now,.progress{display:none!important}' });
  await page.waitForTimeout(12000);
  await page.screenshot({ path: resolve(root, 'public/og-image.png') });
  await page.close();
  console.log('og-image.png');
}

/* 2. project cards */
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
const tmp = resolve(root, 'tools/.og-tmp.html');
for (const p of projects) {
  const shot = resolve(root, `src/assets/projects/${p.slug}.webp`);
  const html = `<!doctype html><meta charset=utf-8><style>
@font-face{font-family:D;src:url(${font('space-grotesk/files/space-grotesk-latin-wght-normal.woff2')});font-weight:300 700}
@font-face{font-family:M;src:url(${font('jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2')});font-weight:100 800}
*{margin:0;box-sizing:border-box}
body{width:1200px;height:630px;overflow:hidden;position:relative;color:#e2eaff;font-family:D;
background:radial-gradient(700px 500px at 85% 10%,rgba(56,189,248,.22),transparent 70%),radial-gradient(600px 500px at 0% 100%,rgba(139,92,246,.22),transparent 70%),#03060f}
.grid{position:absolute;inset:0;background-image:linear-gradient(rgba(125,211,252,.06) 1px,transparent 1px),linear-gradient(90deg,rgba(125,211,252,.06) 1px,transparent 1px);background-size:48px 48px;-webkit-mask-image:radial-gradient(circle at 70% 40%,#000,transparent 75%)}
.shot{position:absolute;right:-60px;top:110px;width:640px;border-radius:16px;overflow:hidden;border:1px solid rgba(125,211,252,.3);box-shadow:0 40px 90px -30px #000,0 0 80px -20px rgba(56,189,248,.55);transform:perspective(1400px) rotateY(-14deg) rotateX(4deg)}
.shot i{display:block;height:28px;background:rgba(226,234,255,.06);border-bottom:1px solid rgba(226,234,255,.1)}
.shot img{display:block;width:100%}
.k{position:absolute;left:70px;top:66px;font:500 20px M;color:#38bdf8;letter-spacing:.06em}
.sk{display:inline-grid;place-items:center;width:40px;height:40px;border-radius:11px;margin-right:14px;vertical-align:middle;color:#e0f2fe;font:600 15px M;background:linear-gradient(140deg,rgba(56,189,248,.3),rgba(139,92,246,.35));border:1px solid rgba(125,211,252,.45)}
h1{position:absolute;left:66px;top:200px;max-width:560px;font:600 ${p.title.length > 11 ? 80 : 96}px/1 D;letter-spacing:-.045em}
.t{position:absolute;left:70px;top:${p.title.length > 11 ? 300 : 316}px;width:60px;height:3px;background:linear-gradient(90deg,#38bdf8,#8b5cf6);box-shadow:0 0 14px #38bdf8}
.s{position:absolute;left:70px;top:${p.title.length > 11 ? 330 : 346}px;max-width:470px;font:400 26px/1.35 D;color:rgba(226,234,255,.68)}
.f{position:absolute;left:70px;bottom:58px;font:500 17px M;color:rgba(226,234,255,.55)}
</style><div class=grid></div>${existsSync(shot) ? `<div class=shot><i></i><img src="${pathToFileURL(shot).href}"></div>` : ''}
<p class=k><span class=sk>SK</span>Case study · Shubham Kumar</p><h1>${esc(p.title)}</h1><div class=t></div><p class=s>${esc(p.lede)}</p><p class=f>${esc(p.stack.slice(0, 4).join('  ·  '))}</p>`;
  writeFileSync(tmp, html);
  await page.goto(pathToFileURL(tmp).href);
  await page.waitForTimeout(700);
  await page.screenshot({ path: resolve(root, `public/og/${p.slug}.png`) });
  console.log(`og/${p.slug}.png`);
}
if (existsSync(tmp)) unlinkSync(tmp);
await browser.close();
