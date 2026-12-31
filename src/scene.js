import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

/* ------------------------------------------------------------------ */
/* Art direction: where the sculpture lives in each section.           */
/* x / y are fractions of the half-width / half-height at its depth.   */
/* ------------------------------------------------------------------ */
const A = (hex) => new THREE.Color(hex);
const DESK = {
  top:      { m: 0, x: 0.44,  y: 0.0,   z: 0,    s: 1.2,  ry: 0,   env: 0.0, ei: 1.0,  amp: 0.2,  a: A('#22d3ee'), b: A('#8b5cf6'), pa: [0.7, 0.5],  pb: [0.1, 0.1] },
  about:    { m: 1, x: 0.56,  y: -0.05, z: -2,   s: 0.8,  ry: 1.2, env: 1.1, ei: 0.9,  amp: 0.16, a: A('#38bdf8'), b: A('#7c3aed'), pa: [0.78, 0.5], pb: [0.1, 0.8] },
  work:     { m: 2, x: 0.0,   y: 0.0,   z: -12,  s: 0.6,  ry: 2.2, env: 2.0, ei: 0.22, amp: 0.3,  a: A('#3b82f6'), b: A('#8b5cf6'), pa: [0.5, 0.5],  pb: [0.5, 0.5] },
  skills:   { m: 3, x: -0.45, y: 0.05,  z: -7,   s: 0.6,  ry: 3.1, env: 2.8, ei: 0.8,  amp: 0.18, a: A('#a78bfa'), b: A('#22d3ee'), pa: [0.87, 0.2], pb: [0.1, 0.9] },
  journey:  { m: 4, x: -0.6,  y: -0.42, z: -3,   s: 0.62, ry: 4.0, env: 3.6, ei: 0.8,  amp: 0.14, a: A('#38bdf8'), b: A('#a78bfa'), pa: [0.2, 0.7], pb: [0.9, 0.2] },
  achv:     { m: 2, x: 0.8,   y: 0.5,   z: -3,   s: 0.56, ry: 5.0, env: 4.4, ei: 0.8,  amp: 0.2,  a: A('#a78bfa'), b: A('#22d3ee'), pa: [0.87, 0.2], pb: [0.1, 0.2] },
  contact:  { m: 5, x: 0.45,  y: -0.25, z: -1,   s: 1.0,  ry: 6.0, env: 5.2, ei: 0.85, amp: 0.1,  a: A('#22d3ee'), b: A('#a78bfa'), pa: [0.75, 0.4],  pb: [0.1, 0.9] },
};
const MOB = {
  top:      { m: 0, x: 0.0,  y: 0.46,  z: 0,   s: 0.9,  ry: 0,   env: 0.0, ei: 1.0,  amp: 0.2,  a: A('#22d3ee'), b: A('#8b5cf6'), pa: [0.5, 0.78], pb: [0.1, 0.2] },
  about:    { m: 1, x: 0.55, y: 0.6,   z: -4,  s: 0.5,  ry: 1.2, env: 1.1, ei: 0.55, amp: 0.16, a: A('#38bdf8'), b: A('#7c3aed'), pa: [0.8, 0.8],  pb: [0.1, 0.2] },
  work:     { m: 2, x: 0.62, y: 0.78,  z: -8,  s: 0.4,  ry: 2.2, env: 2.0, ei: 0.35, amp: 0.3,  a: A('#3b82f6'), b: A('#8b5cf6'), pa: [0.8, 0.9],  pb: [0.2, 0.2] },
  skills:   { m: 3, x: -0.6, y: 0.62,  z: -4,  s: 0.5,  ry: 3.1, env: 2.8, ei: 0.55, amp: 0.18, a: A('#a78bfa'), b: A('#22d3ee'), pa: [0.2, 0.8],  pb: [0.9, 0.2] },
  journey:  { m: 4, x: 0.6,  y: 0.62,  z: -4,  s: 0.5,  ry: 4.0, env: 3.6, ei: 0.55, amp: 0.14, a: A('#38bdf8'), b: A('#a78bfa'), pa: [0.85, 0.8], pb: [0.1, 0.2] },
  achv:     { m: 2, x: -0.6, y: 0.62,  z: -4,  s: 0.5,  ry: 5.0, env: 4.4, ei: 0.55, amp: 0.2,  a: A('#a78bfa'), b: A('#22d3ee'), pa: [0.2, 0.8],  pb: [0.9, 0.2] },
  contact:  { m: 5, x: 0.0,  y: 0.6,   z: -1,  s: 0.5,  ry: 6.0, env: 5.2, ei: 0.9,  amp: 0.1,  a: A('#22d3ee'), b: A('#a78bfa'), pa: [0.5, 0.1],  pb: [0.1, 0.9] },
};

