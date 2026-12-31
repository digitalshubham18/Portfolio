import '@fontsource-variable/space-grotesk/index.css';
import '@fontsource-variable/jetbrains-mono/index.css';
import '@fontsource-variable/inter-tight/index.css';
import './style.css';

import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';
import { initTilt, initReveals, initHeroParallax, initUniverse, initTerminal } from './fx.js';

gsap.registerPlugin(ScrollTrigger, SplitText);

/* project screenshots: drop files named after the slugs in src/assets/projects/ */
const SHOT_URLS = import.meta.glob('./assets/projects/*.{webp,png,jpg,jpeg}', { eager: true, query: '?url', import: 'default' });
const shotUrl = (slug) => Object.entries(SHOT_URLS).find(([k]) => new RegExp('/' + slug + '\\.[a-z]+$').test(k))?.[1] || null;
function makeShot(slug, title) {
  const url = shotUrl(slug);
  if (!url) return null;
  const f = document.createElement('figure');
  f.className = 'plate-shot';
  f.innerHTML = '<div class="shot-bar"><i></i><i></i><i></i></div>';
  const img = new Image();
  img.src = url; img.alt = 'Screenshot of ' + title; img.loading = 'lazy'; img.decoding = 'async';
  f.append(img);
  return f;
}

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const html = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

if (fine && !reduced) html.classList.add('fine');
history.scrollRestoration = 'manual';

/* ---------------- smooth scroll ---------------- */
let lenis = null;
if (!reduced) {
  lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 0.95, autoRaf: false });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}
const goTo = (target, opts = {}) => {
  if (lenis) lenis.scrollTo(target, { duration: 1.8, easing: (t) => 1 - Math.pow(1 - t, 4), ...opts });
  else if (typeof target === 'number') scrollTo({ top: target });
  else (target || document.body).scrollIntoView();
};

/* ---------------- WebGL (three.js is code-split and loaded after first paint) ---------------- */
let sceneApi = null, plates = null;
const gfx = Promise.all([import('./scene.js')]).catch((err) => { console.warn('3D chunk failed to load', err); return null; });
async function startGraphics() {
  const mods = await gfx;
  if (!mods) { $('#gl')?.remove(); return; }
  try { sceneApi = mods[0].createScene($('#gl'), { reduced }); html.classList.add('gl'); }
  catch (err) { console.warn('WebGL scene unavailable, using static background.', err); $('#gl')?.remove(); }
}

function updateAnchors() {
  if (!sceneApi) return;
  sceneApi.setAnchors($$('main > section[data-tone]').map((s) => ({ key: s.dataset.tone, y: s.getBoundingClientRect().top + scrollY })));
}
ScrollTrigger.addEventListener('refresh', updateAnchors);

/* ---------------- analytics events (only fire if Plausible/GoatCounter is configured) ---------------- */
const track = (name) => { try { window.plausible?.(name); window.goatcounter?.count?.({ path: name, title: name, event: true }); } catch { /* ignore */ } };
document.addEventListener('click', (e) => {
  const a = e.target.closest('a');
  if (!a) return;
  if (a.matches('[data-cv]')) track('CV download');
  else if (a.matches('[data-live]')) track('Live demo');
  else if (a.getAttribute('href')?.startsWith('projects/')) track('Case study');
  else if (a.href?.startsWith('mailto:')) track('Email click');
});

/* ---------------- menu ---------------- */
const menu = $('#menu'), menuBtn = $('.menu-btn');
let menuOpen = false;
function setMenu(open) {
  if (open === menuOpen) return;
  menuOpen = open;
  menuBtn.setAttribute('aria-expanded', open);
  $('.menu-label').textContent = open ? 'Close' : 'Menu';
  gsap.killTweensOf([menu, '.menu-links a', '.menu-side > *']);
  if (open) {
    menu.classList.add('is-open'); menu.removeAttribute('inert'); lenis?.stop();
    gsap.to(menu, { clipPath: 'inset(0 0 0% 0)', duration: reduced ? 0 : 0.9, ease: 'expo.inOut' });
    if (!reduced) {
      gsap.fromTo('.menu-links a', { yPercent: 115 }, { yPercent: 0, duration: 1.1, stagger: 0.05, ease: 'expo.out', delay: 0.3 });
      gsap.fromTo('.menu-side > *', { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.8, stagger: 0.06, ease: 'expo.out', delay: 0.6 });
    }
  } else {
    menu.setAttribute('inert', ''); lenis?.start();
    gsap.to(menu, { clipPath: 'inset(0 0 100% 0)', duration: reduced ? 0 : 0.7, ease: 'expo.inOut', onComplete: () => menu.classList.remove('is-open') });
  }
}
menuBtn.addEventListener('click', () => setMenu(!menuOpen));
addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });

