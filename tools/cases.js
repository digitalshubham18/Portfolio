import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync } from 'node:fs';
import { resolve, join } from 'node:path';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function loadProjects(root) {
  return JSON.parse(readFileSync(resolve(root, 'src/projects.json'), 'utf8'));
}

/* find a screenshot dropped into src/assets/projects/<slug>.<ext> */
function shotFile(root, slug) {
  const dir = resolve(root, 'src/assets/projects');
  if (!existsSync(dir)) return null;
  return readdirSync(dir).find((f) => new RegExp('^' + slug + '\\.(webp|png|jpe?g)$').test(f)) || null;
}

function page(p, i, all, root) {
  const next = all[(i + 1) % all.length];
  const shot = shotFile(root, p.slug);
  const url = `%SITE_URL%/projects/${p.slug}/`;
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'BreadcrumbList', itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Shubham Kumar', item: '%SITE_URL%/' },
        { '@type': 'ListItem', position: 2, name: 'Selected work', item: '%SITE_URL%/#work' },
        { '@type': 'ListItem', position: 3, name: p.title, item: url } ] },
      { '@type': 'CreativeWork', name: p.title, description: p.summary, url: url, image: `%SITE_URL%/og/${p.slug}.png`,
        author: { '@type': 'Person', name: 'Shubham Kumar', url: '%SITE_URL%/' }, keywords: p.stack.join(', '),
        ...(p.live ? { sameAs: [p.live] } : {}) },
    ],
  };
  const actions = [
    p.live ? `<a class="pill pill-solid" target="_blank" rel="noopener" href="${esc(p.live)}">Live demo</a>` : '',
    p.github ? `<a class="pill" target="_blank" rel="noopener" href="${esc(p.github)}">GitHub</a>` : '',
  ].join('');
  const meta = [
    `<div><dt>Stack</dt><dd><ul class="tags">${p.stack.map((s) => `<li>${esc(s)}</li>`).join('')}</ul></dd></div>`,
    p.role ? `<div><dt>Role</dt><dd>${esc(p.role)}</dd></div>` : '',
    p.type ? `<div><dt>Type</dt><dd>${esc(p.type)}</dd></div>` : '',
    p.live ? `<div><dt>Live</dt><dd><a class="link" target="_blank" rel="noopener" href="${esc(p.live)}">${esc(p.live.replace(/^https?:\/\//, '').replace(/\/$/, ''))}</a></dd></div>` : '',
    p.github ? `<div><dt>Code</dt><dd><a class="link" target="_blank" rel="noopener" href="${esc(p.github)}">${esc(p.github.replace(/^https?:\/\//, ''))}</a></dd></div>` : '',
  ].join('');
  const story = (p.story || []).map((t) => `<p>${esc(t)}</p>`).join('');
  const paras = (list) => (list || []).map((t) => `<p>${esc(t)}</p>`).join('');
  const frame = (file, alt, cls = '') => `<figure class="cp-frame ${cls}"><div class="shot-bar"><i></i><i></i><i></i><span>${esc(p.live ? p.live.replace(/^https?:\/\//, '').replace(/\/$/, '') : p.title)}</span></div><img src="/src/assets/projects/${file}" alt="${esc(alt)}" loading="${cls ? 'eager' : 'lazy'}" decoding="async"></figure>`;
  const gallery = (p.gallery || []).map(([slug, cap]) => { const f = shotFile(root, slug); return f ? `<div class="cp-gal-item" data-rv>${frame(f, cap)}<p class="cp-cap">${esc(cap)}</p></div>` : ''; }).join('');
  const metrics = (p.metrics || []).map(([n, l]) => `<div data-rv><dt>${esc(l)}</dt><dd>${esc(n)}</dd></div>`).join('');
  const challenges = (p.challenges || []).map(([t, d], n) => `<li class="cp-card" data-rv><b>0${n + 1}</b><h3>${esc(t)}</h3><p>${esc(d)}</p></li>`).join('');
  let sec = 0;
  const num = () => String(++sec).padStart(2, '0');
  return `<!doctype html>
<html lang="en" class="case">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(p.title)} case study | Shubham Kumar</title>
<meta name="description" content="${esc(p.summary)}">
<meta name="author" content="Shubham Kumar">
<meta name="robots" content="index, follow, max-image-preview:large">
<meta name="theme-color" content="#03060f">
<link rel="canonical" href="${url}">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<meta property="og:type" content="article">
<meta property="og:site_name" content="Shubham Kumar">
<meta property="og:title" content="${esc(p.title)} | Case study by Shubham Kumar">
<meta property="og:description" content="${esc(p.lede)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="%SITE_URL%/og/${p.slug}.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(p.title)} | Case study by Shubham Kumar">
<meta name="twitter:description" content="${esc(p.lede)}">
<meta name="twitter:image" content="%SITE_URL%/og/${p.slug}.png">
<script type="application/ld+json">${JSON.stringify(ld)}</script>
<style>:root{--tint:${esc(p.tint)}}</style>
<script type="module" src="/src/case.js"></script>
</head>
<body class="case-page">
<a class="skip" href="#main">Skip to content</a>
<header class="bar bar-simple">
  <a class="mark" href="../../">Shubham Kumar</a>
  <nav class="bar-nav" aria-label="Main"><a class="link" href="../../#work">Work</a><a class="link" href="../../#contact">Contact</a></nav>
</header>

<main id="main">
  <section class="sec cp-hero">
    <p class="cp-kicker"><a class="link" href="../../#work">← Selected work</a><span>Case study${p.type ? ' · ' + esc(p.type) : ''}</span></p>
    <h1 class="display cp-title">${esc(p.title)}</h1>
    <p class="cp-lede">${esc(p.lede)}</p>
    <p class="cp-actions">${actions}<a class="pill" href="#story">Read the case study</a></p>
  </section>

  <div class="cp-art">
    ${shot ? frame(shot, 'Screenshot of ' + p.title, 'cp-frame-hero') : `<img class="cp-plate" src="/plates/${p.slug}.webp" width="1600" height="1513" alt="Abstract generative artwork for ${esc(p.title)}" fetchpriority="high">`}
  </div>

  ${metrics ? `<section class="sec cp-metrics-wrap" aria-label="Key numbers"><dl class="cp-metrics">${metrics}</dl></section>` : ''}

  <section class="sec cp-body" id="story">
    <aside class="cp-side"><dl class="cp-meta">${meta}</dl></aside>
    <div class="cp-text">
      ${p.problem ? `<section class="cp-sec" data-rv><p class="eyebrow"><b>${num()}</b>The problem</p>${paras(p.problem)}</section>` : ''}
      <section class="cp-sec" data-rv><p class="eyebrow"><b>${num()}</b>What I built</p><ul class="cp-list">${p.features.map((f) => `<li>${esc(f)}</li>`).join('')}</ul></section>
      ${p.approach ? `<section class="cp-sec" data-rv><p class="eyebrow"><b>${num()}</b>Approach</p>${paras(p.approach)}</section>` : ''}
      ${p.architecture ? `<section class="cp-sec" data-rv><p class="eyebrow"><b>${num()}</b>How it works</p><ul class="cp-arch">${p.architecture.map((a) => `<li>${esc(a)}</li>`).join('')}</ul></section>` : ''}
      ${challenges ? `<section class="cp-sec"><p class="eyebrow" data-rv><b>${num()}</b>Hard problems I solved</p><ol class="cp-cards">${challenges}</ol></section>` : ''}
      ${story ? `<section class="cp-sec" data-rv><p class="eyebrow"><b>${num()}</b>The story</p>${story}</section>` : ''}
      ${p.outcome || p.learned ? `<section class="cp-sec cp-out" data-rv><p class="eyebrow"><b>${num()}</b>Outcome</p>${p.outcome ? `<p class="cp-big">${esc(p.outcome)}</p>` : ''}${p.learned ? `<p><strong>What I learned.</strong> ${esc(p.learned)}</p>` : ''}</section>` : ''}
    </div>
  </section>

  ${gallery ? `<section class="sec cp-gallery" aria-label="More screens"><p class="eyebrow" data-rv><b>${num()}</b>More screens</p><div class="cp-gal">${gallery}</div></section>` : ''}

  <nav class="sec cp-next" aria-label="Next project">
    <a href="../${next.slug}/"><span>Next project</span><strong class="display">${esc(next.title)}</strong></a>
  </nav>
</main>

<footer class="foot"><p>© 2026 Shubham Kumar</p><a class="link" href="../../#contact">Start a project</a></footer>
</body>
</html>
`;
}

/* writes projects/<slug>/index.html (generated, git-ignored) and returns the paths for Vite */
export function generateCasePages(root) {
  const all = loadProjects(root);
  return all.map((p, i) => {
    const dir = join(root, 'projects', p.slug);
    mkdirSync(dir, { recursive: true });
    const file = join(dir, 'index.html');
    writeFileSync(file, page(p, i, all, root));
    return file;
  });
}
