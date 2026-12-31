import { defineConfig, loadEnv } from 'vite';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { generateCasePages, loadProjects } from './tools/cases.js';

/* Build-time helpers:
   - fills in %SITE_URL% / %BUILD_DATE% on every page
   - strips "Download CV" links when public/Shubham-Kumar-CV.pdf is missing (no dead links)
   - preloads the two main font files
   - injects privacy-friendly analytics when VITE_PLAUSIBLE_DOMAIN or VITE_GOATCOUNTER is set
   - emits robots.txt and sitemap.xml (home page plus one URL per case study) */
const site = (siteUrl, env, slugs) => ({
  name: 'site',
  transformIndexHtml: {
    order: 'post',
    handler(html, ctx) {
      const built = new Date().toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
      html = html.replaceAll('%SITE_URL%', siteUrl).replaceAll('%BUILD_DATE%', built);
      if (!existsSync(resolve('public/Shubham-Kumar-CV.pdf'))) html = html.replace(/<a[^>]*data-cv[^>]*>[^<]*<\/a>\s*/g, '');
      const depth = (ctx.path || '/index.html').split('/').filter(Boolean).length - 1;
      const up = depth > 0 ? '../'.repeat(depth) : './';
      const files = Object.keys(ctx.bundle || {}).filter((f) => /(space-grotesk-latin-wght-normal|inter-tight-latin-wght-normal).*\.woff2$/.test(f));
      let tags = files.map((f) => `<link rel="preload" as="font" type="font/woff2" crossorigin href="${up}${f}">`).join('\n');
      if (env.VITE_PLAUSIBLE_DOMAIN) tags += `\n<script defer data-domain="${env.VITE_PLAUSIBLE_DOMAIN}" src="https://plausible.io/js/script.js"></script>`;
      if (env.VITE_GOATCOUNTER) tags += `\n<script data-goatcounter="https://${env.VITE_GOATCOUNTER}.goatcounter.com/count" async src="https://gc.zgo.at/count.js"></script>`;
      return html.replace('</head>', tags + '\n</head>');
    },
  },
  generateBundle() {
    const today = new Date().toISOString().slice(0, 10);
    this.emitFile({ type: 'asset', fileName: 'robots.txt', source: `User-agent: *\nAllow: /\n\nSitemap: ${siteUrl}/sitemap.xml\n` });
    const url = (loc, pr) => `  <url><loc>${loc}</loc><lastmod>${today}</lastmod><changefreq>monthly</changefreq><priority>${pr}</priority></url>`;
    const urls = [url(`${siteUrl}/`, '1.0'), ...slugs.map((s) => url(`${siteUrl}/projects/${s}/`, '0.8'))].join('\n');
    this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n` });
  },
});

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  const siteUrl = (env.VITE_SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? 'https://' + process.env.VERCEL_PROJECT_PRODUCTION_URL : '') || 'http://localhost:5173').replace(/\/$/, '');
  const root = process.cwd();
  const cases = generateCasePages(root);
  const input = { main: resolve(root, 'index.html'), ...Object.fromEntries(cases.map((f, i) => ['case' + i, f])) };
  return {
    base: './',
    plugins: [site(siteUrl, env, loadProjects(root).map((p) => p.slug))],
    build: { target: 'es2022', chunkSizeWarningLimit: 1200, assetsInlineLimit: 0, rollupOptions: { input } },
    server: { host: true },
    preview: { host: true },
  };
});
