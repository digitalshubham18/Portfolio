import * as THREE from 'three';
import gsap from 'gsap';

const FRAG = /* glsl */ `
precision highp float;
uniform float uTime, uMix, uAspect;
uniform vec2 uMouse;
uniform int uModeA, uModeB;
uniform vec3 uBaseA, uLineA, uAccA, uBaseB, uLineB, uAccB;
uniform float uSeedA, uSeedB, uHover;
varying vec2 vUv;

float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + vec2(1., 1.)), f.x), f.y); }
float fbm(vec2 p){ float v = 0., a = .5; for (int i = 0; i < 5; i++){ v += a * vnoise(p); p = p * 2.02 + vec2(17.3, 9.1); a *= .5; } return v; }

// anti-aliased line at integer values of x, width in pixels
float ln(float x, float px){ float f = abs(fract(x + .5) - .5); float aa = fwidth(x); return 1. - smoothstep(aa * (px - .5), aa * (px + .5), f); }

// returns (line, glow, accent)
vec3 heritage(vec2 p, float t, float s){
  vec2 c = vec2(0., -1.25); vec2 q = p - c;
  float d = length(q) + (fbm(p * 1.7 + s) - .5) * .12;
  float rings = ln(d * 7. - t * .03, 1.2) * (.3 + .7 * exp(-d * .55));
  float ang = atan(q.x, q.y);
  float spokes = ln(ang * 11. / 3.14159, .9) * smoothstep(.2, .45, d) * smoothstep(2.3, 1.2, d) * .55;
  vec2 ap = p - vec2(0., -.2); float arch = length(vec2(ap.x, max(ap.y - .25, 0.))) ;
  float door = 1. - smoothstep(.0, fwidth(arch) * 1.5, abs(arch - .38)); door *= step(-.62, ap.y);
  float glow = exp(-d * 1.1) * .9 + exp(-length(ap) * 1.6) * .35;
  return vec3(max(rings, spokes), glow, door);
}
vec3 pulse(vec2 p, float t, float s){
  float lines = 0., glow = 0.;
  float aa = fwidth(p.y);
  for (int i = 0; i < 11; i++){
    float fi = float(i); float y0 = -.88 + fi * .176;
    float ph = p.x * .7 - t * .09 + fi * .19 + s;
    float beat = exp(-pow((fract(ph) - .5) * 7.5, 2.));
    float w = beat * sin(p.x * 34. + fi * 2.) * .15 + sin(p.x * 2. + fi * 1.7 + t * .1) * .018;
    float d = abs(p.y - y0 - w);
    lines += (1. - smoothstep(0., aa * 1.5, d)) * (.28 + .72 * beat);
    glow += beat * exp(-abs(p.y - y0) * 5.);
  }
  float cross = ln(p.x * 1.2 + .5, 1.) * .08;
  return vec3(min(lines, 1.) + cross, glow * .26, 0.);
}
vec3 topo(vec2 p, float t, float s){
  float h = fbm(p * 1.25 + s + vec2(t * .004, 0.));
  float lines = ln(h * 15., 1.1) * (.25 + .75 * smoothstep(.2, .7, h));
  float major = ln(h * 3., 1.8) * .5;
  float rp = p.y - (.34 * sin(p.x * 1.9 + s) + .12 * sin(p.x * 5.1 + s * 2.));
  float aa = fwidth(rp);
  float route = (1. - smoothstep(aa * 1.2, aa * 2.4, abs(rp))) * step(.5, fract(p.x * 9. - t * .12));
  float pin = 1. - smoothstep(.02, .035, length(p - vec2(.62, .34 * sin(.62 * 1.9 + s) + .12 * sin(.62 * 5.1 + s * 2.))));
  return vec3(max(lines, major), h * .9, max(route, pin));
}
vec3 bars(vec2 p, float t, float s){
  float cols = 24.; float u = (p.x + uAspect) / (2. * uAspect) * cols; float id = floor(u); float fx = fract(u);
  float h = .1 + .85 * vnoise(vec2(id * .31 + s, t * .05 + s));
  float top = -.9 + h * 1.6;
  float inBar = step(.16, fx) * step(fx, .84) * step(p.y, top) * step(-.9, p.y);
  float stripes = ln(p.y * 26., .9) * inBar;
  float cap = inBar * smoothstep(top - fwidth(p.y) * 2.5, top, p.y);
  float thr = 1. - smoothstep(0., fwidth(p.y) * 1.6, abs(p.y - (.12 + .06 * sin(t * .1))));
  thr *= step(.5, fract(p.x * 7.));
  float glow = inBar * (.25 + .75 * (p.y + .9) / 1.7) * .6;
  return vec3(max(stripes * .8, cap), glow, thr);
}
vec3 field(int mode, vec2 p, float t, float s){
  if (mode == 0) return heritage(p, t, s);
  if (mode == 1) return pulse(p, t, s);
  if (mode == 2) return topo(p, t, s);
  return bars(p, t, s);
}
vec3 shade(vec3 f, vec3 base, vec3 lc, vec3 ac){
  return base + ac * f.y * .3 + lc * f.x * (.4 + .6 * f.y + .25) + ac * f.z * .95;
}
void main(){
  vec2 p = (vUv - .5) * vec2(uAspect, 1.) * 2.;
  vec2 m = (uMouse - .5) * vec2(uAspect, 1.) * 2.;
  float md = length(p - m);
  vec2 q = p + normalize(p - m + 1e-4) * exp(-md * 3.5) * .05 * sin(md * 22. - uTime * 3.) * uHover;
  float t = uTime;
  vec3 a = shade(field(uModeA, q, t, uSeedA), uBaseA, uLineA, uAccA);
  vec3 col = a;
  if (uMix > .001){
    vec3 b = shade(field(uModeB, q, t, uSeedB), uBaseB, uLineB, uAccB);
    float n = fbm(q * 2.2 + 3.1);
    float edge = uMix * 1.55 - .28 + (n - .5) * .55;
    float k = smoothstep(0., .16, edge);
    float rim = smoothstep(0., .04, edge) * (1. - smoothstep(.04, .2, edge));
    col = mix(a, b, k) + mix(uLineA, uLineB, k) * rim * .9;
  }
  vec3 lc = mix(uLineA, uLineB, uMix);
  col += lc * exp(-md * 2.6) * .14 * uHover;
  col *= 1. - .5 * dot(vUv - .5, vUv - .5) * 2.2;
  col += (hash(vUv * 1200. + fract(uTime) * 71.) - .5) * .035;
  gl_FragColor = vec4(col, 1.);
}`;