const NOISE = /* glsl */ `
vec3 mod289(vec3 x){return x-floor(x*(1./289.))*289.;}
vec4 mod289(vec4 x){return x-floor(x*(1./289.))*289.;}
vec4 permute(vec4 x){return mod289(((x*34.)+10.)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1./6.,1./3.); const vec4 D=vec4(0.,.5,1.,2.);
  vec3 i=floor(v+dot(v,C.yyy)); vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz); vec3 l=1.-g; vec3 i1=min(g.xyz,l.zxy); vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx; vec3 x2=x0-i2+C.yyy; vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.,i1.z,i2.z,1.))+i.y+vec4(0.,i1.y,i2.y,1.))+i.x+vec4(0.,i1.x,i2.x,1.));
  float n_=.142857142857; vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.*floor(p*ns.z*ns.z);
  vec4 x_=floor(j*ns.z); vec4 y_=floor(j-7.*x_);
  vec4 x=x_*ns.x+ns.yyyy; vec4 y=y_*ns.x+ns.yyyy; vec4 h=1.-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy); vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.+1.; vec4 s1=floor(b1)*2.+1.; vec4 sh=-step(h,vec4(0.));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy; vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 q0=vec3(a0.xy,h.x); vec3 q1=vec3(a0.zw,h.y); vec3 q2=vec3(a1.xy,h.z); vec3 q3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(q0,q0),dot(q1,q1),dot(q2,q2),dot(q3,q3)));
  q0*=norm.x;q1*=norm.y;q2*=norm.z;q3*=norm.w;
  vec4 m=max(.5-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.); m=m*m;
  return 105.*dot(m*m,vec4(dot(q0,x0),dot(q1,x1),dot(q2,x2),dot(q3,x3)));
}`;

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smooth = (t) => t * t * (3 - 2 * t);
const lerp = (a, b, t) => a + (b - a) * t;

function rng(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* A spiral galaxy of glowing particles. Rotation, turbulence, colour and the
   "big bang" intro all happen in the vertex shader, so it stays cheap. */
/* Targets the particles rebuild into as you scroll (scroll-driven particle morphing). */
function buildShapes(n, r, inv) {
  const out = [0, 1, 2, 3, 4].map(() => new Float32Array(n * 3));
  const v = new THREE.Vector3();
  const put = (arr, i, x, y, z) => { v.set(x, y, z).applyMatrix4(inv); arr[i * 3] = v.x; arr[i * 3 + 1] = v.y; arr[i * 3 + 2] = v.z; };
  const jit = (k) => (r() - 0.5) * k;
  /* glyphs for the initials, sampled from a canvas */
  const c = document.createElement('canvas'); c.width = 560; c.height = 300;
  const x = c.getContext('2d');
  x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = '600 250px "Space Grotesk Variable", Arial, sans-serif';
  x.fillText('SK', 280, 160);
  const data = x.getImageData(0, 0, 560, 300).data, px = [];
  for (let yy = 0; yy < 300; yy += 2) for (let xx = 0; xx < 560; xx += 2) if (data[(yy * 560 + xx) * 4 + 3] > 140) px.push([xx, yy]);
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < n; i++) {
    /* 1 sphere with a soft bumpy shell */
    const yS = 1 - (2 * (i + 0.5)) / n, rS = Math.sqrt(1 - yS * yS), ph = i * golden;
    const shell = 1.75 * (1 + Math.sin(ph * 3.1 + yS * 7) * 0.04) + (r() < 0.12 ? jit(0.9) : jit(0.05));
    put(out[0], i, Math.cos(ph) * rS * shell, yS * shell, Math.sin(ph) * rS * shell);
    /* 2 torus knot (2,3) */
    const t = r() * Math.PI * 2, q = 3, p2 = 2, rr = 0.62 * (2 + Math.cos(q * t));
    const tub = 0.13 * Math.sqrt(r()), ta = r() * Math.PI * 2;
    put(out[1], i, rr * Math.cos(p2 * t) + Math.cos(ta) * tub, rr * Math.sin(p2 * t) + Math.sin(ta) * tub, 0.62 * Math.sin(q * t) * 1.3 + jit(0.04));
    /* 3 DNA double helix with rungs */
    const hy = (r() - 0.5) * 4.6, ha = hy * 1.9, strand = i % 2 ? Math.PI : 0;
    if (r() < 0.72) put(out[2], i, Math.cos(ha + strand) * 0.85 + jit(0.08), hy, Math.sin(ha + strand) * 0.85 + jit(0.08));
    else { const step = Math.round(hy * 4) / 4, a2 = step * 1.9, f = r() * 2 - 1; put(out[2], i, Math.cos(a2) * 0.85 * f, step + jit(0.03), Math.sin(a2) * 0.85 * f); }
    /* 4 wave field seen from above */
    const gx = (r() - 0.5) * 6, gz = (r() - 0.5) * 2.6, gy = Math.sin(gx * 1.4) * 0.55 + Math.cos(gz * 2.2 + gx * 0.6) * 0.3;
    const cx = Math.cos(-0.5), sx = Math.sin(-0.5);
    put(out[3], i, gx, gy * cx - gz * sx, gy * sx + gz * cx);
    /* 5 initials */
    const g = px[Math.floor(r() * px.length)] || [280, 150];
    put(out[4], i, (g[0] - 280) / 560 * 4.4 + jit(0.03), -(g[1] - 160) / 560 * 4.4 + jit(0.03), jit(0.25));
  }
  return out;
}

