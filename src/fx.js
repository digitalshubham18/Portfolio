/* Interaction layer for SHUBHAM.OS: 3D tilt, staggered reveals, the skills universe
   and the terminal typing in Contact. Everything here is progressive: without JS the
   content is still on the page, and reduced motion gets static versions. */

/* ---------------- 3D tilt with a soft glare that follows the pointer ---------------- */
export function initTilt(els, { fine, reduced }) {
  if (!fine || reduced) return;
  els.forEach((el) => {
    let raf = 0, ev = null;
    const max = el.classList.contains('profile') ? 9 : 6;
    el.addEventListener('pointermove', (e) => {
      ev = e;
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const r = el.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width, y = (ev.clientY - r.top) / r.height;
        el.style.setProperty('--ry', ((x - 0.5) * max * 2).toFixed(2) + 'deg');
        el.style.setProperty('--rx', ((0.5 - y) * max * 2).toFixed(2) + 'deg');
        el.style.setProperty('--gx', (x * 100).toFixed(1) + '%');
        el.style.setProperty('--gy', (y * 100).toFixed(1) + '%');
        el.classList.add('is-tilting');
      });
    });
    el.addEventListener('pointerleave', () => { el.classList.remove('is-tilting'); el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg'); });
  });
}

/* ---------------- scroll reveals: cards rise out of depth, timeline steps slide in ---------------- */
export function initReveals(gsap, ScrollTrigger, reduced) {
  if (reduced) return;
  const cards = gsap.utils.toArray('[data-stagger] > *');
  gsap.set(cards, { autoAlpha: 0 });
  ScrollTrigger.batch(cards, {
    start: 'top 90%', once: true,
    onEnter: (b) => gsap.fromTo(b, { y: 70, rotateX: -14, autoAlpha: 0, filter: 'blur(10px)', transformPerspective: 900, transformOrigin: '50% 100%' },
      { y: 0, rotateX: 0, autoAlpha: 1, filter: 'blur(0px)', duration: 1.4, stagger: 0.11, ease: 'expo.out', clearProps: 'transform,filter' }),
  });
  const singles = gsap.utils.toArray('.profile, .uni-stage, .term, .figures');
  singles.forEach((el) => gsap.fromTo(el, { autoAlpha: 0, y: 60, scale: 0.96, filter: 'blur(12px)' }, {
    autoAlpha: 1, y: 0, scale: 1, filter: 'blur(0px)', duration: 1.6, ease: 'expo.out', clearProps: 'transform,filter',
    scrollTrigger: { trigger: el, start: 'top 88%', once: true },
  }));
  gsap.utils.toArray('.step').forEach((el) => gsap.fromTo(el, { autoAlpha: 0, x: 60, filter: 'blur(8px)' }, {
    autoAlpha: 1, x: 0, filter: 'blur(0px)', duration: 1.3, ease: 'expo.out', clearProps: 'transform,filter',
    scrollTrigger: { trigger: el, start: 'top 85%', once: true },
  }));
  gsap.utils.toArray('.eyebrow').forEach((el) => gsap.fromTo(el, { clipPath: 'inset(0 100% 0 0)' }, {
    clipPath: 'inset(0 0% 0 0)', duration: 1.4, ease: 'expo.inOut', clearProps: 'clipPath',
    scrollTrigger: { trigger: el, start: 'top 92%', once: true },
  }));
}

/* ---------------- hero: tech labels drift with the pointer (depth parallax) ---------------- */
export function initHeroParallax(gsap, fine, reduced) {
  const tech = document.querySelector('.hero-tech');
  if (!tech || !fine || reduced) return;
  const chips = [...tech.children];
  const qx = chips.map((c) => gsap.quickTo(c, 'x', { duration: 1.2, ease: 'power3' }));
  const qy = chips.map((c) => gsap.quickTo(c, 'y', { duration: 1.2, ease: 'power3' }));
  addEventListener('pointermove', (e) => {
    if (scrollY > innerHeight) return;
    const x = e.clientX / innerWidth - 0.5, y = e.clientY / innerHeight - 0.5;
    chips.forEach((_, i) => { const d = 14 + (i % 3) * 12; qx[i](-x * d); qy[i](-y * d); });
  }, { passive: true });
}

/* ---------------- skills universe ---------------- */
const COLORS = ['#38bdf8', '#a78bfa', '#22d3ee', '#818cf8', '#67e8f9', '#c084fc', '#60a5fa'];
const v3 = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  norm: (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
};