document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (!a) return;
  const id = a.getAttribute('href');
  if (id.length < 2 && id !== '#top') return;
  e.preventDefault();
  const el = id === '#top' ? null : $(id);
  const wasOpen = menuOpen;
  setMenu(false);
  gsap.delayedCall(wasOpen ? 0.45 : 0, () => goTo(el || 0));
});

/* ---------------- page-wide glow that follows the pointer ---------------- */
if (fine) {
  const spot = $('.spot');
  let raf = 0, px = 0, py = 0;
  addEventListener('pointermove', (e) => {
    px = e.clientX; py = e.clientY;
    if (raf) return;
    raf = requestAnimationFrame(() => { raf = 0; spot.style.setProperty('--sx', px + 'px'); spot.style.setProperty('--sy', py + 'px'); spot.classList.add('is-on'); });
  }, { passive: true });
}

/* ---------------- cursor + magnetic ---------------- */
if (fine && !reduced) {
  const cur = $('.cursor'), dot = $('.cursor-dot'), ring = $('.cursor-ring'), label = $('b', ring);
  gsap.set([dot, ring], { x: -100, y: -100 });
  const dx = gsap.quickTo(dot, 'x', { duration: 0.08 }), dy = gsap.quickTo(dot, 'y', { duration: 0.08 });
  const rx = gsap.quickTo(ring, 'x', { duration: 0.55, ease: 'power3' }), ry = gsap.quickTo(ring, 'y', { duration: 0.55, ease: 'power3' });
  addEventListener('pointermove', (e) => {
    dx(e.clientX); dy(e.clientY); rx(e.clientX); ry(e.clientY);
    const t = e.target.closest?.('[data-cursor], a, button, input, textarea');
    const l = t?.dataset?.cursor;
    cur.classList.toggle('is-label', !!l);
    cur.classList.toggle('is-link', !!t && !l);
    if (l) label.textContent = l;
  }, { passive: true });

  $$('[data-magnet]').forEach((el) => {
    const mx = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'power3' }), my = gsap.quickTo(el, 'y', { duration: 0.6, ease: 'power3' });
    el.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(); mx((e.clientX - r.left - r.width / 2) * 0.28); my((e.clientY - r.top - r.height / 2) * 0.4); });
    el.addEventListener('pointerleave', () => { mx(0); my(0); });
  });
}

/* ---------------- marquee ---------------- */
{
  const words = ['React', 'Next.js', 'TypeScript', 'Node.js', 'AI', 'MongoDB', 'PostgreSQL', 'Python', 'Java', 'Socket.IO'];
  const track = $('#marquee');
  const set = words.map((w) => `<span>${w}</span>`).join('');
  track.innerHTML = set + set;
  if (!reduced) {
    let x = 0;
    gsap.ticker.add((_, dt) => {
      const half = track.scrollWidth / 2;
      if (!half) return;
      const v = lenis ? lenis.velocity : 0;
      x -= (40 + Math.abs(v) * 14) * (dt / 1000) * (v < -0.1 ? -1 : 1);
      x = ((x % half) - half) % half;
      track.style.transform = `translate3d(${x}px,0,0)`;
    });
  }
}

/* ---------------- SHUBHAM.OS interaction layer ---------------- */
initTilt($$('[data-tilt]'), { fine, reduced });
initHeroParallax(gsap, fine, reduced);
initUniverse({ reduced });
initTerminal({ reduced });