function buildGalaxy(small, px) {
  const n = small ? 9000 : 24000, arms = 3, R = 2.6, r = rng(23);
  const aR = new Float32Array(n), aAng = new Float32Array(n), aSeed = new Float32Array(n), aOff = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const t = Math.pow(r(), 1.5);                         /* denser toward the core */
    const arm = i % arms;
    aR[i] = t;
    aAng[i] = (arm / arms) * Math.PI * 2 + t * 4.2;       /* arms curl outward */
    aSeed[i] = r();
    const spread = (0.08 + 0.32 * t) * Math.pow(r(), 2.2);
    const a = r() * Math.PI * 2;
    aOff[i * 3] = Math.cos(a) * spread * R;
    aOff[i * 3 + 1] = (r() - 0.5) * (0.42 * (1 - t) + 0.05) * Math.pow(r(), 1.5);
    aOff[i * 3 + 2] = Math.sin(a) * spread * R;
  }
  /* shapes are authored upright; undo the galaxy's tilt so they face the camera */
  const tilt = new THREE.Euler(1.08, 0, 0.32);
  const inv = new THREE.Matrix4().makeRotationFromEuler(tilt).invert();
  const S = buildShapes(n, r, inv);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  S.forEach((arr, k) => g.setAttribute('aS' + (k + 1), new THREE.BufferAttribute(arr, 3)));
  g.setAttribute('aR', new THREE.BufferAttribute(aR, 1));
  g.setAttribute('aAng', new THREE.BufferAttribute(aAng, 1));
  g.setAttribute('aSeed', new THREE.BufferAttribute(aSeed, 1));
  g.setAttribute('aOff', new THREE.BufferAttribute(aOff, 3));
  const u = {
    uTime: { value: 0 }, uIntro: { value: 0 }, uPx: { value: px }, uAmp: { value: 0.2 }, uSwirl: { value: 0 },
    uA: { value: new THREE.Color('#22d3ee') }, uB: { value: new THREE.Color('#8b5cf6') }, uRadius: { value: R }, uPulse: { value: 0 }, uSize: { value: 1 }, uAlphaK: { value: 1 },
    uW: { value: new THREE.Vector4() }, uW5: { value: 0 }, uTr: { value: 0 }, uMouse: { value: new THREE.Vector2(9, 9) }, uHover: { value: 0 }, uAspect: { value: 1 },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      uniform float uTime, uIntro, uPx, uAmp, uSwirl, uRadius, uPulse, uSize, uW5, uTr, uHover, uAspect; uniform vec3 uA, uB; uniform vec4 uW; uniform vec2 uMouse;
      attribute float aR, aAng, aSeed; attribute vec3 aOff, aS1, aS2, aS3, aS4, aS5; varying vec3 vC; varying float vA;
      void main(){
        float k = 1. - uIntro;
        float rr = aR * uRadius * mix(1., .04, k);
        rr *= 1. + uPulse * .32 * sin(clamp(uPulse, 0., 1.) * 3.1416 + aR * 2.5) * (.4 + aR);
        float ang = aAng + uTime * .55 / (.35 + aR * 2.2) + uSwirl * (1. - aR) * 1.4 + k * k * 6.;
        vec3 off = aOff * (1. + sin(uTime * .6 + aSeed * 40.) * uAmp * .6) * mix(1., .1, k);
        vec3 p = vec3(cos(ang) * rr, 0., sin(ang) * rr) + off;
        /* morph: blend the galaxy with the section's shape; mid-transition the particles scatter and swirl */
        float wg = clamp(1. - uW.x - uW.y - uW.z - uW.w - uW5, 0., 1.);
        vec3 wave = aS4; wave.y += sin(uTime * 1.2 + aS4.x * 1.6) * .12;
        vec3 shp = aS1 * uW.x + aS2 * uW.y + aS3 * uW.z + wave * uW.w + aS5 * uW5;
        shp *= 1. + uPulse * .25 * sin(uPulse * 3.1416 + aSeed * 6.);
        shp += aOff * (.05 + uAmp * .12) * sin(uTime * .8 + aSeed * 30.) * (1. - wg);
        p = p * wg + shp;
        float sw = uTr * (1. + aSeed);
        p += vec3(sin(aSeed * 91. + uTime), cos(aSeed * 57. + uTime * .8), sin(aSeed * 33. - uTime)) * sw * 1.1;
        vec4 mv = modelViewMatrix * vec4(p, 1.);
        gl_Position = projectionMatrix * mv;
        /* hover dissolve: particles near the cursor are pushed aside and drift back */
        vec2 ndc = gl_Position.xy / gl_Position.w;
        vec2 dv = (ndc - uMouse) * vec2(uAspect, 1.);
        float dd = length(dv);
        float push = smoothstep(.32, 0., dd) * uHover;
        gl_Position.xy += (dv / (dd + 1e-4)) / vec2(uAspect, 1.) * push * (.14 + aSeed * .12) * gl_Position.w;
        float core = 1. - smoothstep(0., .14, aR);
        gl_PointSize = uSize * uPx * (.5 + aSeed * 1.3 + core * 1.6) * (11. / -mv.z);
        vec3 hot = vec3(.82, .93, 1.);
        vC = mix(hot, uA, smoothstep(.02, .34, aR));
        vC = mix(vC, uB, smoothstep(.38, .95, aR) * (.55 + .45 * step(.4, aSeed)));
        vC *= 1.2 + core * .7;
        vA = (.35 + .65 * (.5 + .5 * sin(uTime * (.8 + aSeed * 2.) + aSeed * 60.))) * mix(1., 1. - smoothstep(.85, 1., aR) * .6, wg);
        vA *= 1. + push * 1.5;
        vC *= mix(1., 1.35, 1. - wg);
      }`,
    fragmentShader: /* glsl */ `
      uniform float uAlphaK; varying vec3 vC; varying float vA;
      void main(){ float d = length(gl_PointCoord - .5); float a = smoothstep(.5, 0., d); a *= a; gl_FragColor = vec4(vC, a * vA * .75 * uAlphaK); }`,
  });
  const pts = new THREE.Points(g, mat);
  pts.frustumCulled = false;

  /* nebula: a few hundred huge, faint points along the same arms give the disc volume */
  const nN = small ? 220 : 420, ng = new THREE.BufferGeometry();
  const pick = (src, w) => { const out = new Float32Array(nN * w); for (let i = 0; i < nN; i++) { const j = Math.floor(r() * n); for (let c = 0; c < w; c++) out[i * w + c] = src[j * w + c] * (w === 3 ? 1.6 : 1); } return out; };
  ng.setAttribute('position', new THREE.BufferAttribute(new Float32Array(nN * 3), 3));
  ng.setAttribute('aR', new THREE.BufferAttribute(pick(aR, 1).map((v) => Math.max(0.12, v)), 1));
  ng.setAttribute('aAng', new THREE.BufferAttribute(pick(aAng, 1), 1));
  ng.setAttribute('aSeed', new THREE.BufferAttribute(pick(aSeed, 1), 1));
  ng.setAttribute('aOff', new THREE.BufferAttribute(pick(aOff, 3), 3));
  for (let k = 1; k <= 5; k++) ng.setAttribute('aS' + k, new THREE.BufferAttribute(new Float32Array(nN * 3), 3));
  const nebMat = mat.clone();
  nebMat.uniforms = { ...u, uSize: { value: small ? 9 : 12 }, uAlphaK: { value: 0.07 }, uHover: { value: 0 } };
  const nebula = new THREE.Points(ng, nebMat);
  nebula.frustumCulled = false;

  /* soft glowing core */
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d'), gr = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(225,245,255,1)'); gr.addColorStop(0.18, 'rgba(90,190,255,0.55)'); gr.addColorStop(0.5, 'rgba(120,90,255,0.14)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
  const core = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  core.scale.setScalar(2.2);

  const group = new THREE.Group();
  group.add(nebula, pts, core);
  group.rotation.set(1.08, 0, 0.32);   /* seen from slightly above */
  return { group, pts, core, u, nebMat };
}

/* Hero centrepiece: a holographic neural sphere. A noise-distorted fresnel shell,
   a slowly counter-rotating wire lattice, a neural net whose links carry travelling
   signal pulses, three tilted orbital rings with energy nodes riding them. */
function buildNeural(small, px) {
  const group = new THREE.Group();
  const u = { uTime: { value: 0 }, uK: { value: 1 }, uPx: { value: px }, uC1: { value: new THREE.Color('#38bdf8') }, uC2: { value: new THREE.Color('#8b5cf6') } };

  /* 1 holographic shell */
  const shellMat = new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: NOISE + /* glsl */ `
      uniform float uTime; varying vec3 vN; varying vec3 vV; varying vec3 vP; varying float vD;
      void main(){
        vec3 p = position;
        float d = snoise(p * 1.3 + vec3(0., uTime * .22, uTime * .12));
        p += normal * d * .14;
        vD = d; vP = p;
        vec4 mv = modelViewMatrix * vec4(p, 1.);
        vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime, uK; uniform vec3 uC1, uC2; varying vec3 vN; varying vec3 vV; varying vec3 vP; varying float vD;
      void main(){
        float f = pow(1. - abs(dot(normalize(vN), vV)), 2.4);
        float scan = smoothstep(.85, 1., sin(vP.y * 38. - uTime * 3.)) * .35;
        float band = smoothstep(.04, 0., abs(fract(vP.y * .5 - uTime * .12) - .5)) * .5;
        vec3 col = mix(uC1, uC2, smoothstep(-.6, .7, vD + vP.y * .3));
        float a = (f * .95 + scan * f + band * f + .015) * uK;
        gl_FragColor = vec4(col * a * 1.05, a);
      }`,
  });
  const shell = new THREE.Mesh(new THREE.IcosahedronGeometry(1.15, small ? 24 : 48), shellMat);
  group.add(shell);

  /* 2 distorted wire lattice */
  const lat = new THREE.LineSegments(new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(1.42, 2)),
    new THREE.LineBasicMaterial({ color: new THREE.Color('#60a5fa'), transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false }));
  group.add(lat);
  const lat2 = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.OctahedronGeometry(0.62, 0)),
    new THREE.LineBasicMaterial({ color: new THREE.Color('#c4b5fd'), transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
  group.add(lat2);

  /* 3 neural network: nodes on a sphere, links between near neighbours, pulses travel along them */
  const r = rng(91), N = small ? 110 : 190, R = 1.62, nodes = [];
  for (let i = 0; i < N; i++) {
    const y = 1 - (2 * (i + 0.5)) / N, rr = Math.sqrt(1 - y * y), ph = i * 2.39996 + r() * 0.4;
    const k = R * (0.92 + r() * 0.16);
    nodes.push(new THREE.Vector3(Math.cos(ph) * rr * k, y * k, Math.sin(ph) * rr * k));
  }
  const lp = [], lt = [], ls = [];
  for (let i = 0; i < N; i++) {
    const near = nodes.map((v, j) => [j, v.distanceTo(nodes[i])]).filter(([j, d]) => j > i && d < 0.62).sort((a, b) => a[1] - b[1]).slice(0, 3);
    for (const [j] of near) {
      const a = nodes[i], b = nodes[j], sd = r();
      lp.push(a.x, a.y, a.z, b.x, b.y, b.z); lt.push(0, 1); ls.push(sd, sd);
    }
  }
  const lg = new THREE.BufferGeometry();
  lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
  lg.setAttribute('aT', new THREE.Float32BufferAttribute(lt, 1));
  lg.setAttribute('aS', new THREE.Float32BufferAttribute(ls, 1));
  const linkMat = new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `attribute float aT, aS; varying float vT; varying float vS; void main(){ vT = aT; vS = aS; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: /* glsl */ `
      uniform float uTime, uK; uniform vec3 uC1, uC2; varying float vT; varying float vS;
      void main(){
        float head = fract(uTime * (.25 + vS * .35) + vS * 7.);
        float pulse = smoothstep(.12, 0., abs(vT - head)) * step(.55, vS);
        vec3 col = mix(uC1, uC2, vS);
        float a = (.12 + pulse * 1.4) * uK;
        gl_FragColor = vec4(col * a * 1.4, a);
      }`,
  });
  group.add(new THREE.LineSegments(lg, linkMat));
  const ng = new THREE.BufferGeometry().setFromPoints(nodes);
  ng.setAttribute('aS', new THREE.Float32BufferAttribute(nodes.map(() => r()), 1));
  const dotMat = new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `uniform float uPx, uTime; attribute float aS; varying float vA; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * mv; vA = .45 + .55 * sin(uTime * (1. + aS * 2.) + aS * 30.); gl_PointSize = uPx * (2.2 + aS * 3.) * (9. / -mv.z); }`,
    fragmentShader: /* glsl */ `uniform float uK; uniform vec3 uC1; varying float vA; void main(){ vec2 c = gl_PointCoord - .5; float d = length(c); float a = smoothstep(.5, 0., d); a *= a; gl_FragColor = vec4(mix(uC1, vec3(1.), .45) * a * vA * uK * 1.6, a * vA * uK); }`,
  });
  group.add(new THREE.Points(ng, dotMat));

  /* 4 orbital rings with energy nodes */
  const glowTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(160,220,255,0.7)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
  })();
  const rings = [];
  [[2.05, 1.25, 0.2, '#38bdf8', 2], [2.45, 1.75, -0.5, '#8b5cf6', 1], [2.85, 0.6, 0.9, '#22d3ee', 2]].forEach(([rad, tx, tz, col, nn], k) => {
    const pivot = new THREE.Group(); pivot.rotation.set(tx, 0, tz);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(rad, k === 1 ? 0.006 : 0.004, 6, 220), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(1.4), transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false }));
    const spin = new THREE.Group(); spin.add(ring);
    const sprites = [];
    for (let i = 0; i < nn; i++) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: new THREE.Color(col).lerp(new THREE.Color('#ffffff'), 0.35), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
      const a = (i / nn) * Math.PI * 2; sp.position.set(Math.cos(a) * rad, Math.sin(a) * rad, 0); sp.scale.setScalar(0.26);
      spin.add(sp); sprites.push(sp);
    }
    pivot.add(spin); group.add(pivot);
    rings.push({ spin, ring, sprites, speed: (k % 2 ? -1 : 1) * (0.22 + k * 0.09) });
  });

  /* 5 inner core glow */
  const core = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: new THREE.Color('#7dd3fc'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.2 }));
  core.scale.setScalar(1.6); group.add(core);

  function update(t, k, pointer) {
    u.uTime.value = t; u.uK.value = k;
    shell.rotation.y = t * 0.12; shell.rotation.x = Math.sin(t * 0.2) * 0.15;
    lat.rotation.y = -t * 0.07; lat.rotation.z = t * 0.03;
    lat2.rotation.x = t * 0.4; lat2.rotation.y = t * 0.55;
    group.children[3].rotation.y = group.children[4].rotation.y = t * 0.09;
    lat.material.opacity = 0.16 * k; lat2.material.opacity = 0.55 * k; core.material.opacity = 0.2 * k;
    for (const g of rings) { g.spin.rotation.z = t * g.speed; g.ring.material.opacity = 0.5 * k; g.sprites.forEach((s) => (s.material.opacity = k)); }
    group.rotation.x = pointer.sy * 0.35;
    group.rotation.y = pointer.sx * 0.5;
    group.position.y = Math.sin(t * 0.8) * 0.06;
    group.visible = k > 0.002;
  }
  return { group, update, u };
}

