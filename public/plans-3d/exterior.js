// Exterior shell for the dollhouse: brick and board-and-batten skins with lit windows, hip roofs, site and dusk sky.
import * as THREE from 'three';
import { wx, wz, scan } from './engine.js?v=1126hk2';

const rnd = (a, b) => a + Math.random() * (b - a);
function tex(w, h, draw, mx, my = mx, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.repeat.set(1 / mx, 1 / my); return t;
}
/* running-bond brick, charcoal with grey mortar: colour + bump from the same layout */
const BRICK = { charcoal: [200, 230, 2, 6, 13, 11], red: [6, 18, 32, 48, 30, 13], tan: [28, 38, 22, 34, 44, 12], white: [35, 45, 4, 8, 80, 8] };
function brickPair(kind = 'charcoal', mortar = '#a19d97') {
  const [h0, h1, s0, s1, L, dL] = BRICK[kind] || BRICK.charcoal;
  const W = 1024, H = 1024, bw = 1024 / 6, bh = 1024 / 16, m = 8;   // 6 bricks x 16 courses over 1.27 x 1.15 m
  const rows = [];
  for (let r = 0; r < 16; r++) { const off = r % 2 ? bw / 2 : 0, row = []; for (let x = -off; x < W; x += bw) row.push([x, r * bh, rnd(0, 1), rnd(-1.5, 1.5), rnd(-1.2, 1.2)]); rows.push(row); }
  // tumbled edges: a rounded, slightly irregular brick face
  const face = (g, x, y, w, h, jx, jy) => { const r = 5; g.beginPath(); g.roundRect(x + m / 2 + jx, y + m / 2 + jy, w - m + rnd(-1, 1), h - m + rnd(-1, 1), r); g.fill(); };
  const draw = mode => (g) => {   // mode: 0 colour, 1 bump, 2 roughness
    g.fillStyle = mode === 1 ? '#202020' : mode === 2 ? '#f2f2f2' : mortar; g.fillRect(0, 0, W, H);
    if (mode === 0) for (let i = 0; i < 30000; i++) { g.fillStyle = `rgba(${Math.random() < .5 ? '255,255,255' : '0,0,0'},${rnd(.03, .08)})`; g.fillRect(rnd(0, W), rnd(0, H), 1, 1); }
    for (const row of rows) for (const [x, y, k, jx, jy] of row) {
      if (mode === 1) { g.fillStyle = `rgb(${190 + k * 50|0},${190 + k * 50|0},${190 + k * 50|0})`; face(g, x, y, bw, bh, jx, jy);
        for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(0,0,0,${rnd(.1, .35)})`; g.fillRect(x + rnd(4, bw - 4), y + rnd(4, bh - 4), rnd(1, 4), rnd(1, 3)); } continue; }
      if (mode === 2) { g.fillStyle = `rgb(${175 + k * 40|0},${175 + k * 40|0},${175 + k * 40|0})`; face(g, x, y, bw, bh, jx, jy); continue; }
      const l = L + k * dL + (Math.random() < .08 ? 7 : 0); g.fillStyle = `hsl(${rnd(h0, h1)} ${rnd(s0, s1)}% ${l}%)`; face(g, x, y, bw, bh, jx, jy);
      for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(${Math.random() < .5 ? '255,255,255' : '0,0,0'},${rnd(.03, .1)})`; g.fillRect(x + rnd(4, bw - 4), y + rnd(4, bh - 4), rnd(1, 5), rnd(1, 3)); }
      const sh = g.createLinearGradient(0, y, 0, y + bh); sh.addColorStop(0, 'rgba(255,255,255,.06)'); sh.addColorStop(1, 'rgba(0,0,0,.10)'); g.fillStyle = sh; face(g, x, y, bw, bh, jx, jy);
    }
  };
  return [tex(W, H, draw(0), 1.27, 1.15), tex(W, H, draw(1), 1.27, 1.15, false), tex(W, H, draw(2), 1.27, 1.15, false)];
}
function sidingPair(base = '#4c5054', batten = '#565a5e') {
  const W = 512, H = 1024, n = 4;     // battens every 0.4 m, 1.6 x 3.2 m tile
  const grain = [];
  for (let i = 0; i < 260; i++) { const x = rnd(0, W), a = rnd(2, 9), f = rnd(.004, .012), p = rnd(0, 6), w = rnd(.6, 1.8), d = Math.random() < .5; grain.push([x, a, f, p, w, d]); }
  const draw = mode => g => {   // 0 colour, 1 bump, 2 roughness
    g.fillStyle = mode === 1 ? '#a8a8a8' : mode === 2 ? '#b8b8b8' : base; g.fillRect(0, 0, W, H);
    for (const [x0, a, f, p, w, d] of grain) {
      g.strokeStyle = mode === 0 ? `rgba(${d ? '0,0,0' : '255,255,255'},${d ? .07 : .045})` : mode === 1 ? `rgba(${d ? '60,60,60' : '230,230,230'},.5)` : `rgba(${d ? '230,230,230' : '140,140,140'},.35)`;
      g.lineWidth = w; g.beginPath(); for (let y = 0; y <= H; y += 8) { const x = x0 + Math.sin(y * f + p) * a; y ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
    }
    for (let i = 0; i < 18; i++) { const x = rnd(0, W), y = rnd(0, H); g.fillStyle = mode === 0 ? 'rgba(0,0,0,.08)' : mode === 1 ? 'rgba(40,40,40,.5)' : 'rgba(255,255,255,.4)'; g.beginPath(); g.ellipse(x, y, rnd(2, 4), rnd(6, 12), 0, 0, 7); g.fill(); }   // knots
    for (let i = 0; i < n; i++) { const x = i * W / n;
      if (mode === 1) { const gr = g.createLinearGradient(x - 4, 0, x + 26, 0); gr.addColorStop(0, '#606060'); gr.addColorStop(.15, '#ffffff'); gr.addColorStop(.75, '#f0f0f0'); gr.addColorStop(1, '#505050'); g.fillStyle = gr; g.fillRect(x - 4, 0, 30, H); continue; }
      if (mode === 2) { g.fillStyle = '#a0a0a0'; g.fillRect(x, 0, 22, H); continue; }
      g.fillStyle = batten; g.fillRect(x, 0, 22, H); g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(x, 0, 4, H); g.fillStyle = 'rgba(0,0,0,.30)'; g.fillRect(x + 22, 0, 6, H);
    }
  };
  return [tex(W, H, draw(0), 1.6, 3.2), tex(W, H, draw(1), 1.6, 3.2, false), tex(W, H, draw(2), 1.6, 3.2, false)];
}
// horizontal lap siding: 18 boards over 3.2 m (about 7 in exposure), each with a shadow line under its lap and a little grain
function lapPair(base = '#8f9396') {
  const W = 512, H = 1024, n = 18, bh = H / n;
  const draw = mode => g => {   // 0 colour, 1 bump, 2 roughness
    g.fillStyle = mode === 1 ? '#a8a8a8' : mode === 2 ? '#b8b8b8' : base; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 300; i++) { const y = rnd(0, H), x = rnd(0, W), l = rnd(30, 160); g.fillStyle = mode === 0 ? `rgba(${Math.random() < .5 ? '0,0,0' : '255,255,255'},${rnd(.025, .06)})` : mode === 1 ? 'rgba(150,150,150,.4)' : 'rgba(200,200,200,.3)'; g.fillRect(x, y, l, rnd(1, 2)); }
    for (let i = 0; i < n; i++) { const y = i * bh;
      if (mode === 1) { const gr = g.createLinearGradient(0, y, 0, y + bh); gr.addColorStop(0, '#3a3a3a'); gr.addColorStop(.06, '#ffffff'); gr.addColorStop(.9, '#9a9a9a'); gr.addColorStop(1, '#707070'); g.fillStyle = gr; g.fillRect(0, y, W, bh); continue; }
      if (mode === 2) { g.fillStyle = '#9a9a9a'; g.fillRect(0, y, W, 4); continue; }
      g.fillStyle = 'rgba(0,0,0,.32)'; g.fillRect(0, y, W, 4); g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(0, y + 4, W, 3);
      const gr = g.createLinearGradient(0, y, 0, y + bh); gr.addColorStop(0, 'rgba(0,0,0,.08)'); gr.addColorStop(1, 'rgba(255,255,255,.05)'); g.fillStyle = gr; g.fillRect(0, y + 4, W, bh - 4); }
  };
  return [tex(W, H, draw(0), 1.6, 3.2), tex(W, H, draw(1), 1.6, 3.2, false), tex(W, H, draw(2), 1.6, 3.2, false)];
}
function shinglePair() {
  const W = 1024, H = 1024, R = 12, rh = H / R;   // 12 courses over 1.9 m
  const tabs = [];
  for (let r = 0; r < R; r++) { let x = -rnd(0, 80); const row = []; while (x < W) { const w = rnd(55, 140); row.push([x, w, rnd(0, 1), rnd(0, 1) < .5 ? rnd(.25, .45) : 0]); x += w; } tabs.push(row); }
  const draw = mode => g => {
    g.fillStyle = mode === 1 ? '#1a1a1a' : mode === 2 ? '#e6e6e6' : '#17181a'; g.fillRect(0, 0, W, H);
    for (let r = 0; r < R; r++) for (const [x, w, k, dub] of tabs[r]) {
      const y = r * rh, l = 19 + k * 9;   // charcoal architectural shingle, sampled from the finished-home photos (near-neutral grey under the near-neutral sun)
      // laminated second layer gives the dimensional look
      g.fillStyle = mode === 1 ? `rgb(${150 + k * 60|0},${150 + k * 60|0},${150 + k * 60|0})` : mode === 2 ? `rgb(${215 + k * 25|0},${215 + k * 25|0},${215 + k * 25|0})` : `hsl(${rnd(208, 222)} ${rnd(3, 6)}% ${l}%)`;
      g.fillRect(x + 2, y, w - 4, rh - 5);
      if (dub) { g.fillStyle = mode === 1 ? '#d8d8d8' : mode === 2 ? '#f0f0f0' : `hsl(215 4% ${l - 4}%)`; g.fillRect(x + 2, y + rh * (1 - dub) - 5, w - 4, rh * dub); }
      if (mode === 0) for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${Math.random() < .5 ? '255,255,255' : '0,0,0'},${rnd(.04, .14)})`; g.fillRect(x + rnd(2, w - 4), y + rnd(0, rh - 6), rnd(1, 2), rnd(1, 2)); }
      g.fillStyle = mode === 1 ? '#000' : mode === 2 ? '#fff' : 'rgba(0,0,0,.65)'; g.fillRect(x + 2, y + rh - 6, w - 4, 4);   // shadow line under each course
    }
  };
  return [tex(W, H, draw(0), 1.9), tex(W, H, draw(1), 1.9, 1.9, false), tex(W, H, draw(2), 1.9, 1.9, false)];
}
function leafBump() { return tex(256, 256, g => { g.fillStyle = '#777'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 1400; i++) { g.fillStyle = `rgb(${rnd(40, 255)|0},${rnd(40, 255)|0},${rnd(40, 255)|0})`; g.beginPath(); g.ellipse(rnd(0, 256), rnd(0, 256), rnd(2, 5), rnd(4, 8), rnd(0, 3), 0, 7); g.fill(); } }, .35, .35, false); }
/* lawn: break up the 1.8 m scan repeat with two large, slow colour drifts sampled in world space */
function lawnMat(mat) {
  const macro = tex(256, 256, g => { const d = g.createImageData(256, 256); for (let i = 0; i < d.data.length; i += 4) { const v = 128 + rnd(-60, 60); d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); g.filter = 'blur(14px)'; g.drawImage(g.canvas, 0, 0); g.drawImage(g.canvas, 0, 0); }, 1, 1, false);
  mat.onBeforeCompile = sh => {
    sh.uniforms.macroMap = { value: macro };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vWxz;').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWxz = (modelMatrix * vec4(transformed, 1.0)).xz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D macroMap; varying vec2 vWxz;').replace('#include <map_fragment>', '#include <map_fragment>\nfloat mA = texture2D(macroMap, vWxz / 23.0).r, mB = texture2D(macroMap, vWxz / 7.3 + .37).r;\ndiffuseColor.rgb *= mix(.82, 1.14, mA) * mix(.93, 1.06, mB);\ndiffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.06, 1.0, .86), smoothstep(.55, .8, mA) * .5);');
  };
  return mat;
}
/* small-leaved shrub foliage: clusters of leaves on transparent cards */
function leafCards() {
  return tex(256, 256, g => { g.clearRect(0, 0, 256, 256);
    for (let i = 0; i < 520; i++) { const x = rnd(8, 248), y = rnd(8, 248), r = rnd(5, 10), a = rnd(0, 6.3);
      g.fillStyle = `hsl(${rnd(88, 118)} ${rnd(30, 52)}% ${rnd(16, 34)}%)`; g.beginPath(); g.ellipse(x, y, r, r * .48, a, 0, 6.3); g.fill();
      g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = .8; g.beginPath(); g.moveTo(x - Math.cos(a) * r, y - Math.sin(a) * r); g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); g.stroke(); } }, 1);
}
const FOL = new Map();
export function foliageGeo(kind) {   // unit shrub (radius 1): ~180 leaf cards on a jittered shell, normals pointing out for soft shading
  if (FOL.has(kind)) return FOL.get(kind);
  const pos = [], nor = [], uv = [], idx = []; const N = kind === 'cone' ? 220 : 180;
  for (let i = 0; i < N; i++) {
    let u = rnd(0, 1), th = rnd(0, Math.PI * 2), ph = Math.acos(1 - 2 * u), x = Math.sin(ph) * Math.cos(th), y = Math.cos(ph), z = Math.sin(ph) * Math.sin(th);
    if (kind === 'cone') { const h = rnd(0, 1), rr = (1 - h) * .38 + .05; x = Math.cos(th) * rr; z = Math.sin(th) * rr; y = h * 2 - 1; }
    else if (y < -.35) y = -.35 - (y + .35) * .25;
    const r = rnd(.82, 1.02), cx = x * r, cy = y * r, cz = z * r, sz = rnd(.28, .42), n = new THREE.Vector3(x, kind === 'cone' ? .25 : y, z).normalize();
    const t1 = new THREE.Vector3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).cross(n).normalize(), t2 = n.clone().cross(t1);
    const b = pos.length / 3, u0 = Math.floor(rnd(0, 2)) * .5, v0 = Math.floor(rnd(0, 2)) * .5;
    for (const [a1, a2, uu, vv] of [[-1, -1, 0, 0], [1, -1, .5, 0], [1, 1, .5, .5], [-1, 1, 0, .5]]) {
      pos.push(cx + (t1.x * a1 + t2.x * a2) * sz / 2, cy + (t1.y * a1 + t2.y * a2) * sz / 2, cz + (t1.z * a1 + t2.z * a2) * sz / 2); nor.push(n.x, n.y, n.z); uv.push(u0 + uu, v0 + vv); }
    idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  FOL.set(kind, g); return g;
}
function grassTex() {
  return tex(1024, 1024, g => {   // 8 m tile: mowing stripes, colour patches, blade noise
    g.fillStyle = '#46612e'; g.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,220,.04)' : 'rgba(0,20,0,.04)'; g.fillRect(i * 256, 0, 256, 1024); }
    for (let i = 0; i < 40; i++) { const x = rnd(0, 1024), y = rnd(0, 1024), r = rnd(40, 160), gr = g.createRadialGradient(x, y, 0, x, y, r); const c = Math.random() < .5 ? '90,110,40' : '30,60,25'; gr.addColorStop(0, `rgba(${c},.18)`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
    for (let i = 0; i < 160000; i++) { g.fillStyle = `hsla(${rnd(75, 110)} ${rnd(25, 50)}% ${rnd(16, 46)}% / .55)`; g.fillRect(rnd(0, 1024), rnd(0, 1024), 1, rnd(2, 5)); }
  }, 8);
}
function concPair() {
  const W = 1024, H = 1024;   // 3.6 m slab between saw-cut joints
  const draw = mode => g => {
    g.fillStyle = mode === 1 ? '#c8c8c8' : mode === 2 ? '#dcdcdc' : '#a29e96'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 2600; i++) { const y = rnd(0, H); g.fillStyle = mode === 0 ? `rgba(${Math.random() < .5 ? '60,58,54' : '240,236,228'},${rnd(.02, .05)})` : `rgba(${Math.random() < .5 ? '90,90,90' : '255,255,255'},${rnd(.05, .12)})`; g.fillRect(0, y, W, rnd(1, 2)); }   // broom finish
    if (mode === 0) { for (let i = 0; i < 14000; i++) { g.fillStyle = `rgba(${Math.random() < .5 ? '40,40,38' : '235,232,226'},${rnd(.02, .06)})`; g.fillRect(rnd(0, W), rnd(0, H), rnd(1, 3), rnd(1, 3)); }
      for (let i = 0; i < 6; i++) { const gr = g.createRadialGradient(rnd(0, W), rnd(0, H), 0, rnd(0, W), rnd(0, H), rnd(120, 300)); gr.addColorStop(0, 'rgba(70,66,60,.08)'); gr.addColorStop(1, 'rgba(70,66,60,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, H); } }
    g.fillStyle = mode === 1 ? '#000' : mode === 2 ? '#fff' : 'rgba(48,46,42,.75)'; g.fillRect(0, 0, W, 5); g.fillRect(0, 0, 5, H);   // joints
  };
  return [tex(W, H, draw(0), 3.6), tex(W, H, draw(1), 3.6, 3.6, false), tex(W, H, draw(2), 3.6, 3.6, false)];
}

// style: { brick: 'charcoal'|'red'|'tan'|'white', mortar, siding, batten, shingle: 'charcoal'|'weathered', trim }
export function exteriorMaterials(style = {}) {
  const [brick, brickB, brickR] = style.id ? [] : brickPair(style.brick, style.mortar), [sid, sidB, sidR] = style.sidingLap ? lapPair(style.siding) : sidingPair(style.siding, style.batten);
  // sidingLap / siding2Lap: horizontal lap boards instead of board and batten (exterior elevations use both)
  const [sid2, sid2B, sid2R] = style.siding2Lap ? lapPair(style.siding2 ?? style.siding) : sidingPair(style.siding2 ?? style.siding, style.batten2 ?? style.batten);
  const [sh, shB, shR] = shinglePair();
  const S = (n, m, nS = 1) => ({ map: scan(n + '_c', m), normalMap: scan(n + '_n', m, false), normalScale: new THREE.Vector2(nS, nS), roughnessMap: scan(n + '_r', m, false), roughness: 1 });
  // the brick scan holds ~8.8 bricks x 16 courses: 1.9 m wide x 1.1 m tall at US modular brick size
  const bk = (n, srgb) => { const t = scan(n, 1, srgb); t.repeat.set(1 / 1.9, 1 / 1.1); return t; };
  const brickS = style.id ? { map: bk('brick-' + style.id), normalMap: bk('brick_n', false), normalScale: new THREE.Vector2(1.2, 1.2), roughnessMap: bk('brick_r', false), roughness: 1, ...(style.brickTint != null ? { color: style.brickTint } : {}) } : null;   // brickTint: warm or darken the scanned brick
  const m = o => new THREE.MeshStandardMaterial({ roughness: 1, ...o });
  const glass = c => new THREE.MeshStandardMaterial({ color: c, metalness: .6, roughness: .04, envMapIntensity: 1.4 });
  const F = {
    brick: brickS ? m(brickS) : m({ map: brick, bumpMap: brickB, bumpScale: 3.2, roughnessMap: brickR }),
    siding: m({ map: sid, bumpMap: sidB, bumpScale: 2.2, roughnessMap: sidR }),
    siding2: m({ map: sid2, bumpMap: sid2B, bumpScale: 2.2, roughnessMap: sid2R }),
    stone: m(S('stone', 1.6, 1.3)),
    shingle: m({ map: sh, bumpMap: shB, bumpScale: 2.6, roughnessMap: shR, side: THREE.DoubleSide }),
    trim: m({ color: style.trim ?? 0x1b1c1d, roughness: .55 }),
    soffit: m({ color: 0x2b2d2f, roughness: .9, side: THREE.DoubleSide }),
    lit: glass(0x0b1218),
    litDim: glass(0x0e151c),
    garage: m({ color: style.garage ?? 0x2b2d30, roughness: .55, metalness: .1 })
  };
  // style.scan (opt-in per plan or elevation): real scanned cladding in place of the procedural finish
  // { brick|stone|siding|siding2: [texture, width m, height m, normal scale, tint] } -> tex/<texture>_c|_n|_r.webp
  for (const [k, [n, w, h = w, nS = 1, tint]] of Object.entries(style.scan || {})) {
    const t = (sfx, srgb) => { const x = scan(n + sfx, 1, srgb); x.repeat.set(1 / w, 1 / h); return x; };
    F[k] = m({ map: t('_c'), normalMap: t('_n', false), normalScale: new THREE.Vector2(nS, nS), roughnessMap: t('_r', false), ...(tint != null ? { color: tint } : {}) });
  }
  if (style.facadeOnly) return F;   // switching exterior elevations only needs new wall, roof and trim finishes
  return { ...F,
    lawn: lawnMat(m({ map: scan('lawn_c', 1.8), normalMap: scan('lawn_n', 1.8, false), normalScale: new THREE.Vector2(.7, .7), roughnessMap: scan('lawn_r', 1.8, false), transparent: true })),
    drive: m({ map: scan('drive_c', 2.4), normalMap: scan('drive_n', 2.4, false), normalScale: new THREE.Vector2(.6, .6), roughnessMap: scan('conc_r', 2.4, false), transparent: true }),
    mulch: m({ map: scan('mulch_c', .9), normalMap: scan('mulch_n', .9, false), normalScale: new THREE.Vector2(1.2, 1.2), roughness: 1, transparent: true }),
    leaves: m({ map: leafCards(), alphaTest: .45, side: THREE.DoubleSide, roughness: .75, transparent: false }),
    leafCore: m({ color: 0x1f3317, roughness: 1 }),
    shrub: m({ color: 0x2c4220, roughness: .85, bumpMap: leafBump(), bumpScale: 4, transparent: true }),
    shrub2: m({ color: 0x3e5c29, roughness: .85, bumpMap: leafBump(), bumpScale: 4, transparent: true }),
    bark: m({ color: 0x4a3626, roughness: 1, transparent: true }),
    fixture: m({ color: 0x1c1c1c, roughness: .5 }),
    contact: new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, depthWrite: false }),
    _style: style
  };
}

/* soft ground shadow where the house and plantings meet the lawn and drive (baked contact / ambient occlusion) */
export function contactShadow(X, polys, dots = []) {
  const xs = polys.flat().map(p => wx(p[0])), zs = polys.flat().map(p => wz(p[1]));
  const pad = 3, x0 = Math.min(...xs) - pad, x1 = Math.max(...xs) + pad, z0 = Math.min(...zs) - pad, z1 = Math.max(...zs) + pad;
  const N = 1024, sx = N / (x1 - x0), sz = N / (z1 - z0), c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d');
  const path = poly => { g.beginPath(); poly.forEach(([x, y], i) => { const X = (wx(x) - x0) * sx, Z = (wz(y) - z0) * sz; i ? g.lineTo(X, Z) : g.moveTo(X, Z); }); g.closePath(); };
  g.filter = `blur(${Math.round(.45 * sx)}px)`; g.fillStyle = 'rgba(0,0,0,.75)'; polys.forEach(p => { path(p); g.fill(); });
  g.filter = `blur(${Math.round(.12 * sx)}px)`; g.fillStyle = 'rgba(0,0,0,.6)'; polys.forEach(p => { path(p); g.fill(); });
  g.filter = `blur(${Math.round(.18 * sx)}px)`; for (const [x, z, r] of dots) { g.fillStyle = 'rgba(0,0,0,.55)'; g.beginPath(); g.arc((x - x0) * sx, (z - z0) * sz, r * sx, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); X.contact.alphaMap = t; X.contact.needsUpdate = true;
  const geo = new THREE.PlaneGeometry(x1 - x0, z1 - z0); geo.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geo, X.contact); mesh.position.set((x0 + x1) / 2, -.278, (z0 + z1) / 2); mesh.renderOrder = 1; return mesh;
}

/* physically based sky (three.js Sky) baked into an environment map, so glass and finishes reflect the real sky */
export function skyEnvironment(renderer, sunDir, Sky) {
  const sky = new Sky(); sky.scale.setScalar(1000);
  const u = sky.material.uniforms; u.turbidity.value = 5; u.rayleigh.value = 1.4; u.mieCoefficient.value = .004; u.mieDirectionalG.value = .82;
  u.sunPosition.value.copy(sunDir).normalize();
  const sc = new THREE.Scene(); sc.add(sky);
  const pm = new THREE.PMREMGenerator(renderer); const env = pm.fromScene(sc, 0, .1, 1500).texture; pm.dispose();
  return env;
}

/* planar UVs in metres so textures keep their real-world scale on every piece */
function metricUV(geo, uAxis = 'x', vAxis = 'y', ou = 0, ov = 0) {
  const p = geo.attributes.position, nm = geo.attributes.normal, uv = new Float32Array(p.count * 2), side = uAxis === 'x' ? 'z' : 'x';
  for (let i = 0; i < p.count; i++) { const v = { x: p.getX(i), y: p.getY(i), z: p.getZ(i) };
    // faces turned along the u axis (wall returns, column sides) run u along their own width instead of stretching one texel
    const u = nm && Math.abs(uAxis === 'x' ? nm.getX(i) : nm.getZ(i)) > .5 ? v[side] : v[uAxis];
    uv[i * 2] = u + ou; uv[i * 2 + 1] = v[vAxis] + ov; }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return geo;
}
function inside(pt, poly) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > pt[1]) !== (yj > pt[1]) && pt[0] < (xj - xi) * (pt[1] - yi) / (yj - yi) + xi) c = !c; } return c; }

/* one floor's exterior skin: follows every exterior wall, outside face, full storey height */
export function buildShell(def, X, cladding, y0, yTop, winTop) {
  const style = X._style || {};
  const G = new THREE.Group(), posts = new Set(), spots = [];   // spots: every window and glazed door, for dusk light spill
  G.userData.spots = spots;   // one corner post per corner: two coincident posts flicker where brick meets siding
  for (const w of def.walls.filter(w => w.ext)) {
    const y1 = w.top ?? yTop;   // per-wall override, e.g. a tall entry tower
    const [x1, yA] = w.a, [x2, yB] = w.b;
    const ax = wx(x1), az = wz(yA), bx = wx(x2), bz = wz(yB);
    const len = Math.hypot(bx - ax, bz - az); if (len < .05) continue;
    const ang = Math.atan2(bz - az, bx - ax);
    // outward side: test a point just off the wall's midpoint
    const mx = (x1 + x2) / 2, my = (yA + yB) / 2, nx = -(yB - yA), ny = (x2 - x1), nl = Math.hypot(nx, ny) || 1;
    const out = inside([mx + nx / nl * 3, my + ny / nl * 3], def.polygon) ? -1 : 1;
    const seg = new THREE.Group(); seg.position.set(ax, 0, az); seg.rotation.y = -ang; G.add(seg);
    const off = out * (.11 + .03), T = .06;
    const horiz = yA === yB, vert = x1 === x2;
    const toT = v => horiz ? Math.abs(wx(v) - ax) : vert ? Math.abs(wz(v) - az) : v * len;
    const ops = (w.open || []).map(([f, t, k, opt]) => { const a = toT(f), b = toT(t); return [Math.min(a, b), Math.max(a, b), k, opt || {}]; }).sort((p, q) => p[0] - q[0]);
    const wallMat = w.clad ? X[w.clad] : cladding, wain = w.wain || 0, cap = w.cap;
    const piece = (s, e, b, t, mat = wallMat) => { if (e - s < .01 || t - b < .01) return;
      if (wain && mat === wallMat && b < wain) { piece(s, e, b, Math.min(t, wain), X.stone); if (t > wain) piece(s, e, wain, t); return; }
      if (cap && mat === wallMat && t > cap[0]) { if (b < cap[0]) piece(s, e, b, cap[0]); piece(s, e, Math.max(b, cap[0]), t, X[cap[1]] || X.trim); return; }   // cap: [height, cladding] a different finish above that height (the header band over garage doors)
      const g = new THREE.BoxGeometry(e - s + (mat === wallMat || mat === X.stone ? .06 : 0), t - b, T); g.translate((s + e) / 2, (b + t) / 2, 0); metricUV(g, 'x', 'y', ax * .37 + az * .61, 0);
      const o = new THREE.Mesh(g, mat); o.position.z = off; o.castShadow = o.receiveShadow = true; seg.add(o); };
    const box = (x0, x1, b, t, z, d, mat) => { const g = new THREE.BoxGeometry(x1 - x0, t - b, d); g.translate((x0 + x1) / 2, (b + t) / 2, 0); if (mat.map) metricUV(g, 'x', 'y', 0, 0); const o = new THREE.Mesh(g, mat); o.position.z = off + out * z; o.castShadow = o.receiveShadow = true; seg.add(o); return o; };
    const glass = (s, e, b, t, mat = X.lit, mid = true) => { const g = new THREE.BoxGeometry(e - s, t - b, .02); g.translate((s + e) / 2, (b + t) / 2, 0); const o = new THREE.Mesh(g, mat); o.position.z = off - out * .01; seg.add(o);
      const f = .05; for (const [px, py, pw, ph] of [[s, b, e - s, f], [s, t - f, e - s, f], [s, b, f, t - b], [e - f, b, f, t - b], ...(mid ? [[(s + e) / 2 - .02, b, .04, t - b]] : [])]) { const fg = new THREE.BoxGeometry(pw, ph, .09); fg.translate(px + pw / 2, py + ph / 2, 0); const fo = new THREE.Mesh(fg, X.trim); fo.position.z = off; seg.add(fo); } };
    // front entry: cased opening, a real door slab (stained wood with a 3x2 lite and raised panels, or a black full-lite door), lever, threshold and a divided transom
    const dlit = () => X.dlit || (X.dlit = X.lit.clone());   // door lites: their own glass so they can glow at dusk while windows turn clear
    const entryDoor = (s, e, top, opt) => {
      const wood = (opt.door ?? style.door) === 'wood', dTop = top - .37, fr = .05, cx = (s + e) / 2;
      if (wood && !X.door) { const mp = scan('walnutv_c', .9); X.door = new THREE.MeshStandardMaterial({ map: mp, color: style.doorTint ?? 0xc9876a, roughness: .42 }); }
      const slab = wood ? X.door : X.trim;
      box(s - .08, s + .005, 0, top + .1, .045, .05, X.trim); box(e - .005, e + .08, 0, top + .1, .045, .05, X.trim);   // casing legs
      box(s - .11, e + .11, top + .1, top + .22, .05, .07, X.trim); box(s - .13, e + .13, top + .22, top + .25, .06, .1, X.trim);   // head casing + drip cap
      box(s, s + fr, 0, top, 0, .12, X.trim); box(e - fr, e, 0, top, 0, .12, X.trim); box(s, e, top - fr, top, 0, .12, X.trim);   // jambs and head
      box(s, e, dTop, dTop + .06, 0, .12, X.trim);   // transom bar
      const ts = s + fr, te = e - fr, tn = wood ? 3 : 1; const tg = new THREE.BoxGeometry(te - ts, top - fr - dTop - .06, .015); tg.translate(cx, (dTop + .06 + top - fr) / 2, 0); const to = new THREE.Mesh(tg, X.lit); to.position.z = off - out * .01; seg.add(to);
      for (let i = 1; i < tn; i++) box(ts + (te - ts) * i / tn - .012, ts + (te - ts) * i / tn + .012, dTop + .06, top - fr, 0, .05, X.trim);
      const ds = s + fr + .004, de = e - fr - .004, dh = dTop - .004;
      box(ds, de, 0, dh, -.01, .045, slab);   // door slab, set just inside the casing
      if (wood) { const ls = ds + .12, le = de - .12, lb = dh - .66, lt = dh - .14;
        box(ls, le, lb, lt, .014, .006, dlit());
        for (const f of [1 / 3, 2 / 3]) box(ls + (le - ls) * f - .014, ls + (le - ls) * f + .014, lb, lt, .016, .012, X.door);
        box(ls, le, (lb + lt) / 2 - .014, (lb + lt) / 2 + .014, .016, .012, X.door);
        box(ds + .06, de - .06, lb - .1, lb - .06, .03, .05, X.door);   // dentil shelf under the lites
        const pw = (de - ds - .3) / 2; for (const x0 of [ds + .12, ds + .18 + pw]) box(x0, x0 + pw, .2, lb - .26, .012, .02, X.door); }   // raised panels
      else if (opt.door === 'solid') { const ph = (dh - .5) / 3; for (let k = 0; k < 3; k++) { const pb = .2 + k * (ph + .05); box(ds + .13, de - .13, pb, pb + ph, .012, .008, X.garage); } }   // three flat panels, no glass
      else { box(ds + .1, de - .1, .16, dh - .12, .012, .006, dlit()); }   // full lite
      const hx = de - .085; box(hx - .018, hx + .018, .93, 1.13, .03, .03, X.fixture); box(hx - .1, hx + .01, 1.0, 1.03, .06, .03, X.fixture); box(hx - .015, hx + .015, 1.22, 1.26, .03, .03, X.fixture);   // escutcheon, lever, deadbolt
      box(s - .04, e + .04, 0, .025, .02, .16, X.trim);   // threshold
    };
    let cur = 0;
    for (const [s, e, k, opt] of ops) {
      piece(cur, s, y0, y1);
      if (['window', 'windowLow', 'windowHigh', 'front', 'slider', 'double'].includes(k)) spots.push({ seg, x: (s + e) / 2, w: e - s, z: off, out, low: ['front', 'slider', 'double'].includes(k) });
      if (k === 'window' || k === 'windowLow' || k === 'windowHigh') { const sill = opt.sill ?? (k === 'window' ? .9 : k === 'windowHigh' ? 1.75 : .5), top = opt.top ?? winTop; piece(s, e, y0, sill); piece(s, e, top, y1); glass(s, e, sill, top, Math.random() < .5 ? X.lit : X.litDim, opt.mid ?? true);
        if (opt.awning) { const aw = e - s + .5, ag = new THREE.BoxGeometry(aw, .04, .62); ag.rotateX(out * .42); ag.translate((s + e) / 2, top + .42, 0); const ao = new THREE.Mesh(ag, X.trim); ao.position.z = off + out * .3; ao.castShadow = true; seg.add(ao);   // standing-seam shed awning on two brackets
          for (const bx of [s - .12, e + .12]) { box(bx - .03, bx + .03, top + .12, top + .5, .03, .05, X.trim); const bg = new THREE.BoxGeometry(.05, .05, .52); bg.rotateX(-out * .62); bg.translate(bx, top + .3, 0); const bo = new THREE.Mesh(bg, X.trim); bo.position.z = off + out * .24; seg.add(bo); } }
        if (opt.rail) { const rg = new THREE.BoxGeometry(e - s, .05, .09); rg.translate((s + e) / 2, (sill + top) / 2, 0); const ro = new THREE.Mesh(rg, X.trim); ro.position.z = off; seg.add(ro); }   // meeting rail: the two-over-two look of a pair of single-hung units
        if (opt.casing != null) { const cm = (X._casing ??= {})[opt.casing] ??= new THREE.MeshStandardMaterial({ color: opt.casing, roughness: .6 }), cw = .09;   // painted flat casing round the window (e.g. white trim on dark siding)
          for (const [bx0, bx1, by0, by1] of [[s - cw, s, sill - cw, top + cw], [e, e + cw, sill - cw, top + cw], [s, e, top, top + cw], [s, e, sill - cw, sill]]) { const cg = new THREE.BoxGeometry(bx1 - bx0, by1 - by0, .05); cg.translate((bx0 + bx1) / 2, (by0 + by1) / 2, 0); const co = new THREE.Mesh(cg, cm); co.position.z = off + out * .03; seg.add(co); } }
        const sg = new THREE.BoxGeometry(e - s + .12, .06, .14); sg.translate((s + e) / 2, sill - .03, 0); const so = new THREE.Mesh(sg, X.trim); so.position.z = off + out * .04; seg.add(so); }
      else if (k === 'garage') { piece(s, e, 2.3, y1); const g = new THREE.BoxGeometry(e - s, 2.3 - y0, .05); g.translate((s + e) / 2, (2.3 + y0) / 2, 0);   // door runs down to grade so no darker band shows below it
        const o = new THREE.Mesh(g, X.garage); o.position.z = off - out * .015; o.castShadow = true; seg.add(o);
        const gl = X._gGlass ??= new THREE.MeshStandardMaterial({ color: 0x9aa6ae, metalness: .5, roughness: .12, envMapIntensity: 1.2 });   // garage lites read as light reflective glass in daylight
        const gbox = (x0, x1, y0_, y1_, d, mat) => { const bg = new THREE.BoxGeometry(x1 - x0, y1_ - y0_, d); bg.translate((x0 + x1) / 2, (y0_ + y1_) / 2, 0); const bo = new THREE.Mesh(bg, mat); bo.position.z = off; seg.add(bo); };
        if (opt.lites === 'top') {   // carriage-style: a row of small lites across the top section, raised panels below
          const n = Math.max(2, Math.round((e - s) / .52)), pw = (e - s - .1) / n;
          for (let i = 0; i < n; i++) { const x0 = s + .05 + pw * i; gbox(x0 + .06, x0 + pw - .06, 1.9, 2.12, .065, gl);
            for (let y = .1; y < 1.8; y += .46) gbox(x0 + .05, x0 + pw - .05, y + .05, y + .38, .056, X.garage); }
          for (let i = 1; i < n; i++) gbox(s + .05 + pw * i - .007, s + .05 + pw * i + .007, 0, 2.25, .068, X.trim); }
        else if (!opt.plain) { const gw = Math.min(.62, (e - s) * .26), gx = opt.glassAt === 'e' ? e - .2 - gw : s + .2; for (let y = .3; y < 2.2; y += .4) gbox(gx, gx + gw, y - .1, y + .12, .06, gl); }   // a column of tall glass lites at one side
        if (opt.casing != null) { const cm = (X._casing ??= {})[opt.casing] ??= new THREE.MeshStandardMaterial({ color: opt.casing, roughness: .6 }), cw = .1;
          for (const [x0, x1, y0_, y1_] of [[s - cw, s, 0, 2.3 + cw], [e, e + cw, 0, 2.3 + cw], [s, e, 2.3, 2.3 + cw]]) gbox(x0, x1, y0_, y1_, .06, cm); }
        if (opt.lites !== 'top') for (let y = .46; y < 2.2; y += .46) { const lg = new THREE.BoxGeometry(e - s - .1, .015, .07); lg.translate((s + e) / 2, y, 0); const lo = new THREE.Mesh(lg, X.trim); lo.position.z = off; seg.add(lo); } }
      else if (k === 'front') { const top = opt.top ?? 2.45;
        if (opt.hi) { const [hb, ht] = opt.hi; piece(s, e, top, hb); piece(s, e, ht, y1); glass(s, e, hb, ht, X.lit, false);   // tall entry: a window high over the door
          box(s - .05, e + .05, hb - .07, hb, .05, .12, X.trim); }
        else piece(s, e, top, y1);
        entryDoor(s, e, top, opt); }
      else if (k === 'double') { piece(s, e, 2.45, y1); glass(s, e, 0, 2.45, X.lit); }
      else if (k === 'slider') { piece(s, e, 2.35, y1); glass(s, e, 0, 2.35, X.litDim); }
      else { piece(s, e, 2.1, y1); glass(s, e, 0, 2.1, X.litDim); }
      cur = e;
    }
    piece(cur, len, y0, y1);
    // corner posts: close the gap the outward-offset skin leaves at every outside corner
    for (const [px, pz] of [[ax, az], [bx, bz]]) { const key = px.toFixed(2) + ',' + pz.toFixed(2); if (posts.has(key)) continue; posts.add(key); const cp = new THREE.Mesh(new THREE.BoxGeometry(.36, y1 - y0, .36), wallMat); cp.position.set(px, (y0 + y1) / 2, pz); cp.castShadow = cp.receiveShadow = true; metricUV(cp.geometry, 'x', 'y', 0, 0); G.add(cp); }
    // trim band at the top of the storey
    if (w.belt) { const bb = new THREE.BoxGeometry(len + .08, .14, .05); bb.translate(len / 2, w.belt, 0); metricUV(bb, 'x', 'y', 0, 0); const bo = new THREE.Mesh(bb, wallMat); bo.position.z = off + out * .04; bo.castShadow = bo.receiveShadow = true; seg.add(bo); }   // belt: a trim board across the wall at that height
    if (w.band !== 0) { const tb = new THREE.BoxGeometry(len + .1, .14, .1); tb.translate(len / 2, y1 - .07, 0); const to = new THREE.Mesh(tb, X.trim); to.position.z = off + out * .02; seg.add(to); }   // band: 0 where the cladding runs on up into a gable with no frieze (white brick gables)
  }
  return G;
}

const EAVE = .404;   // the shallowest pitch used (22 degrees): sets one eave height that clears the walls under every roof
/* hip roof over a plan rectangle (plan px), eave at baseY, pitch in degrees, overhang in metres */
export function hipRoof(X, [x1, y1, x2, y2], baseY, pitch = 22, oh = .45, opt = {}) {
  const a = Math.min(wx(x1), wx(x2)) - oh, b = Math.max(wx(x1), wx(x2)) + oh, c = Math.min(wz(y1), wz(y2)) - oh, d = Math.max(wz(y1), wz(y2)) + oh;
  const W = b - a, D = d - c, t = Math.tan(pitch * Math.PI / 180), cx = (a + b) / 2, cz = (c + d) / 2;
  const by = baseY + .03 - Math.max(0, oh - .22) * EAVE, P = [], gable = opt.gable;   // fascia line set by the overhang alone (shared by every roof on a floor), high enough that the roof clears the wall top and its trim band at the cladding face   // gable: 'front' (gable end faces the street) | 'both'
  let ridge;
  if (gable) { const h = by + W / 2 * t; ridge = [[cx, h, gable === 'both' ? c : Math.min(c + W / 2, d)], [cx, h, d]];
    if (gable !== 'both') P.push([[a, by, c], [b, by, c], ridge[0]]);
    P.push([[a, by, d], [a, by, c], ridge[0], ridge[1]], [[b, by, c], [b, by, d], ridge[1], ridge[0]]); }
  else if (D >= W) { const h = by + W / 2 * t; ridge = [[cx, h, c + W / 2], [cx, h, d - W / 2]];
    P.push([[a, by, c], [b, by, c], ridge[0]], [[b, by, d], [a, by, d], ridge[1]], [[a, by, d], [a, by, c], ridge[0], ridge[1]], [[b, by, c], [b, by, d], ridge[1], ridge[0]]); }
  else { const h = by + D / 2 * t; ridge = [[a + D / 2, h, cz], [b - D / 2, h, cz]];
    P.push([[a, by, d], [a, by, c], ridge[0]], [[b, by, c], [b, by, d], ridge[1]], [[a, by, c], [b, by, c], ridge[1], ridge[0]], [[b, by, d], [a, by, d], ridge[0], ridge[1]]); }
  const G = new THREE.Group();
  for (const face of P) {
    const v = face.map(p => new THREE.Vector3(...p));
    const e = v[1].clone().sub(v[0]).normalize(), n = v[2].clone().sub(v[0]).cross(e).normalize().negate(), up = n.clone().cross(e).normalize();
    const pos = [], uv = [];
    const tri = face.length === 3 ? [[0, 1, 2]] : [[0, 1, 2], [0, 2, 3]];
    for (const tr of tri) for (const i of tr) { pos.push(v[i].x, v[i].y, v[i].z); const r = v[i].clone().sub(v[0]); uv.push(r.dot(e), r.dot(up)); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, X.shingle); m.castShadow = m.receiveShadow = true; G.add(m);
  }
  // fascia + soffit (gable ends get rake boards and a filled triangle instead)
  const ends = gable === 'both' ? [d, c] : gable ? [d] : [];
  for (const [p, q] of [[[a, c], [b, c]], [[b, c], [b, d]], [[b, d], [a, d]], [[a, d], [a, c]]]) {
    if (p[1] === q[1] && ends.includes(p[1])) continue;
    const L = Math.hypot(q[0] - p[0], q[1] - p[1]); const f = new THREE.Mesh(new THREE.BoxGeometry(L + .04, .2, .05), X.trim);
    f.position.set((p[0] + q[0]) / 2, by - .1, (p[1] + q[1]) / 2); f.rotation.y = -Math.atan2(q[1] - p[1], q[0] - p[0]); f.castShadow = true; G.add(f);
  }
  const h = by + W / 2 * t, endMat = X[opt.end] || X.siding;
  for (const z of ends) {
    const s = z === d ? 1 : -1, zw = z - s * (oh - .17), l = a + oh,   // gable face flush with the cladding's outer face (shell skin sits .14-.17 m out from the plan line)
      r = b - oh, roofAt = x => by + Math.min(x - a, b - x) * t - .03, wt = opt.wallTop ?? baseY;
    const ring = [[l, wt], [r, wt], [r, roofAt(r)], [cx, roofAt(cx)], [l, roofAt(l)]], pts = [];
    for (const [i, j, k] of [[0, 1, 2], [0, 2, 4], [2, 3, 4]]) for (const q of (s > 0 ? [i, j, k] : [i, k, j])) pts.push(ring[q]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts.flatMap(([x, y]) => [x, y, zw]), 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(pts.flatMap(([x, y]) => [x, y]), 2)); g.computeVertexNormals();
    const tri = new THREE.Mesh(g, endMat); tri.castShadow = tri.receiveShadow = true; G.add(tri);
    const fr = new THREE.Mesh(new THREE.BoxGeometry(r - l, .05, .45), X.soffit); fr.position.set(cx, wt - .025, zw - s * .24); G.add(fr);   // underside return: closes the gap where the wall below steps back (the wall's own trim band does the frieze)
    const L = Math.hypot(W / 2, h - by), ang = Math.atan2(h - by, W / 2);   // h already measured from the shared eave line
    for (const k of [-1, 1]) { const rk = new THREE.Mesh(new THREE.BoxGeometry(L + .06, .22, .06), X.trim); rk.position.set(cx + k * W / 4, (by + h) / 2 - .08, z); rk.rotation.z = -k * ang; rk.castShadow = true; G.add(rk); }
  }
  // soffit only under eaves: on a gable end it stops at the wall face instead of sticking out below the gable as a dark ledge
  const s0 = ends.includes(c) ? c + oh - .17 : c, s1 = ends.includes(d) ? d - oh + .17 : d;
  const so = new THREE.Mesh(new THREE.PlaneGeometry(W, s1 - s0), X.soffit); so.rotation.x = Math.PI / 2; so.position.set(cx, by - .2, (s0 + s1) / 2); G.add(so);
  return G;
}

/* real grass: tufts of tapered blades standing up off the lawn, one instanced draw call around the house.
   Blade normals point up so they light like the turf beneath; tufts thin out toward the edge so there is no hard line. */
function grassField(y, keep, x1, z1, x2, z2, cx1, cz1, cx2, cz2) {
  const B = 4, pos = [], col = [], nrm = [], c0 = new THREE.Color('hsl(96, 38%, 11%)'), c1 = new THREE.Color('hsl(84, 36%, 29%)');
  for (let k = 0; k < B; k++) {   // one tuft: six blades, each a bent two-triangle strip
    const a = rnd(0, 6.28), r = rnd(0, .042), bx = Math.cos(a) * r, bz = Math.sin(a) * r, h = rnd(.55, 1), w = rnd(.007, .0105), la = rnd(0, 6.28), lean = rnd(.15, .4) * h;
    const px = -Math.sin(la) * w, pz = Math.cos(la) * w, lx = Math.cos(la), lz = Math.sin(la);
    const P = [[bx - px, 0, bz - pz], [bx + px, 0, bz + pz], [bx - px * .6 + lx * lean * .35, h * .55, bz - pz * .6 + lz * lean * .35], [bx + px * .6 + lx * lean * .35, h * .55, bz + pz * .6 + lz * lean * .35], [bx + lx * lean, h, bz + lz * lean]];
    const C = [0, 0, .55, .55, 1];
    for (const tri of [[0, 1, 2], [1, 3, 2], [2, 3, 4]]) for (const i of tri) { pos.push(...P[i]); const c = c0.clone().lerp(c1, C[i]); col.push(c.r, c.g, c.b); nrm.push(0, 1, 0); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92, side: THREE.DoubleSide });
  const D = 17, pts = [];   // tufts per m\u00b2 near the house (fewer, fuller tufts: about half the triangles of the first version)
  for (let x = x1; x < x2; x += 1 / Math.sqrt(D)) for (let z = z1; z < z2; z += 1 / Math.sqrt(D)) {
    const px = x + rnd(-.09, .09), pz = z + rnd(-.09, .09); if (!keep(px, pz)) continue;
    const edge = Math.min(px - x1, x2 - px, pz - z1, z2 - pz), f = Math.min(1, edge / 5);
    const far = Math.max(0, Math.max(cx1 - px, px - cx2, cz1 - pz, pz - cz2) - 6) / 14, keepP = Math.max(.3, 1 - far * .7);   // full density near the house, thinner (but wider tufts) further out
    if (rnd(0, 1) > f * keepP) continue;
    pts.push([px, pz, f, 1 / Math.sqrt(keepP)]);
  }
  for (let i = pts.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pts[i], pts[j]] = [pts[j], pts[i]]; }   // shuffled, so drawing fewer instances thins evenly
  const im = new THREE.InstancedMesh(g, mat, pts.length), o = new THREE.Object3D(), tint = new THREE.Color();
  pts.forEach(([px, pz, f, wide], i) => { o.position.set(px, y, pz); o.rotation.set(0, rnd(0, 6.28), 0); const s = rnd(.08, .13) * (.6 + .4 * f); o.scale.set(rnd(.9, 1.3) * wide, s, rnd(.9, 1.3) * wide); o.updateMatrix(); im.setMatrixAt(i, o.matrix);
    im.setColorAt(i, tint.setHSL(rnd(.2, .28), .3, rnd(.36, .5)).multiplyScalar(2)); });
  im.receiveShadow = true; im.castShadow = false; im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere();
  if (matchMedia('(pointer: coarse), (max-width: 860px)').matches) im.count = Math.round(pts.length * .62);   // phones: draw a thinner lawn
  return im;
}

/* site: lawn, drive, walk, beds, shrubs and a few young trees */
export function buildSite(X, site, foot = []) {
  const G = new THREE.Group(), y = -.31;
  const plane = (w, d, mat, x, z, yy = y, uvScale = 1) => { const g = new THREE.PlaneGeometry(w, d); g.rotateX(-Math.PI / 2); metricUV(g, 'x', 'z', 0, 0); const m = new THREE.Mesh(g, mat); m.position.set(x, yy, z); m.receiveShadow = true; G.add(m); return m; };
  plane(420, 420, X.lawn, 0, 6, y - .012);
  if (site) {   // plan-driven site: rectangles in plan px [x1,y1,x2,y2]
    const rect = ([x1, y1, x2, y2], mat, lift) => { const a = wx(Math.min(x1, x2)), b = wx(Math.max(x1, x2)), c = wz(Math.min(y1, y2)), d = wz(Math.max(y1, y2)); return plane(b - a, d - c, mat, (a + b) / 2, (c + d) / 2, y + lift); };
    (site.drives || []).forEach(r => rect(r, X.drive, .004));
    (site.walks || []).forEach(r => rect(r, X.drive, .022));
    for (const { rect: [x1, y1, x2, y2], n = 2 } of site.steps || []) {   // concrete steps from the porch (floor level) down to the walk, falling toward the street
      const a = wx(Math.min(x1, x2)), b = wx(Math.max(x1, x2)), c = wz(Math.min(y1, y2)), d = wz(Math.max(y1, y2)), td = (d - c) / n, rise = -y / (n + 1);
      for (let k = 0; k < n; k++) { const top = -rise * (k + 1), g = new THREE.BoxGeometry(b - a, top - y + .02, td * (k + 1)); metricUV(g, 'x', 'z', 0, 0);
        const m = new THREE.Mesh(g, X.drive); m.position.set((a + b) / 2, (top + y - .02) / 2, c + td * (k + 1) / 2); m.castShadow = m.receiveShadow = true; G.add(m); } }
    G.userData.dots = [];
    const lump = (x, yy, z, r, mat) => { const s = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), mat); s.position.set(x, yy, z); s.castShadow = s.receiveShadow = true; G.add(s); };
    const bush = (kind, x, yy, z, sx, sy, sz) => { const core = new THREE.Mesh(kind === 'cone' ? new THREE.ConeGeometry(.34, 1.85, 10) : new THREE.SphereGeometry(.8, 12, 8), X.leafCore); core.scale.set(sx, sy, sz); core.position.set(x, yy, z); const f = new THREE.Mesh(foliageGeo(kind), X.leaves); f.scale.set(sx, sy, sz); f.position.set(x, yy, z); f.rotation.y = rnd(0, 6.3); f.castShadow = core.castShadow = true; f.receiveShadow = true; G.add(core, f); };
    const round = (x, z, r) => { const w = r * rnd(1.15, 1.35); bush('round', x, y + w * .62, z, w, w * rnd(.72, .85), w); G.userData.dots.push([x, z, r * 1.15]); };
    const cone = (x, z, h) => { bush('cone', x, y + h / 2 + .05, z, h * .5, h / 2, h * .5); G.userData.dots.push([x, z, h * .3]); };
    for (const r of site.beds || []) {
      rect(r, X.mulch, .013);
      const [x1, y1, x2, y2] = r, along = Math.abs(wx(x2) - wx(x1)) >= Math.abs(wz(y2) - wz(y1)), L = along ? Math.abs(wx(x2) - wx(x1)) : Math.abs(wz(y2) - wz(y1));
      const n = Math.max(1, Math.round(L / 1.25));
      for (let i = 0; i < n; i++) { const f = (i + .5) / n, x = wx(x1 + (x2 - x1) * (along ? f : .5)), z = wz(y1 + (y2 - y1) * (along ? .5 : f));
        if ((i === 0 || i === n - 1) && n > 2) cone(x, z, 1.55); else round(x, z, rnd(.32, .45)); }
    }
    // grass blades everywhere the lawn shows: not on the drive, walks, beds, patios or under the house
    const box = ([x1, y1, x2, y2], pad) => [wx(Math.min(x1, x2)) - pad, wz(Math.min(y1, y2)) - pad, wx(Math.max(x1, x2)) + pad, wz(Math.max(y1, y2)) + pad];
    const rects = [...(site.drives || []).map(r => box(r, .03)), ...(site.walks || []).map(r => box(r, .03)), ...(site.steps || []).map(s => box(s.rect, .03)), ...(site.beds || []).map(r => box(r, .02))];
    const polys = foot.map(pl => pl.map(([px, py]) => [wx(px), wz(py)]));
    const inPoly = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, zi] = P[i], [xj, zj] = P[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
    const keep = (x, z) => !rects.some(([a, b, c, d]) => x > a && x < c && z > b && z < d) && !polys.some(P => inPoly(x, z, P));
    let bx1 = Infinity, bz1 = Infinity, bx2 = -Infinity, bz2 = -Infinity;
    for (const P of polys) for (const [x, z] of P) { bx1 = Math.min(bx1, x); bx2 = Math.max(bx2, x); bz1 = Math.min(bz1, z); bz2 = Math.max(bz2, z); }
    for (const [a, b, c, d] of rects) { bz2 = Math.max(bz2, d); }
    if (isFinite(bx1)) { const gr = grassField(y - .012, keep, bx1 - 24, bz1 - 16, bx2 + 24, bz2 + 10, bx1, bz1, bx2, bz2); G.add(gr); G.userData.grass = gr; }
    return G;
  }
  const gx1 = wx(205), gx2 = wx(483), front = wz(785);
  plane(gx2 - gx1, 11, X.drive, (gx1 + gx2) / 2, front + 5.5, y + .004);
  plane(1.3, 6.5, X.drive, wx(500), wz(700) + 3.2, y + .022);
  plane(.9, 3.1, X.mulch, wx(200), wz(700), y + .013);
  plane(3.4, 1.1, X.mulch, wx(540) + .9, wz(720), y + .013);
  const shrub = (x, z, r, mat) => { const s = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), mat); s.position.set(x, y + r * .75, z); s.scale.y = .85; s.castShadow = true; G.add(s); };
  [[wx(200), wz(690), .45], [wx(200), wz(720), .4], [wx(540), wz(712), .5], [wx(552), wz(735), .42]].forEach(([x, z, r], i) => shrub(x, z, r, i % 2 ? X.shrub : X.shrub2));
  const tree = (x, z, h) => { const t = new THREE.Mesh(new THREE.CylinderGeometry(.06, .09, h * .55, 8), X.bark); t.position.set(x, y + h * .27, z); t.castShadow = true; G.add(t);
    for (let i = 0; i < 6; i++) { const c = new THREE.Mesh(new THREE.IcosahedronGeometry(rnd(.45, .7), 0), i % 2 ? X.shrub : X.shrub2); c.position.set(x + rnd(-.4, .4), y + h * .55 + rnd(0, h * .4), z + rnd(-.4, .4)); c.castShadow = true; G.add(c); } };
  return G;
}

/* dusk sky dome */
export function buildSky(Sky, sunDir) {
  if (!Sky) return null;
  const sky = new Sky(); sky.scale.setScalar(450);
  const m = sky.material; m.transparent = true; m.depthWrite = false; m.uniforms.op = { value: 1 };
  m.fragmentShader = m.fragmentShader.replace('uniform vec3 up;', 'uniform vec3 up;\nuniform float op;').replace(/gl_FragColor = vec4\( retColor, 1\.0 \);/, 'gl_FragColor = vec4( retColor, op );');
  const u = m.uniforms; u.turbidity.value = 2.2; u.rayleigh.value = 2.6; u.mieCoefficient.value = .003; u.mieDirectionalG.value = .8; u.sunPosition.value.copy(sunDir).normalize();
  sky.renderOrder = -1; return sky;
}

export function buildGradientSky() {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, transparent: true,
    uniforms: { op: { value: 1 }, dusk: { value: 0 } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `uniform float op; uniform float dusk; varying vec3 vP;
      void main(){ float h = clamp(vP.y, -0.1, 1.0);
        // day blues, or the end of a sunset: deep indigo overhead, violet, then pink and peach at the horizon
        vec3 top = mix(vec3(0.13,0.36,0.78), vec3(0.07,0.07,0.24), dusk), mid = mix(vec3(0.33,0.57,0.89), vec3(0.27,0.18,0.47), dusk),
             low = mix(vec3(0.60,0.76,0.93), vec3(0.72,0.36,0.58), dusk), hor = mix(vec3(0.82,0.87,0.92), vec3(0.98,0.62,0.52), dusk);
        vec3 c = mix(hor, low, smoothstep(-0.02, 0.06 + 0.1 * dusk, h)); c = mix(c, mid, smoothstep(0.03 + 0.05 * dusk, 0.14 + 0.14 * dusk, h)); c = mix(c, top, smoothstep(0.14 + 0.08 * dusk, 0.45 + 0.1 * dusk, h));
        gl_FragColor = vec4(c, op); }`
  });
  const s = new THREE.Mesh(new THREE.SphereGeometry(180, 48, 24), mat); s.renderOrder = -1; return s;
}