/* ---------------- contact form ----------------
   If VITE_FORM_ENDPOINT is set (e.g. a Formspree URL) the form posts there.
   Otherwise it opens a pre-filled email, so it works on any host and locally. */
{
  const form = $('#form'), out = $('#out'), btn = $('button[type="submit"]', form);
  const mailLink = (d, text) => {
    const a = document.createElement('a');
    a.className = 'link'; a.textContent = text;
    a.href = `mailto:shubraj2323@gmail.com?subject=${encodeURIComponent('Portfolio message from ' + d.get('name'))}&body=${encodeURIComponent(d.get('message') + '\n\nReply to: ' + d.get('email'))}`;
    return a;
  };
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!form.checkValidity()) { form.reportValidity(); return; }
    const d = new FormData(form);
    btn.disabled = true; btn.textContent = 'Sending…'; out.textContent = '';
    try {
      if (d.get('bot-field')) return;
      const endpoint = import.meta.env.VITE_FORM_ENDPOINT;
      if (endpoint) {
        const r = await fetch(endpoint, { method: 'POST', headers: { Accept: 'application/json' }, body: d });
        if (!r.ok) throw new Error(r.status);
        out.textContent = 'Thank you, your message is on its way. I’ll reply soon.';
        track('Contact sent');
        form.reset();
      } else {
        window.location.href = mailLink(d, '').href;
        out.textContent = 'Opening your email app with the message ready to send.';
        track('Contact sent');
      }
    } catch {
      out.replaceChildren('That didn’t go through. ', mailLink(d, 'Send it by email instead'));
    } finally { btn.disabled = false; btn.textContent = 'Send message'; }
  });
}