export function initUniverse({ reduced }) {
  const wrap = document.querySelector('.uni'), stage = document.getElementById('uni'), list = document.getElementById('toolset');
  if (!wrap || !stage || !list) return;
  const canvas = stage.querySelector('canvas'), ctx = canvas.getContext('2d');
  const groups = [...list.children];
  const G = groups.length, nodes = [];

  groups.forEach((g, gi) => {
    const c = COLORS[gi % COLORS.length];
    g.style.setProperty('--c', c);
    g.tabIndex = 0;
    const items = g.querySelector('dd').textContent.split(',').map((s) => s.trim()).filter(Boolean);
    const y = 1 - (2 * (gi + 0.5)) / G, r = Math.sqrt(1 - y * y), ph = gi * 2.39996;
    const dir = [Math.cos(ph) * r, y * 0.9, Math.sin(ph) * r];
    const up = Math.abs(dir[1]) > 0.85 ? [1, 0, 0] : [0, 1, 0];
    const t1 = v3.norm(v3.cross(up, dir)), t2 = v3.cross(dir, t1);
    items.forEach((name, k) => {
      const a = (k / items.length) * Math.PI * 2 + gi * 0.7, spread = 0.34 + (k % 2) * 0.14;
      const v = v3.norm(v3.add(dir, v3.add(v3.mul(t1, Math.cos(a) * spread), v3.mul(t2, Math.sin(a) * spread))));
      const el = document.createElement('span');
      el.className = 'uni-node'; el.textContent = name; el.style.setProperty('--c', c); el.dataset.g = gi;
      stage.append(el);
      nodes.push({ el, v, g: gi, c, w: 0, h: 0, x: 0, y: 0, z: 0 });
    });
  });

  let W = 0, H = 0, R = 0, dpr = 1;
  const measure = () => {
    const r = stage.getBoundingClientRect(); W = r.width; H = r.height; R = Math.min(W, H) * 0.38;
    dpr = Math.min(devicePixelRatio || 1, 2); canvas.width = W * dpr; canvas.height = H * dpr;
    nodes.forEach((n) => { n.w = n.el.offsetWidth; n.h = n.el.offsetHeight; });
    dirty = true;
  };

  let hot = -1, rotY = 0.6, rotX = -0.18, vel = 0, dirty = true, t = 0;
  const setHot = (g) => {
    if (g === hot) return;
    hot = g; dirty = true;
    wrap.classList.toggle('is-focus', g >= 0);
    nodes.forEach((n) => n.el.classList.toggle('is-hot', n.g === g));
    groups.forEach((el, i) => el.classList.toggle('is-hot', i === g));
  };
  groups.forEach((el, i) => {
    el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') setHot(i); });
    el.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') setHot(-1); });
    el.addEventListener('click', () => setHot(hot === i ? -1 : i));
    el.addEventListener('focus', () => setHot(i));
    el.addEventListener('blur', () => setHot(-1));
  });
  stage.addEventListener('pointerover', (e) => { const n = e.target.closest('.uni-node'); if (n && e.pointerType === 'mouse') setHot(+n.dataset.g); });
  stage.addEventListener('pointerout', (e) => { if (e.pointerType === 'mouse' && e.target.closest('.uni-node') && !e.relatedTarget?.closest?.('.uni-node')) setHot(-1); });

  /* drag to spin (horizontal), with inertia */
  let drag = null;
  stage.addEventListener('pointerdown', (e) => {
    const n = e.target.closest('.uni-node');
    if (n) { setHot(hot === +n.dataset.g && e.pointerType !== 'mouse' ? -1 : +n.dataset.g); }
    drag = { x: e.clientX, y: e.clientY, t: performance.now(), moved: false };
    stage.classList.add('is-drag');
  });
  addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y, now = performance.now();
    if (Math.abs(dx) > 2) drag.moved = true;
    rotY += dx * 0.008; rotX = Math.max(-0.7, Math.min(0.7, rotX + dy * 0.004));
    vel = (dx * 0.008) / Math.max(0.016, (now - drag.t) / 1000);
    drag.x = e.clientX; drag.y = e.clientY; drag.t = now; dirty = true;
  }, { passive: true });
  const end = () => { if (!drag) return; drag = null; stage.classList.remove('is-drag'); };
  addEventListener('pointerup', end); addEventListener('pointercancel', end);

  function draw(dt) {
    if (!reduced && !drag) { rotY += (0.12 + vel) * dt; vel *= Math.exp(-dt * 2.5); dirty = true; }
    t += dt;
    if (!dirty) return;
    dirty = false;
    const cx = W / 2, cy = H / 2, cY = Math.cos(rotY), sY = Math.sin(rotY), cX = Math.cos(rotX), sX = Math.sin(rotX);
    for (const n of nodes) {
      const [x0, y0, z0] = n.v;
      const x1 = x0 * cY + z0 * sY, z1 = -x0 * sY + z0 * cY;
      const y1 = y0 * cX - z1 * sX, z2 = y0 * sX + z1 * cX;
      const depth = (z2 + 1) / 2, s = 0.68 + depth * 0.5;
      n.x = cx + x1 * R * 1.08; n.y = cy + y1 * R; n.z = z2;
      n.el.style.transform = `translate3d(${(n.x - n.w / 2).toFixed(1)}px, ${(n.y - n.h / 2).toFixed(1)}px, 0) scale(${s.toFixed(3)})`;
      n.el.style.opacity = hot >= 0 && n.g !== hot ? '' : (0.3 + depth * 0.7).toFixed(2);
      n.el.style.zIndex = n.g === hot ? 60 : Math.round(depth * 40) + (z2 > 0 ? 10 : 0);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    /* orbit guides */
    ctx.lineWidth = 1;
    [[1.08, 0.32], [0.8, 0.9], [1.18, 0.62]].forEach(([k, sq], i) => {
      ctx.strokeStyle = `rgba(125, 211, 252, ${0.08 + i * 0.02})`;
      ctx.beginPath(); ctx.ellipse(cx, cy, R * k, R * k * sq, rotY * (i % 2 ? -0.3 : 0.3) + i, 0, Math.PI * 2); ctx.stroke();
    });
    /* constellations: nodes of a group are chained, the hot group also links to the core */
    for (let g = 0; g < G; g++) {
      const ns = nodes.filter((n) => n.g === g), on = g === hot;
      if (!ns.length) continue;
      ctx.strokeStyle = ns[0].c; ctx.globalAlpha = on ? 0.85 : hot >= 0 ? 0.05 : 0.18; ctx.lineWidth = on ? 1.4 : 1;
      ctx.beginPath(); ns.forEach((n, i) => (i ? ctx.lineTo(n.x, n.y) : ctx.moveTo(n.x, n.y))); if (ns.length > 2) ctx.closePath(); ctx.stroke();
      if (on) {
        ns.forEach((n, i) => {
          const gr = ctx.createLinearGradient(cx, cy, n.x, n.y);
          gr.addColorStop(0, 'rgba(226, 240, 255, 0.0)'); gr.addColorStop(1, n.c);
          ctx.strokeStyle = gr; ctx.globalAlpha = 0.7; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(n.x, n.y); ctx.stroke();
          const p = (t * 0.7 + i * 0.23) % 1;
          ctx.globalAlpha = 1; ctx.fillStyle = '#e0f2fe'; ctx.shadowColor = n.c; ctx.shadowBlur = 12;
          ctx.beginPath(); ctx.arc(cx + (n.x - cx) * p, cy + (n.y - cy) * p, 2.2, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
        });
        dirty = true;
      }
    }
    ctx.globalAlpha = 1;
  }

  let raf = 0, last = performance.now(), visible = false;
  const loop = (now) => { const dt = Math.min(0.05, (now - last) / 1000); last = now; draw(dt); raf = visible ? requestAnimationFrame(loop) : 0; };
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible && !raf) { last = performance.now(); raf = requestAnimationFrame(loop); }
  }, { rootMargin: '100px' }).observe(stage);
  new ResizeObserver(() => { measure(); if (!raf) draw(0); }).observe(stage);
  measure(); draw(0);
}