function buildDust(small, px) {
  const n = small ? 700 : 2200, r = rng(5);
  const pos = new Float32Array(n * 3), seed = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const rad = 4 + Math.pow(r(), 0.7) * 14, th = r() * Math.PI * 2, ph = Math.acos(2 * r() - 1);
    pos[i * 3] = rad * Math.sin(ph) * Math.cos(th);
    pos[i * 3 + 1] = rad * Math.cos(ph) * 0.7;
    pos[i * 3 + 2] = rad * Math.sin(ph) * Math.sin(th) - 4;
    seed[i] = r();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
  const u = { uTime: { value: 0 }, uIntro: { value: 0 }, uPx: { value: px }, uColor: { value: new THREE.Color('#a8d8ff') } };
  const mat = new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      uniform float uTime, uIntro, uPx; attribute float aSeed; varying float vA;
      void main(){
        vec3 p = position; float a = aSeed * 6.2831;
        p.x += sin(uTime * .05 + a) * .5; p.y += cos(uTime * .04 + a * 1.3) * .5;
        float k = 1. - uIntro; float ang = k * 2.4; float c = cos(ang), s = sin(ang);
        p.xz = mat2(c, -s, s, c) * p.xz; p *= 1. + k * 1.8;
        vec4 mv = modelViewMatrix * vec4(p, 1.);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = uPx * (.55 + aSeed * 1.7) * (13. / -mv.z);
        vA = .2 + .8 * (.5 + .5 * sin(uTime * (.4 + aSeed) + a * 7.));
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor; varying float vA;
      void main(){ float d = length(gl_PointCoord - .5); float a = smoothstep(.5, 0., d); a *= a; gl_FragColor = vec4(uColor * 1.4, a * vA * .8); }`,
  });
  const pts = new THREE.Points(g, mat);
  pts.frustumCulled = false;
  return { pts, u };
}

function buildBackdrop() {
  const u = {
    uBase: { value: new THREE.Color('#03060f') }, uA: { value: new THREE.Color('#22d3ee') }, uB: { value: new THREE.Color('#8b5cf6') },
    uPa: { value: new THREE.Vector2(0.7, 0.5) }, uPb: { value: new THREE.Vector2(0.1, 0.1) }, uAspect: { value: 1 }, uK: { value: 1 },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms: u, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 1., 1.); }',
    fragmentShader: /* glsl */ `
      uniform vec3 uBase, uA, uB; uniform vec2 uPa, uPb; uniform float uAspect, uK; varying vec2 vUv;
      void main(){
        vec2 q = (vUv - uPa) * vec2(uAspect, 1.);
        vec2 w = (vUv - uPb) * vec2(uAspect, 1.);
        float a = exp(-dot(q, q) * 3.4);
        float h = exp(-pow((length(q) - .46) * 11., 2.)) * .10;
        float b = exp(-dot(w, w) * 5.2);
        vec3 col = uBase + uA * (a * .085 + h * .35) * uK + uB * b * .045 * uK;
        float v = length((vUv - .5) * vec2(uAspect * .8, 1.));
        col *= .55 + .45 * smoothstep(1.15, 0., v);
        gl_FragColor = vec4(col, 1.);
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
  mesh.frustumCulled = false; mesh.renderOrder = -1000;
  return { mesh, u };
}

const FINAL = {
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uCA: { value: 0.0006 }, uGrain: { value: 0.035 }, uVig: { value: 0.55 }, uFade: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse; uniform float uTime, uCA, uGrain, uVig, uFade; varying vec2 vUv;
    float hash(vec2 p){ p = fract(p * vec2(443.897, 441.423)); p += dot(p, p.yx + 19.19); return fract((p.x + p.y) * p.x); }
    void main(){
      vec2 c = vUv - .5; float d = dot(c, c);
      vec2 off = c * uCA * (.4 + d * 3.);
      vec3 col = vec3(texture2D(tDiffuse, vUv + off).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - off).b);
      col *= 1. - uVig * d * 1.25;
      col += (hash(vUv * 1400. + fract(uTime) * 91.) - .5) * uGrain;
      col *= 1. - uFade;
      gl_FragColor = vec4(col, 1.);
    }`,
};

/* ------------------------------------------------------------------ */
export function createScene(canvas, { reduced = false } = {}) {
  const coarse = matchMedia('(pointer: coarse)').matches;
  const small = innerWidth < 900;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', alpha: false });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.92;

  let dpr = Math.min(devicePixelRatio || 1, small ? 1.5 : 1.75);
  /* debug: ?dpr=0.4 pins the internal resolution (useful on software renderers) */
  const qs = new URLSearchParams(location.search);
  const quality = qs.get('quality');   /* ?quality=low forces lite mode, ?quality=high disables auto-downgrade */
  const dprLock = parseFloat(qs.get('dpr'));
  if (dprLock > 0) dpr = dprLock;
  renderer.setPixelRatio(dpr);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 80);
  camera.position.set(0, 0, 9);

  const backdrop = buildBackdrop();
  scene.add(backdrop.mesh);

  const root = new THREE.Group();
  scene.add(root);
  const spinner = new THREE.Group();
  root.add(spinner);

  const galaxy = buildGalaxy(small, renderer.getPixelRatio() * (small ? 1.5 : 1.9));
  spinner.add(galaxy.group);

  /* one thin orbit ring for a sense of scale */
  const ringA = new THREE.Mesh(new THREE.TorusGeometry(2.9, 0.004, 8, 260), new THREE.MeshBasicMaterial({ color: new THREE.Color('#a78bfa').multiplyScalar(1.6), transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false }));
  ringA.rotation.set(1.08 + Math.PI / 2, 0, 0.32);
  spinner.add(ringA);

  const neural = buildNeural(small, renderer.getPixelRatio() * (small ? 1.4 : 1.7));
  root.add(neural.group);

  const dust = buildDust(small, renderer.getPixelRatio() * (small ? 1.6 : 2.2));
  scene.add(dust.pts);


  /* post */
  const size = new THREE.Vector2();
  const rtSamples = small ? 0 : 4;
  const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: rtSamples });
  const composer = new EffectComposer(renderer, target);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.62, 0.7, 0.92);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  const finalPass = new ShaderPass(FINAL);
  composer.addPass(finalPass);

  /* state */
  const state = { intro: reduced ? 1 : 0, fade: reduced ? 0 : 1 };
  const stops = () => (innerWidth / (canvas.clientHeight || innerHeight) < 0.95 ? MOB : DESK);
  const cur = { x: 0, y: 0, z: 0, s: 1, ry: 0, env: 0, ei: 1, amp: 0.2, a: new THREE.Color(), b: new THREE.Color(), pa: new THREE.Vector2(), pb: new THREE.Vector2() };
  let curInit = false;
  const wT = new Float32Array(6), wCur = new Float32Array(6); wCur[0] = 1;
  let lastMove = 0;
  const tgt = { x: 0, y: 0, z: 0, s: 1, ry: 0, env: 0, ei: 1, amp: 0.2, a: new THREE.Color(), b: new THREE.Color(), pa: new THREE.Vector2(), pb: new THREE.Vector2() };

  let anchors = [{ key: 'top', y: 0 }];
  const pointer = { x: 0, y: 0, sx: 0, sy: 0, speed: 0 };
  let lastPX = 0, lastPY = 0;
  addEventListener('pointermove', (e) => {
    pointer.x = (e.clientX / innerWidth - 0.5) * 2;
    pointer.y = (e.clientY / innerHeight - 0.5) * 2;
    pointer.speed = Math.min(1, pointer.speed + Math.hypot(e.clientX - lastPX, e.clientY - lastPY) / 120);
    if (e.pointerType === 'mouse') lastMove = performance.now();
    lastPX = e.clientX; lastPY = e.clientY;
  }, { passive: true });

  /* click or tap in the hero: the galaxy sends out a pulse */
  addEventListener('pointerdown', (e) => {
    if (scrollY > innerHeight * 0.8 || e.target.closest?.('a, button, input, textarea, .menu')) return;
    galaxy.u.uPulse.value = 1.0;
  }, { passive: true });

  function resize() {
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    composer.setPixelRatio(dpr);
    composer.setSize(w, h);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    backdrop.u.uAspect.value = w / h;
    dust.u.uPx.value = dpr * (small ? 1.6 : 2.2);
    galaxy.u.uPx.value = dpr * (small ? 1.5 : 1.9);
    neural.u.uPx.value = dpr * (small ? 1.4 : 1.7);
    renderer.getSize(size);
  }
  resize();
  new ResizeObserver(() => resize()).observe(canvas);

  /* lite mode: keeps the design, drops bloom, dispersion and most dust */
  let lite = false;
  function goLite() {
    if (lite) return;
    lite = true;
    bloom.enabled = false;
    galaxy.pts.geometry.setDrawRange(0, Math.floor(galaxy.pts.geometry.getAttribute('aR').count * 0.55));
    dust.pts.geometry.setDrawRange(0, Math.floor(dust.pts.geometry.getAttribute('position').count / 3));
    document.documentElement.classList.add('lite');
  }
  if (quality === 'low' || (navigator.hardwareConcurrency || 8) <= 2 || matchMedia('(prefers-reduced-data: reduce)').matches) goLite();

  let dirty = true, lastY = scrollY, vel = 0, t = 0, last = performance.now(), frames = 0, acc = 0, lowStreak = 0;
  const tmp = new THREE.Vector3();

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!reduced) t += dt;

    /* adaptive quality: first lower the resolution, then drop the heavy effects */
    if (!reduced && !(dprLock > 0) && quality !== 'high') {
      acc += dt; frames++;
      if (frames === 45) {
        const avg = acc / frames; frames = 0; acc = 0;
        if (avg > 0.026) {
          lowStreak++;
          if (lowStreak >= 2) {
            lowStreak = 0;
            if (dpr > 0.85) { dpr = Math.max(0.85, dpr - 0.25); resize(); }
            else if (!lite) goLite();
            else if (avg > 0.04 && dpr > 0.6) { dpr = Math.max(0.6, dpr - 0.1); resize(); }
          }
        } else lowStreak = 0;
      }
    }

    /* scroll → keyframes */
    const sy = scrollY;
    vel = lerp(vel, (sy - lastY) / Math.max(dt, 0.001), 1 - Math.exp(-dt * 8));
    if (dt > 0 && Math.abs(sy - lastY) > 0.01) dirty = true;
    lastY = sy;
    const S = stops();
    const probe = sy + innerHeight * 0.62;
    let i = 0;
    while (i < anchors.length - 1 && anchors[i + 1].y <= probe) i++;
    const a0 = anchors[i], a1 = anchors[i + 1] || a0;
    const span = Math.max(1, a1.y - a0.y);
    const win = Math.min(innerHeight * 0.95, span);
    const k = a1 === a0 ? 0 : smooth(clamp01((probe - (a1.y - win)) / win));
    const A0 = S[a0.key] || S.top, A1 = S[a1.key] || A0;
    for (const f of ['x', 'y', 'z', 's', 'ry', 'env', 'ei', 'amp']) tgt[f] = lerp(A0[f], A1[f], k);
    tgt.a.copy(A0.a).lerp(A1.a, k); tgt.b.copy(A0.b).lerp(A1.b, k);
    tgt.pa.set(lerp(A0.pa[0], A1.pa[0], k), lerp(A0.pa[1], A1.pa[1], k));
    tgt.pb.set(lerp(A0.pb[0], A1.pb[0], k), lerp(A0.pb[1], A1.pb[1], k));
    if (!curInit) { for (const f of ['x', 'y', 'z', 's', 'ry', 'env', 'ei', 'amp']) cur[f] = tgt[f]; cur.a.copy(tgt.a); cur.b.copy(tgt.b); cur.pa.copy(tgt.pa); cur.pb.copy(tgt.pb); curInit = true; }
    const e = reduced ? 1 : 1 - Math.exp(-dt * 3.4);
    for (const f of ['x', 'y', 'z', 's', 'ry', 'env', 'ei', 'amp']) cur[f] += (tgt[f] - cur[f]) * e;
    /* which shape the particles should form: blend of the two sections around the viewport */
    /* the shape follows the section at the middle of the screen, with a short crossover so it stays crisp */
    const mid = sy + innerHeight * 0.5;
    let j = 0;
    while (j < anchors.length - 1 && anchors[j + 1].y <= mid) j++;
    const m0 = (S[anchors[j].key] || S.top).m || 0, nb = anchors[j + 1];
    const km = nb ? smooth(clamp01((mid - (nb.y - innerHeight * 0.12)) / (innerHeight * 0.24))) : 0;
    wT.fill(0); wT[m0] += 1 - km; if (nb) wT[(S[nb.key] || S.top).m || 0] += km;
    const ew = reduced ? 1 : 1 - Math.exp(-dt * 2.6);
    let tr = 0;
    for (let j = 0; j < 6; j++) { wCur[j] += (wT[j] - wCur[j]) * ew; tr += wCur[j] * (1 - wCur[j]); }
    cur.a.lerp(tgt.a, e); cur.b.lerp(tgt.b, e); cur.pa.lerp(tgt.pa, e); cur.pb.lerp(tgt.pb, e);

    pointer.sx += (pointer.x - pointer.sx) * (1 - Math.exp(-dt * 3));
    pointer.sy += (pointer.y - pointer.sy) * (1 - Math.exp(-dt * 3));
    pointer.speed *= Math.exp(-dt * 2.4);
    const introE = 1 - Math.pow(1 - state.intro, 3);

    /* sculpture transform */
    const dist = 9 - cur.z;
    const halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * dist, halfW = halfH * camera.aspect;
    root.position.set(cur.x * halfW, cur.y * halfH, cur.z);
    const sc = cur.s * lerp(0.55, 1, introE) * (1 + Math.sin(t * 0.6) * 0.008);
    root.scale.setScalar(sc * (small ? 1 : Math.min(1.12, Math.max(0.78, camera.aspect / 1.75))));
    spinner.rotation.y = (cur.ry * 0.35 + (1 - introE) * 1.6) * wCur[0] + Math.sin(t * 0.25) * 0.55 * Math.max(0, 1 - wCur[0] - wCur[5]) + pointer.sx * 0.32 + (reduced ? 0 : Math.max(-0.35, Math.min(0.35, vel * 0.00008)));
    spinner.rotation.x = Math.sin(t * 0.17) * 0.08 + pointer.sy * 0.2;
    ringA.rotation.z = 0.32 + t * 0.12;

    galaxy.u.uTime.value = t;
    galaxy.u.uPulse.value *= Math.exp(-dt * 1.6);
    galaxy.u.uIntro.value = introE;
    galaxy.u.uAmp.value = cur.amp + Math.min(0.2, Math.abs(vel) * 0.00008) + pointer.speed * 0.15;
    galaxy.u.uSwirl.value += (pointer.speed * 0.5 + Math.min(0.4, Math.abs(vel) * 0.0001) - galaxy.u.uSwirl.value) * (1 - Math.exp(-dt * 2));
    galaxy.u.uA.value.copy(cur.a); galaxy.u.uB.value.copy(cur.b);
    galaxy.core.material.opacity = (0.55 + introE * 0.45) * wCur[0] * 0.3;
    {
      const nk = smooth(clamp01((introE - 0.25) / 0.75)) * smooth(clamp01((wCur[0] - 0.15) / 0.85));
      neural.update(t, nk, pointer);
      neural.group.scale.setScalar(0.62 * (0.55 + 0.45 * nk) * (1 + galaxy.u.uPulse.value * 0.12));
    }
    galaxy.u.uW.value.set(wCur[1], wCur[2], wCur[3], wCur[4]); galaxy.u.uW5.value = wCur[5];
    const trK = Math.min(1, tr * 2.4); galaxy.u.uTr.value = trK * trK;
    galaxy.nebMat.uniforms.uAlphaK.value = 0.07 * wCur[0] * wCur[0];
    ringA.material.opacity = 0.35 * wCur[0];
    galaxy.u.uMouse.value.set(pointer.x, -pointer.y);
    galaxy.u.uAspect.value = camera.aspect;
    const hoverT = now - lastMove < 1400 ? 1 : 0;
    galaxy.u.uHover.value += (hoverT - galaxy.u.uHover.value) * (1 - Math.exp(-dt * 4));

    /* backdrop follows the sculpture on screen */
    tmp.copy(root.position).project(camera);
    backdrop.u.uPa.value.set(tmp.x * 0.5 + 0.5, tmp.y * 0.5 + 0.5);
    backdrop.u.uPb.value.set(1 - backdrop.u.uPa.value.x * 0.8, 1 - backdrop.u.uPa.value.y * 0.7 - 0.1);
    backdrop.u.uA.value.copy(cur.a); backdrop.u.uB.value.copy(cur.b);
    backdrop.u.uK.value = lerp(0.2, 1, introE);

    camera.position.x += (pointer.sx * 0.35 - camera.position.x) * (1 - Math.exp(-dt * 2));
    camera.position.y += (-pointer.sy * 0.2 - camera.position.y) * (1 - Math.exp(-dt * 2));
    camera.lookAt(0, 0, 0);

    dust.u.uTime.value = t; dust.u.uIntro.value = introE;
    dust.pts.rotation.y = t * 0.008 + pointer.sx * 0.05;
    dust.pts.position.y = sy * 0.0007;

    bloom.strength = 0.34 + (1 - introE) * 1.3 + Math.min(0.3, Math.abs(vel) * 0.00012);
    bloom.radius = 0.7;
    finalPass.uniforms.uTime.value = t;
    finalPass.uniforms.uCA.value = 0.0007 + Math.min(0.006, Math.abs(vel) * 0.0000035) + pointer.speed * 0.0012;
    finalPass.uniforms.uFade.value = state.fade;

    composer.render();
  }

  let raf = 0, running = true;
  const loop = (now) => { raf = requestAnimationFrame(loop); if (running) frame(now); };
  if (reduced) { addEventListener('scroll', () => requestAnimationFrame((n) => frame(n)), { passive: true }); addEventListener('resize', () => requestAnimationFrame((n) => frame(n))); frame(performance.now()); }
  else raf = requestAnimationFrame(loop);

  document.addEventListener('visibilitychange', () => { running = !document.hidden; last = performance.now(); });

  return {
    state,
    setAnchors(list) { anchors = list.slice().sort((a, b) => a.y - b.y); },
    renderNow() { frame(performance.now()); },
    renderer,
  };
}