/* ---------------- page-wide scroll behaviour ---------------- */
function initScroll() {
  /* progress + current section label */
  gsap.to('.progress', { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: 0.2 } });
  const now = $('#now');
  const labels = { top: 'Home', about: 'About', work: 'Work', skills: 'Skills', journey: 'Journey', achievements: 'Achievements', contact: 'Contact' };
  let shown = 'Home';
  $$('main > section[id]').forEach((s) => {
    ScrollTrigger.create({
      trigger: s, start: 'top 55%', end: 'bottom 55%',
      onToggle: (self) => {
        if (self.isActive) $$('.rail a').forEach((r) => r.classList.toggle('is-on', r.hash === '#' + s.id));
        const next = labels[s.id];
        if (!self.isActive || !next || next === shown) return;
        shown = next;
        if (reduced) { now.textContent = next; return; }
        gsap.killTweensOf(now);
        gsap.to(now, { yPercent: -110, duration: 0.3, ease: 'power2.in', onComplete: () => { now.textContent = next; gsap.fromTo(now, { yPercent: 110 }, { yPercent: 0, duration: 0.7, ease: 'expo.out' }); } });
      },
    });
  });

  if (reduced) return;

  /* hero drifts away as you leave it */
  gsap.to('#h1', { yPercent: -14, ease: 'none', scrollTrigger: { trigger: '#top', start: 'top top', end: 'bottom top', scrub: true } });
  gsap.to('.hero-foot', { yPercent: -30, autoAlpha: 0, ease: 'none', scrollTrigger: { trigger: '#top', start: '20% top', end: '75% top', scrub: true } });

  /* headings rise out of masks */
  $$('[data-split]').forEach((el) => {
    SplitText.create(el, {
      type: 'lines', mask: 'lines', linesClass: 'ln', maskClass: 'mk', autoSplit: true,
      onSplit(self) {
        gsap.set(self.lines, { yPercent: 118 });
        return gsap.to(self.lines, { yPercent: 0, duration: 1.4, ease: 'expo.out', stagger: 0.09, scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
      },
    });
  });

  /* about statement lights up word by word */
  const st = SplitText.create('#statement', { type: 'words', wordsClass: 'wd' });
  gsap.fromTo(st.words, { opacity: 0.45 }, { opacity: 1, ease: 'none', stagger: 0.12, scrollTrigger: { trigger: '#statement', start: 'top 80%', end: 'bottom 50%', scrub: true } });

  /* figures */
  $$('[data-n]').forEach((el) => {
    const end = +el.dataset.n, o = { v: 0 };
    ScrollTrigger.create({ trigger: el, start: 'top 92%', once: true, onEnter: () => gsap.fromTo(o, { v: 0 }, { v: end, duration: 2.2, ease: 'expo.out', onUpdate: () => { el.textContent = Math.round(o.v); } }) });
  });

  /* hairlines draw in */
  ScrollTrigger.batch('.row-item', {
    start: 'top 94%', once: true,
    onEnter: (items) => gsap.fromTo(items, { '--in': 0 }, { '--in': 1, duration: 1.6, ease: 'expo.out', stagger: 0.08 }),
  });
  gsap.set('.row-item', { '--in': 0 });

  /* journey line + nodes */
  gsap.to('#steps', { '--p': 1, ease: 'none', scrollTrigger: { trigger: '#steps', start: 'top 62%', end: 'bottom 62%', scrub: true } });
  $$('.step').forEach((s) => ScrollTrigger.create({ trigger: s, start: 'top 62%', toggleClass: { targets: s, className: 'is-on' } }));
}

/* ---------------- work: pinned stage on desktop, stacked plates elsewhere ---------------- */
function initWork() {
  const work = $('#work'), cases = $$('.case', work), n = cases.length;
  const mm = gsap.matchMedia();
  const items = cases.map((c) => (plates ? plates.fromEl(c) : null));
  const fallbackBg = () => {};   /* projects show only their screenshot, no artwork behind it */

  mm.add('(min-width: 901px) and (prefers-reduced-motion: no-preference)', () => {
    work.classList.add('is-pinned');
    const link = $('#plate-link'), count = $('#plate-n'), buttons = $$('#windex button');
    const plate = plates ? plates.add($('#plate-main'), items, { hoverEl: link }) : null;
    if (!plates) fallbackBg(link, cases[0]);
    gsap.set(cases, { autoAlpha: 0 });
    gsap.set(cases[0], { autoAlpha: 1 });
    let active = -1;

    /* real screenshots float above the generative plate, if any were supplied */
    const shotEls = cases.map((c) => { const t = $('.case-title', c); const el = makeShot(t.dataset.shot, t.textContent); if (el) link.append(el); return el; });
    const tilt = (e) => { const r = link.getBoundingClientRect(); link.style.setProperty('--mx', ((e.clientX - r.left) / r.width - 0.5) * 2); link.style.setProperty('--my', ((e.clientY - r.top) / r.height - 0.5) * 2); };
    if (shotEls.some(Boolean)) link.addEventListener('pointermove', tilt);

    const point = (i) => {
      const a = $('a[data-live]', cases[i]) || $('a[href^="projects/"]', cases[i]) || $('a', cases[i]);
      link.href = a.href; link.target = a.target || '_self'; $('#plate-sr').textContent = 'Open ' + $('.case-title', cases[i]).textContent;
    };
    const setActive = (i) => {
      if (i === active) return;
      const prev = cases[active], next = cases[i], first = active < 0;
      active = i;
      count.textContent = i + 1;
      buttons.forEach((b, j) => b.classList.toggle('is-on', j === i));
      point(i); plate?.go(i);
      shotEls.forEach((el, j) => el?.classList.toggle('is-on', j === i));
      if (first) return;
      gsap.killTweensOf([...prev.children, ...next.children]);
      gsap.to(prev.children, { y: -16, autoAlpha: 0, duration: 0.35, stagger: 0.02, ease: 'power2.in', onComplete: () => gsap.set(prev, { autoAlpha: 0 }) });
      gsap.set(next, { autoAlpha: 1 });
      gsap.fromTo(next.children, { y: 28, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 1, stagger: 0.07, ease: 'expo.out', delay: 0.32 });
    };
    setActive(0);

    const st = ScrollTrigger.create({
      trigger: '#stage', start: 'top top', end: () => '+=' + Math.round(n * innerHeight * 0.8), pin: true, anticipatePin: 1, invalidateOnRefresh: true,
      onUpdate: (self) => {
        const p = self.progress;
        setActive(Math.min(n - 1, Math.floor(p * n)));
        buttons.forEach((b, j) => b.style.setProperty('--p', clamp(p * n - j)));
      },
    });
    const onClick = (e) => { const b = e.target.closest('button[data-i]'); if (!b) return; const i = +b.dataset.i; goTo(st.start + ((i + 0.5) / n) * (st.end - st.start)); };
    $('#windex').addEventListener('click', onClick);

    return () => {
      $('#windex').removeEventListener('click', onClick);
      work.classList.remove('is-pinned'); gsap.set(cases, { clearProps: 'all' }); gsap.set($$('.case > *', work), { clearProps: 'all' });
      if (plate) plates.remove(plate);
      shotEls.forEach((el) => el?.remove()); link.removeEventListener('pointermove', tilt);
      st.kill();
    };
  });

  mm.add('(max-width: 900px), (prefers-reduced-motion: reduce)', () => {
    const made = [];
    cases.forEach((c, i) => {
      const wrap = document.createElement('div'); wrap.className = 'plate-wrap';
      const cv = document.createElement('canvas'); wrap.append(cv); c.prepend(wrap);
      { const t = $('.case-title', c), s = makeShot(t.dataset.shot, t.textContent); if (s) { s.classList.add('is-on'); wrap.append(s); } }
      if (plates) made.push({ wrap, plate: plates.add(cv, [items[i]], { hoverEl: wrap, still: reduced }) });
      else { fallbackBg(wrap, c); made.push({ wrap }); }
      if (!reduced) gsap.from(wrap, { clipPath: 'inset(100% 0 0 0)', duration: 1.3, ease: 'expo.out', scrollTrigger: { trigger: wrap, start: 'top 88%', once: true } });
    });
    return () => made.forEach(({ wrap, plate }) => { if (plate) plates.remove(plate); wrap.remove(); });
  });
}

/* ---------------- intro ---------------- */
/* letters flicker through random glyphs before settling on the new word */
function scramble(el, text) {
  const glyphs = '!<>-_/[]{}=+*^?#ABCDEFXYZ01';
  const o = { p: 0 };
  gsap.to(o, { p: 1, duration: 0.7, ease: 'none', onUpdate: () => {
    const n = Math.floor(o.p * text.length);
    el.textContent = text.slice(0, n) + Array.from(text.slice(n), (c) => (c === ' ' ? ' ' : glyphs[(Math.random() * glyphs.length) | 0])).join('');
  }, onComplete: () => { el.textContent = text; } });
}

/* warp-speed starfield behind the intro ring; `speed` is tweened from 0 to 1 (and 5 at the jump) */
function startWarp(canvas) {
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(devicePixelRatio || 1, 1.5);
  let w = 0, h = 0, raf = 0;
  const size = () => { w = canvas.clientWidth; h = canvas.clientHeight; canvas.width = w * dpr; canvas.height = h * dpr; };
  size(); addEventListener('resize', size);
  const N = innerWidth < 700 ? 260 : 520;
  const stars = Array.from({ length: N }, () => ({ x: (Math.random() - 0.5) * 2, y: (Math.random() - 0.5) * 2, z: Math.random(), t: Math.random() > 0.8 }));
  const api = { speed: 0, stop() { cancelAnimationFrame(raf); removeEventListener('resize', size); } };
  let last = performance.now();
  const tick = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = 'rgba(3, 6, 18, 0.32)'; ctx.fillRect(0, 0, w, h);
    const cx = w / 2, cy = h / 2, f = Math.max(w, h) * 0.5, v = 0.06 + api.speed * 0.9;
    ctx.lineCap = 'round';
    for (const s of stars) {
      const pz = s.z; s.z -= v * dt;
      if (s.z <= 0.02) { s.x = (Math.random() - 0.5) * 2; s.y = (Math.random() - 0.5) * 2; s.z = 1; continue; }
      const x1 = cx + (s.x / pz) * f * 0.5, y1 = cy + (s.y / pz) * f * 0.5;
      const x2 = cx + (s.x / s.z) * f * 0.5, y2 = cy + (s.y / s.z) * f * 0.5;
      const a = Math.min(1, (1 - s.z) * 1.4);
      ctx.strokeStyle = s.t ? `rgba(167, 139, 250, ${a})` : `rgba(${90 + ((s.z * 80) | 0)}, ${190 + ((s.z * 40) | 0)}, 255, ${a})`;
      ctx.lineWidth = (1 - s.z) * 2.2 + 0.3;
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    }
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
  return api;
}

async function boot() {
  const loader = $('.loader'), bar = $('.loader-bar'), skipBtn = $('.loader-skip');
  const done = () => { html.classList.add('ready'); loader?.remove(); };

  /* SHUBHAM.OS boots once per browser session (sessionStorage). Coming back with
     the Back button, from a case study (#hash) or after a reload opens the page straight away. */
  const nav = performance.getEntriesByType?.('navigation')?.[0]?.type;
  const store = (() => { try { return sessionStorage; } catch { return null; } })();
  const seen = !!location.hash || nav === 'back_forward' || store?.getItem('osBooted') === '1';
  try { store?.setItem('osBooted', '1'); } catch { /* private mode */ }

  /* remember where the visitor was, so Back returns to the same spot */
  addEventListener('pagehide', () => { try { sessionStorage.setItem('scrollY', String(scrollY)); } catch { /* ignore */ } });
  const savedY = nav === 'back_forward' ? +(sessionStorage.getItem('scrollY') || 0) : 0;

  if (seen && !reduced) { loader?.remove(); html.classList.add('ready'); }

  const letters = $$('.ld-name i'), arc = $('.ld-arc'), count = $('.ld-count b'), role = $('.ld-role span'), prog = $('.ld-prog'), log = $('.ld-log');
  const fx = ['.ld-hello', '.ld-role', '.ld-prog', '.ld-count'];
  /* boot log: each line appears once progress passes its threshold */
  const BOOT = [
    [0.04, 'BOOT', 'SHUBHAM.OS kernel 2.6 loaded'],
    [0.16, 'OK', 'Initialising neural core'],
    [0.32, 'OK', 'Mounting knowledge graph: React · Next.js · Node.js'],
    [0.5, 'OK', 'Linking AI modules and model APIs'],
    [0.66, 'OK', 'Compiling 5 projects · 3 internships · 7 certifications'],
    [0.82, 'OK', 'Calibrating holographic display'],
    [0.97, 'READY', 'System online. Welcome.'],
  ];
  let logged = 0;
  const setP = (p) => {
    count.textContent = Math.round(p * 100); arc.style.strokeDashoffset = String(1 - p); bar.style.transform = `scaleX(${p})`; prog?.style.setProperty('--p', p);
    while (log && logged < BOOT.length && p >= BOOT[logged][0]) {
      const [, tag, msg] = BOOT[logged++], li = document.createElement('li'), b = document.createElement('b');
      b.textContent = '[' + tag + ']'; li.append(b, msg); log.append(li);
      requestAnimationFrame(() => li.classList.add('is-in'));
    }
  };

  /* the name starts animating right away, while fonts and three.js finish loading */
  let tl = null, warp = null;
  if (!reduced && !seen) {
    warp = startWarp($('.ld-warp'));
    const o = { p: 0 };
    tl = gsap.timeline();
    tl.fromTo('.ld-ring', { scale: 0.55, autoAlpha: 0, rotate: -120 }, { scale: 1, autoAlpha: 1, rotate: 0, duration: 1.6, ease: 'expo.out' }, 0)
      .fromTo('.ld-orbit', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.6 }, 0.6)
      .fromTo('.ld-hello', { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.8, ease: 'expo.out' }, 0.25)
      .fromTo(letters, { yPercent: 70, autoAlpha: 0, filter: 'blur(14px)', scale: 1.3 }, { yPercent: 0, autoAlpha: 1, filter: 'blur(0px)', scale: 1, duration: 1.2, stagger: 0.05, ease: 'expo.out' }, 0.35)
      .fromTo(fx.slice(1), { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.8, stagger: 0.08, ease: 'expo.out' }, 0.9)
      .to(o, { p: 1, duration: 2.8, ease: 'power2.inOut', onUpdate: () => setP(o.p) }, 0.3);
    ['Loading neural modules', 'AI full-stack engineer'].forEach((text, k) => tl.add(() => scramble(role, text), 1.3 + k * 0.95));
    tl.to(warp, { speed: 1, duration: 2.8, ease: 'power2.in' }, 0.3);
    tl.to(letters, { textShadow: '0 0 30px rgba(140,215,255,0.9)', duration: 0.25, stagger: 0.02, yoyo: true, repeat: 1 }, 2.85);
    tl.fromTo('.ld-log', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.4 }, 0.1);

    /* skip: button, Escape or Enter jumps straight to the opening */
    const skip = () => tl.progress(1);
    skipBtn.addEventListener('click', skip);
    tl.eventCallback('onComplete', () => removeEventListener('keydown', onKey));
    const onKey = (e) => { if (e.key === 'Escape' || e.key === 'Enter') skip(); };
    addEventListener('keydown', onKey);
    skipBtn.focus({ preventScroll: true });
  } else if (count) { setP(1); }

  await document.fonts.ready.catch(() => {});
  await startGraphics();

  /* set up everything while the loader still covers the page */
  initWork();   /* pins first, so later triggers measure the spacer */
  initScroll();
  initReveals(gsap, ScrollTrigger, reduced);
  const rows = $$('.hero .rw'), ins = $$('.hero [data-in]');
  if (!reduced) {
    gsap.set(rows, { yPercent: 118 });
    gsap.set(ins, { autoAlpha: 0, y: 22 });
    gsap.set('.bar > *', { autoAlpha: 0, y: -14 });
  }
  ScrollTrigger.refresh();
  if (reduced) { done(); updateAnchors(); sceneApi?.renderNow(); addEventListener("load", () => { updateAnchors(); sceneApi?.renderNow(); }); return; }

  /* returning visitor: no intro, just bring the page in */
  if (seen) {
    if (sceneApi) gsap.to(sceneApi.state, { fade: 0, duration: 0.6, ease: 'power2.out' }), gsap.set(sceneApi.state, { intro: 1 });
    gsap.to(rows, { yPercent: 0, duration: 1.2, stagger: 0.08, ease: 'expo.out' });
    gsap.to(ins, { autoAlpha: 1, y: 0, duration: 1, stagger: 0.06, ease: 'expo.out' });
    gsap.to('.bar > *', { autoAlpha: 1, y: 0, duration: 0.9, stagger: 0.05, ease: 'expo.out' });
    if (location.hash.length > 1) { let t = null; try { t = $(location.hash); } catch { /* not a selector */ } if (t) goTo(t, { immediate: true }); }
    else if (savedY > 0) { ScrollTrigger.refresh(); goTo(savedY, { immediate: true }); if (!lenis) scrollTo(0, savedY); }
    return;
  }
  if (tl) await tl.then();

  /* open: a glowing portal tears through the intro and reveals the galaxy */
  const portal = $('.ld-portal'), hole = { r: 0 }, R = Math.hypot(innerWidth, innerHeight) / 2 + 80;
  const open = gsap.timeline({ onComplete: () => ScrollTrigger.refresh() });
  if (location.search.includes('dpr=')) window.__open = open;   /* debug only */
  if (warp) open.to(warp, { speed: 5, duration: 0.6, ease: 'power3.in' }, 0);
  open.fromTo('.ld-flash', { autoAlpha: 0, scale: 0.4 }, { autoAlpha: 1, scale: 1.4, duration: 0.45, ease: 'power2.out', yoyo: true, repeat: 1 }, 0.25)
    .to([...fx, skipBtn, bar, '.ld-orbit', '.ld-log'], { autoAlpha: 0, duration: 0.35, ease: 'power2.in' }, 0)
    .to(letters, { yPercent: -90, autoAlpha: 0, filter: 'blur(10px)', duration: 0.6, stagger: 0.025, ease: 'power3.in' }, 0)
    .to('.ld-ring', { scale: 2.6, autoAlpha: 0, duration: 1.2, ease: 'expo.in' }, 0.05)
    .to(hole, { r: R, duration: 1.4, ease: 'expo.inOut', onUpdate: () => { loader.style.setProperty('--hole', hole.r + 'px'); portal.style.width = portal.style.height = hole.r * 2 + 'px'; } }, 0.4)
    .add(() => html.classList.add('ready'), 0.55);
  if (sceneApi) {
    open.to(sceneApi.state, { fade: 0, duration: 0.9, ease: 'power2.out' }, 0.45)
      .to(sceneApi.state, { intro: 1, duration: 3.4, ease: 'none' }, 0.45);
  }
  open.to(rows, { yPercent: 0, duration: 1.7, stagger: 0.13, ease: 'expo.out' }, 0.95)
    .to(ins, { autoAlpha: 1, y: 0, duration: 1.3, stagger: 0.1, ease: 'expo.out' }, 1.1)
    .to('.bar > *', { autoAlpha: 1, y: 0, duration: 1.2, stagger: 0.08, ease: 'expo.out' }, 1.1)
    .add(() => { warp?.stop(); loader.remove(); }, 1.9);

  /* arriving from a case study (#work, #contact): land on the section */
  if (location.hash.length > 1) { let t = null; try { t = $(location.hash); } catch { /* not a selector */ } if (t) goTo(t, { immediate: true }); }
}

boot().catch((err) => { console.error(err); html.classList.add('ready'); $('.loader')?.remove(); sceneApi && (sceneApi.state.fade = 0, sceneApi.state.intro = 1); });
addEventListener('load', () => ScrollTrigger.refresh());