/* ---------------- contact terminal: commands type themselves, output follows ---------------- */
export function initTerminal({ reduced }) {
  const term = document.getElementById('term');
  if (!term || reduced) return;
  const cmds = [...term.querySelectorAll('[data-type]')], texts = cmds.map((c) => c.textContent);
  const outs = cmds.map((c) => c.closest('.term-cmd').nextElementSibling);
  term.classList.add('is-armed');
  cmds.forEach((c) => { c.textContent = ''; });
  const showAll = () => { cmds.forEach((c, i) => { c.textContent = texts[i]; c.classList.remove('is-typing'); }); outs.forEach((o) => o?.classList.add('is-shown')); };
  term.addEventListener('focusin', showAll, { once: true });
  const type = (el, text) => new Promise((res) => {
    el.classList.add('is-typing'); let i = 0;
    const step = () => { el.textContent = text.slice(0, ++i); if (i < text.length) setTimeout(step, 28 + Math.random() * 45); else { setTimeout(() => { el.classList.remove('is-typing'); res(); }, 260); } };
    step();
  });
  const io = new IntersectionObserver(async ([e]) => {
    if (!e.isIntersecting) return;
    io.disconnect();
    for (let i = 0; i < cmds.length; i++) {
      if (cmds[i].textContent === texts[i]) continue;
      await type(cmds[i], texts[i]);
      outs[i]?.classList.add('is-shown');
    }
  }, { threshold: 0.35 });
  io.observe(term);
}