const col = (hex) => new THREE.Color().setHex(parseInt(hex.replace('#', ''), 16), THREE.LinearSRGBColorSpace);

export function createPlates() {
  const gl = document.createElement('canvas');
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas: gl, antialias: false, alpha: false }); } catch { return null; }
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const scn = new THREE.Scene();
  const u = {
    uTime: { value: 0 }, uMix: { value: 0 }, uAspect: { value: 1 }, uMouse: { value: new THREE.Vector2(0.5, 0.5) }, uHover: { value: 0 },
    uModeA: { value: 0 }, uModeB: { value: 0 },
    uBaseA: { value: new THREE.Color() }, uLineA: { value: new THREE.Color() }, uAccA: { value: new THREE.Color() },
    uBaseB: { value: new THREE.Color() }, uLineB: { value: new THREE.Color() }, uAccB: { value: new THREE.Color() },
    uSeedA: { value: 0 }, uSeedB: { value: 0 },
  };
  scn.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: u, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: FRAG })));

  const plates = [];
  const io = new IntersectionObserver((es) => es.forEach((e) => { const p = plates.find((x) => x.canvas === e.target); if (p) p.visible = e.isIntersecting; }), { rootMargin: '80px' });

  function add(canvas, items, { hoverEl, still = false } = {}) {
    const ctx = canvas.getContext('2d');
    const plate = {
      canvas, ctx, items, index: 0, visible: false, mouse: new THREE.Vector2(0.5, 0.5), mouseT: new THREE.Vector2(0.5, 0.5), hover: 0, hoverT: 0, tl: null, still, t0: Math.random() * 30,
      mixV: 0, from: items[0], to: items[0],
      go(i) {
        if (i === plate.index || !items[i]) return;
        if (plate.tl) { plate.tl.kill(); plate.from = plate.to; plate.mixV = 0; }
        plate.index = i; plate.to = items[i];
        const o = { v: 0 };
        plate.tl = gsap.to(o, { v: 1, duration: 1.25, ease: 'power3.inOut', onUpdate: () => { plate.mixV = o.v; }, onComplete: () => { plate.from = plate.to; plate.mixV = 0; plate.tl = null; } });
      },
    };
    if (hoverEl) {
      hoverEl.addEventListener('pointermove', (e) => { const r = canvas.getBoundingClientRect(); plate.mouseT.set((e.clientX - r.left) / r.width, 1 - (e.clientY - r.top) / r.height); plate.hoverT = 1; });
      hoverEl.addEventListener('pointerleave', () => { plate.hoverT = 0; });
    }
    plates.push(plate); io.observe(canvas);
    return plate;
  }

  const setSide = (side, cfg) => {
    u['uMode' + side].value = cfg.mode; u['uBase' + side].value.copy(cfg.base); u['uLine' + side].value.copy(cfg.line); u['uAcc' + side].value.copy(cfg.acc); u['uSeed' + side].value = cfg.seed;
  };

  let last = performance.now(), time = 0;
  function draw(now) {
    requestAnimationFrame(draw);
    const dt = Math.min(0.05, (now - last) / 1000); last = now; time += dt;
    for (const p of plates) {
      if (!p.visible) continue;
      const w = Math.max(2, Math.round(p.canvas.clientWidth * Math.min(devicePixelRatio || 1, 1.5)));
      const h = Math.max(2, Math.round(p.canvas.clientHeight * Math.min(devicePixelRatio || 1, 1.5)));
      if (p.canvas.width !== w || p.canvas.height !== h) { p.canvas.width = w; p.canvas.height = h; }
      if (renderer.domElement.width !== w || renderer.domElement.height !== h) renderer.setSize(w, h, false);
      p.mouse.lerp(p.mouseT, 1 - Math.exp(-dt * 8)); p.hover += (p.hoverT - p.hover) * (1 - Math.exp(-dt * 5));
      u.uTime.value = p.still ? p.t0 : time + p.t0; u.uAspect.value = w / h; u.uMix.value = p.mixV; u.uMouse.value.copy(p.mouse); u.uHover.value = p.hover;
      setSide('A', p.from); setSide('B', p.to);
      renderer.render(scn, cam);
      p.ctx.drawImage(renderer.domElement, 0, 0, w, h);
    }
  }
  requestAnimationFrame(draw);

  const remove = (p) => { const i = plates.indexOf(p); if (i > -1) { plates.splice(i, 1); io.unobserve(p.canvas); p.tl?.kill(); } };
  const fromEl = (el) => ({ mode: +el.dataset.mode, base: col(el.dataset.base), line: col(el.dataset.line), acc: col(el.dataset.acc), seed: +el.dataset.seed });
  return { add, remove, fromEl };
}
