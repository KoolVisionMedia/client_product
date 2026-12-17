// Homefront dollhouse engine: builds a furnished, to-scale 3D model of a plan from traced floor-plan data.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
/* scanned furniture models (Poly Haven, CC0) in ./models; each kit function falls back to its built shape if a model is missing */
export const MODELS = {}; const GLB = new WeakMap();
export async function loadModels(names) {
  const gl = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), base = new URL('./models/', import.meta.url).href;
  await Promise.all(names.map(n => gl.loadAsync(base + (/\.glb$/.test(n) ? n : n + '.json')).then(g => { MODELS[n.replace(/\.glb$/, '')] = g.scene; }).catch(() => {})));
}
// clone a model, sit it on the floor centred, and scale it so its width (x) or height (y) matches; materials are cloned once per floor so floors fade independently
function fitModel(M, name, { w, h, d }) {
  const src = MODELS[name]; if (!src) return null;
  if (!GLB.has(M)) GLB.set(M, new Map()); const cache = GLB.get(M), o = src.clone(true);
  o.traverse(c => { if (!c.isMesh) return; const k = name + ':' + c.material.uuid;
    if (!cache.has(k)) { const m = c.material.clone(); m.envMapIntensity = .42;
      if (/_pot$/.test(m.name)) { m.map = null; m.roughnessMap = m.metalnessMap = null; m.color.set(0xe9e5dd); m.roughness = .45; m.metalness = 0; }   // white ceramic planters, as in the finished homes
      cache.set(k, m); M['glb_' + cache.size + '_' + name] = m; }
    c.material = cache.get(k); c.castShadow = c.receiveShadow = true; c.userData.model = true; });
  const b = new THREE.Box3().setFromObject(o), sz = b.getSize(new THREE.Vector3());
  const s = h ? h / sz.y : w ? w / sz.x : d / sz.z; o.scale.setScalar(s);
  const c = b.getCenter(new THREE.Vector3()); o.position.set(-c.x * s, -b.min.y * s, -c.z * s);
  return new THREE.Group().add(o);
}
/* a generated sofa model (they are built facing +X) turned to face +Z like the kit and sized to true dimensions: w wide, d deep, h tall */
function fitSofa(M, name, w, d, h = .84, ry = -Math.PI / 2) {
  const m = fitModel(M, name, { h: 1 }); if (!m) return null;
  m.rotation.y = ry; const g = new THREE.Group().add(m);
  const sz = new THREE.Box3().setFromObject(g).getSize(new THREE.Vector3()); g.scale.set(w / sz.x, h / sz.y, d / sz.z);
  return new THREE.Group().add(g);
}

/* fewer draw calls: merge a furniture piece's small static parts into one mesh per material (shaker frames, spokes, legs...).
   Skips scanned models, transparent glow planes, lights and anything marked loose (bar stools, decor) so toggles still work. */
export function mergeStatic(o) {
  o.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(o.matrixWorld).invert(), groups = new Map();
  o.traverse(c => { if (!c.isMesh || Array.isArray(c.material) || c.material.transparent || c.userData.model || c.userData.noShadow) return;
    for (let p = c; p && p !== o; p = p.parent) if (p.userData.loose) return;
    const k = c.material.uuid; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(c); });
  for (const list of groups.values()) {
    if (list.length < 2) continue;
    const geos = list.map(c => { let g = c.geometry.index ? c.geometry.toNonIndexed() : c.geometry.clone(); const n = new THREE.BufferGeometry();
      n.setAttribute('position', g.attributes.position); if (!g.attributes.normal) g.computeVertexNormals(); n.setAttribute('normal', g.attributes.normal);
      n.setAttribute('uv', g.attributes.uv || new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
      return n.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, c.matrixWorld)); });
    const merged = mergeGeometries(geos); if (!merged) continue;
    list.forEach(c => c.parent.remove(c)); const mm = new THREE.Mesh(merged, list[0].material); mm.castShadow = mm.receiveShadow = true; o.add(mm);
  }
  return o;
}

// Plan coordinates are pixels on the traced plan sheet. configure() sets metres-per-pixel and the pixel at the world origin.
let S = 0.0366, OX = 380, OY = 470;
export function configure(scale, ox, oy) { S = scale; OX = ox; OY = oy; }
export const wx = x => (x - OX) * S;
export const wz = y => (y - OY) * S;

/* ---------------- procedural textures ---------------- */
function canvasTex(w, h, draw, repeatMetres) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  t.repeat.set(1 / repeatMetres, 1 / repeatMetres);
  return t;
}
const rnd = (a, b) => a + Math.random() * (b - a);
function oakSet() {
  const N = 2048, rows = 14, rh = N / rows, boards = [];
  for (let r = 0; r < rows; r++) { let x = -rnd(0, 900); while (x < N) { const len = rnd(620, 1350); boards.push({ r, x, len, hue: rnd(29, 37), sat: rnd(30, 44), l: rnd(56, 71), k: Math.random(), knots: Math.random() < .35 ? [[rnd(.1, .9), rnd(.25, .75)]] : [] }); x += len; } }
  const grain = (g, b, y0, alpha, light) => {   // cathedral and straight grain following each board
    const n = 26; for (let i = 0; i < n; i++) { const yy = y0 + rnd(3, rh - 3), amp = rnd(1, 6), f = rnd(.004, .012), ph = rnd(0, 6);
      g.strokeStyle = light ? `rgba(255,255,255,${alpha * rnd(.4, 1)})` : `hsla(${b.hue} 40% ${b.l - rnd(10, 22)}% / ${alpha * rnd(.5, 1.2)})`; g.lineWidth = rnd(.5, 1.6);
      g.beginPath(); for (let x = 0; x <= b.len; x += 14) { const y = yy + Math.sin(x * f + ph) * amp; x ? g.lineTo(b.x + x, y) : g.moveTo(b.x + x, y); } g.stroke(); }
    for (const [u, v] of b.knots) { const kx = b.x + u * b.len, ky = y0 + v * rh; for (let i = 0; i < 6; i++) { g.strokeStyle = light ? 'rgba(255,255,255,.2)' : `hsla(${b.hue} 45% ${b.l - 28}% / .35)`; g.lineWidth = 1; g.beginPath(); g.ellipse(kx, ky, 6 + i * 5, 3 + i * 2, 0, 0, 7); g.stroke(); } }
  };
  const draw = mode => (g) => {   // 0 colour, 1 bump, 2 roughness
    g.fillStyle = mode === 1 ? '#9a9a9a' : mode === 2 ? '#808080' : '#c49a6c'; g.fillRect(0, 0, N, N);
    for (const b of boards) { const y0 = b.r * rh; g.save(); g.beginPath(); g.rect(b.x, y0, b.len, rh); g.clip();
      if (mode === 0) { const gr = g.createLinearGradient(b.x, 0, b.x + b.len, 0); gr.addColorStop(0, `hsl(${b.hue} ${b.sat}% ${b.l - 3}%)`); gr.addColorStop(.5, `hsl(${b.hue} ${b.sat}% ${b.l + 2}%)`); gr.addColorStop(1, `hsl(${b.hue + 1} ${b.sat}% ${b.l - 2}%)`); g.fillStyle = gr; g.fillRect(b.x, y0, b.len, rh); grain(g, b, y0, .22, false);
        for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(${Math.random() < .5 ? '255,255,255' : '60,35,15'},${rnd(.02, .06)})`; g.fillRect(b.x + rnd(0, b.len), y0 + rnd(0, rh), rnd(2, 10), 1); } }
      else if (mode === 1) { g.fillStyle = '#b4b4b4'; g.fillRect(b.x, y0, b.len, rh); grain(g, b, y0, .5, true); }
      else { const v = 110 + b.k * 50 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(b.x, y0, b.len, rh); grain(g, b, y0, .25, true); }
      g.restore();
      // eased edge + seam between boards
      g.fillStyle = mode === 0 ? 'rgba(70,42,20,.42)' : '#1c1c1c'; g.fillRect(b.x, y0, 3, rh); g.fillRect(b.x, y0, b.len, 3);
      if (mode === 1) { g.fillStyle = '#6a6a6a'; g.fillRect(b.x + 3, y0 + 3, b.len, 3); }
    }
  };
  const t = [draw(0), draw(1), draw(2)].map((d, i) => { const c = canvasTex(N, N, d, 2.4); if (i) c.colorSpace = THREE.NoColorSpace; c.anisotropy = 12; return c; });
  return t;
}
function oakTex() {
  return canvasTex(1024, 1024, (g, w, h) => {
    const rows = 12, rh = h / rows;
    for (let r = 0; r < rows; r++) {
      let x = -rnd(0, 400);
      while (x < w) {
        const len = rnd(380, 720), l = rnd(58, 70), hue = rnd(30, 36);
        g.fillStyle = `hsl(${hue} ${rnd(32, 42)}% ${l}%)`; g.fillRect(x, r * rh, len, rh);
        for (let k = 0; k < 14; k++) {           // grain
          g.strokeStyle = `hsla(${hue} 35% ${l - rnd(8, 16)}% / ${rnd(.08, .22)})`; g.lineWidth = rnd(.6, 1.8);
          g.beginPath(); const yy = r * rh + rnd(2, rh - 2); g.moveTo(x, yy);
          g.bezierCurveTo(x + len * .3, yy + rnd(-4, 4), x + len * .6, yy + rnd(-4, 4), x + len, yy + rnd(-3, 3)); g.stroke();
        }
        g.fillStyle = 'rgba(70,45,25,.35)'; g.fillRect(x, r * rh, 2, rh);
        x += len;
      }
      g.fillStyle = 'rgba(70,45,25,.28)'; g.fillRect(0, r * rh, w, 1.5);
    }
  }, 2.2);
}
function marbleTex() {
  return canvasTex(1024, 1024, (g, w, h) => {
    g.fillStyle = '#eeebe6'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) {
      g.strokeStyle = `rgba(120,118,115,${rnd(.08, .25)})`; g.lineWidth = rnd(.6, 2.2);
      g.beginPath(); let x = rnd(0, w), y = rnd(0, h); g.moveTo(x, y);
      for (let k = 0; k < 8; k++) { x += rnd(-140, 140); y += rnd(40, 140); g.lineTo(x, y); } g.stroke();
    }
    g.strokeStyle = 'rgba(160,155,150,.45)'; g.lineWidth = 2;
    for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * w / 4, 0); g.lineTo(i * w / 4, h); g.stroke(); g.beginPath(); g.moveTo(0, i * h / 4); g.lineTo(w, i * h / 4); g.stroke(); }
  }, 2.4);
}
function concreteTex() {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#8f8c86'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${Math.random() < .5 ? '40,40,38' : '230,228,222'},${rnd(.02, .07)})`; g.fillRect(rnd(0, w), rnd(0, h), rnd(1, 3), rnd(1, 3)); }
  }, 3);
}
function paverTex() {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#5a5853'; g.fillRect(0, 0, w, h);
    const n = 4, s = w / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const l = rnd(52, 62); g.fillStyle = `hsl(35 6% ${l}%)`; g.fillRect(i * s + 3, j * s + 3, s - 6, s - 6); }
  }, 2.4);
}
function hexTex() {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#121313'; g.fillRect(0, 0, w, h);
    const r = 22, dx = r * Math.sqrt(3), dy = r * 1.5;
    for (let row = -1; row * dy < h + r; row++) for (let col = -1; col * dx < w + r; col++) {
      const cx = col * dx + (row % 2 ? dx / 2 : 0), cy = row * dy;
      g.beginPath(); for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + k * Math.PI / 3; g.lineTo(cx + Math.cos(a) * (r - 1.5), cy + Math.sin(a) * (r - 1.5)); }
      g.closePath(); g.fillStyle = `hsl(200 4% ${rnd(14, 24)}%)`; g.fill();
    }
  }, .7);
}

/* ---------------- materials (one set per floor so floors can fade independently) ---------------- */

/* ---------- photoreal interior maps (bump / roughness companions) ---------- */
function dataTex(w, h, draw, repeatMetres, srgb = false) { const t = canvasTex(w, h, draw, repeatMetres); if (!srgb) t.colorSpace = THREE.NoColorSpace; return t; }
function oakMaps() {   // plank seams + grain as bump, satin sheen variation as roughness
  const rows = 12, plan = [];
  for (let r = 0; r < rows; r++) { let x = -rnd(0, 400); const row = []; while (x < 1024) { const len = rnd(380, 720); row.push([x, len, rnd(0, 1)]); x += len; } plan.push(row); }
  const draw = rough => (g, w, h) => { const rh = h / rows; g.fillStyle = rough ? '#7a7a7a' : '#9a9a9a'; g.fillRect(0, 0, w, h);
    for (let r = 0; r < rows; r++) for (const [x, len, k] of plan[r]) {
      if (rough) { g.fillStyle = `rgb(${100 + k * 40|0},${100 + k * 40|0},${100 + k * 40|0})`; g.fillRect(x, r * rh, len, rh); continue; }
      for (let i = 0; i < 18; i++) { g.strokeStyle = `rgba(${Math.random() < .5 ? '255,255,255' : '40,40,40'},.35)`; g.lineWidth = rnd(.5, 1.5); const yy = r * rh + rnd(2, rh - 2); g.beginPath(); g.moveTo(x, yy); g.bezierCurveTo(x + len * .3, yy + rnd(-4, 4), x + len * .6, yy + rnd(-4, 4), x + len, yy + rnd(-3, 3)); g.stroke(); }
      g.fillStyle = '#202020'; g.fillRect(x, r * rh, 3, rh); }
    if (!rough) for (let r = 0; r < rows; r++) { g.fillStyle = '#202020'; g.fillRect(0, r * rh, w, 2.5); } };
  return [dataTex(1024, 1024, draw(false), 2.2), dataTex(1024, 1024, draw(true), 2.2)];
}
function quartzTex() {   // veined white quartz
  return canvasTex(1024, 1024, g => { g.fillStyle = '#f2efe9'; g.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${Math.random() < .5 ? '255,255,255' : '160,155,150'},${rnd(.05, .15)})`; g.fillRect(rnd(0, 1024), rnd(0, 1024), rnd(1, 3), rnd(1, 3)); }
    for (let v = 0; v < 7; v++) { let x = rnd(-200, 1024), y = rnd(0, 1024); const w0 = rnd(.6, 2.6); g.strokeStyle = `rgba(120,115,110,${rnd(.18, .4)})`; g.lineWidth = w0; g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < 14; k++) { x += rnd(40, 110); y += rnd(-60, 60); g.lineTo(x, y); } g.stroke();
      g.strokeStyle = 'rgba(150,145,140,.10)'; g.lineWidth = w0 * 5; g.stroke(); }
  }, 1.6);
}
function eggshellBump() { return dataTex(512, 512, g => { g.fillStyle = '#808080'; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 60000; i++) { g.fillStyle = `rgba(${Math.random() < .5 ? '255,255,255' : '0,0,0'},.06)`; g.beginPath(); g.arc(rnd(0, 512), rnd(0, 512), rnd(.5, 2), 0, 7); g.fill(); } }, .6); }
function weaveBump() { return dataTex(256, 256, g => { g.fillStyle = '#808080'; g.fillRect(0, 0, 256, 256); const n = 32, c = 256 / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const over = (i + j) % 2; const gr = over ? g.createLinearGradient(i * c, 0, i * c + c, 0) : g.createLinearGradient(0, j * c, 0, j * c + c); gr.addColorStop(0, '#555'); gr.addColorStop(.5, '#d8d8d8'); gr.addColorStop(1, '#555'); g.fillStyle = gr; g.fillRect(i * c, j * c, c, c); }
  for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(${Math.random() < .5 ? '255,255,255' : '0,0,0'},.12)`; g.fillRect(rnd(0, 256), rnd(0, 256), rnd(1, 3), 1); } }, .12); }
function subwayMaps() {   // glossy white stacked tile, 7.5 x 30 cm, as in the 54 Longview kitchen; colour + bump over a 0.6 m repeat
  const draw = bump => g => { g.fillStyle = bump ? '#3a3a3a' : '#d9d6cf'; g.fillRect(0, 0, 512, 512); const cw = 512 / 8, rh = 256;
    for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++) { g.fillStyle = bump ? '#d8d8d8' : `hsl(40 12% ${95 + rnd(-1.2, 1.2)}%)`; g.fillRect(i * cw + 2, j * rh + 2, cw - 4, rh - 4); } };
  return [canvasTex(512, 512, draw(false), .6), dataTex(512, 512, draw(true), .6)];
}
function tileMaps(base, grout, size) {   // large-format porcelain: colour + bump (grout lines recessed)
  const N = 4, draw = bump => g => { const c = 1024 / N; g.fillStyle = bump ? '#202020' : grout; g.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const k = rnd(-3, 3);
      if (bump) { g.fillStyle = '#d0d0d0'; g.fillRect(i * c + 3, j * c + 3, c - 6, c - 6); continue; }
      g.fillStyle = `hsl(${base[0]} ${base[1]}% ${base[2] + k}%)`; g.fillRect(i * c + 3, j * c + 3, c - 6, c - 6);
      for (let v = 0; v < 3; v++) { let x = i * c + rnd(0, c), y = j * c + rnd(0, c); g.strokeStyle = `rgba(150,145,140,${rnd(.06, .14)})`; g.lineWidth = rnd(.5, 1.5); g.beginPath(); g.moveTo(x, y); for (let q = 0; q < 6; q++) { x += rnd(-30, 40); y += rnd(-20, 30); g.lineTo(Math.min(i * c + c - 4, Math.max(i * c + 4, x)), Math.min(j * c + c - 4, Math.max(j * c + 4, y))); } g.stroke(); }
      for (let q = 0; q < 900; q++) { g.fillStyle = `rgba(${Math.random() < .5 ? '255,255,255' : '0,0,0'},.04)`; g.fillRect(i * c + rnd(3, c - 3), j * c + rnd(3, c - 3), 1, 1); } } };
  return [canvasTex(1024, 1024, draw(false), size * N), dataTex(1024, 1024, draw(true), size * N)];
}
function brushedBump() { return dataTex(512, 512, g => { g.fillStyle = '#808080'; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(${Math.random() < .5 ? '255,255,255' : '0,0,0'},${rnd(.05, .2)})`; g.fillRect(0, rnd(0, 512), 512, rnd(.5, 1.5)); } }, .4); }
function softRect() { return dataTex(256, 256, g => { g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256); g.filter = 'blur(26px)'; g.fillStyle = '#fff'; g.fillRect(48, 48, 160, 160); }, 1); }
function glowTex() { return dataTex(256, 256, g => { const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, '#fff'); gr.addColorStop(.35, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); }, 1); }
function wallFade() { return dataTex(8, 256, g => { const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#fff'); gr.addColorStop(1, '#000'); g.fillStyle = gr; g.fillRect(0, 0, 8, 256); }, 1); }
const TEX = {};
/* scanned PBR maps (Poly Haven, CC0) in ./tex, tinted offline to the approved colours; UVs are in metres */
const TL = new THREE.TextureLoader(), TEX_URL = new URL('./tex/', import.meta.url).href;
// Scanned textures are decoded off the main thread (createImageBitmap) before they reach the GPU. Through a plain <img>,
// Chrome decodes at upload time on the main thread: 150 ms for a 2K map, the hitch felt on first load and the first trip inside.
const BITMAP = typeof createImageBitmap === 'function' && !/^((?!chrome|android).)*safari/i.test(navigator.userAgent);
export function scan(name, metres, srgb = true) {
  const url = TEX_URL + name + '.webp?v=1126hk2';
  let t;
  if (BITMAP) {
    t = new THREE.Texture(); t.flipY = false;   // flipped while decoding instead
    const LM = THREE.DefaultLoadingManager; LM.itemStart(url);
    fetch(url).then(r => { if (!r.ok) throw new Error(r.status); return r.blob(); })
      .then(b => createImageBitmap(b, { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: srgb ? 'default' : 'none' }))
      .then(bmp => { t.image = bmp; t.needsUpdate = true; LM.itemEnd(url); })
      .catch(() => { TL.load(url, img => { t.image = img.image; t.flipY = true; t.needsUpdate = true; LM.itemEnd(url); }, undefined, () => { LM.itemError(url); LM.itemEnd(url); }); });
  } else t = TL.load(url);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / metres, 1 / metres); t.anisotropy = 8;
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; return t;
}
const pbr = (name, metres, nScale = 1) => ({ map: scan(name + '_c', metres), normalMap: scan(name + '_n', metres, false), normalScale: new THREE.Vector2(nScale, nScale), roughnessMap: scan(name + '_r', metres, false), roughness: 1 });
export function makeMaterials() {
  TEX.oakS ??= pbr('oak', 2.4, .8); TEX.tileS ??= pbr('tile', 1.5, .8); TEX.concS ??= pbr('conc', 2.0, .6); TEX.linenS ??= pbr('linen', .27, .7); TEX.woolS ??= pbr('wool', .27, .9);
  TEX.plasterN ??= scan('plaster_n', 1.0, false); TEX.mapleS ??= pbr('maple', 1.0, .35); TEX.quartzC ??= scan('quartz_c', 1.4); TEX.subway ??= subwayMaps(); TEX.wallC ??= scan('wall_c', 2.2); TEX.walnutS ??= pbr('walnutv', 1.0, .35); TEX.bquartzC ??= scan('bquartz_c', 1.4);
  TEX.marble ??= marbleTex(); TEX.paver ??= paverTex(); TEX.hex ??= hexTex();
  TEX.quartz ??= quartzTex(); TEX.egg ??= eggshellBump(); TEX.weave ??= weaveBump(); TEX.brushed ??= brushedBump();
  TEX.tile ??= tileMaps([35, 8, 88], '#cfc9bf', .6); TEX.ptile ??= tileMaps([32, 6, 70], '#8f8a82', .6); TEX.soft ??= softRect(); TEX.glow ??= glowTex(); TEX.wfade ??= wallFade();
  const m = (o) => new THREE.MeshStandardMaterial({ roughness: .8, metalness: 0, ...o });
  const muv = mat => { mat.userData.muv = true; return mat; };   // scanned map laid out in metres on furniture boxes
  const cloth = o => new THREE.MeshPhysicalMaterial({ metalness: 0, sheen: 1, sheenRoughness: .55, sheenColor: new THREE.Color(o.color).lerp(new THREE.Color(0xffffff), .35), ...o });   // soft fabric sheen at grazing angles
  return {
    oak: m({ ...TEX.oakS }),
    marble: m({ ...TEX.tileS }),
    conc: m({ ...TEX.concS }),
    paver: m({ map: TEX.ptile[0], bumpMap: TEX.ptile[1], bumpScale: 1.5, roughness: .55 }),
    hex: m({ map: TEX.hex, roughness: .2, metalness: .1 }),
    wall: muv(m({ color: 0xf3eee6, map: TEX.wallC, roughness: .88, normalMap: TEX.plasterN, normalScale: new THREE.Vector2(.14, .14) })),
    cap: m({ color: 0xfbf8f2, roughness: .7 }),
    slab: m({ color: 0x2a302b, roughness: .85 }),
    slabTop: m({ color: 0xd9d2c4, roughness: .9 }),
    black: m({ color: 0x1a1b1b, roughness: .45 }),
    blackMatte: m({ color: 0x202221, roughness: .85 }),
    metal: m({ color: 0xa7abad, roughness: .25, metalness: .85, bumpMap: TEX.brushed, bumpScale: .3 }),
    gold: m({ color: 0xd8b56e, roughness: .34, metalness: .5 }),   // satin gold cabinet pulls: reads gold indoors, where full metal goes brown
    brass: m({ color: 0xc19a5b, roughness: .3, metalness: 1, bumpMap: TEX.brushed, bumpScale: .25 }),
    quartz: muv(new THREE.MeshPhysicalMaterial({ map: TEX.quartzC, roughness: .16, clearcoat: .6, clearcoatRoughness: .08 })),
    walnut: m({ color: 0x5b3c27, roughness: .55 }),
    oakFurn: m({ color: 0xb08862, roughness: .6 }),
    maple: muv(m({ ...TEX.mapleS, roughness: .85 })),
    subway: muv(m({ map: TEX.subway[0], bumpMap: TEX.subway[1], bumpScale: 1.2, roughness: .12 })),
    paintBlack: muv(m({ color: 0x1d1e1e, roughness: .55, normalMap: TEX.mapleS.normalMap, normalScale: new THREE.Vector2(.12, .12) })),
    walnutCab: muv(m({ ...TEX.walnutS, roughness: .8 })),
    paintSage: muv(m({ color: 0x4d6146, roughness: .55, normalMap: TEX.mapleS.normalMap, normalScale: new THREE.Vector2(.12, .12) })),
    paintOlive: muv(m({ color: 0x8e9078, roughness: .55, normalMap: TEX.mapleS.normalMap, normalScale: new THREE.Vector2(.12, .12) })),   // washed-out greyish olive (Matt, Nov 2026)
    paintBlueGrey: muv(m({ color: 0x9eacb6, roughness: .55, normalMap: TEX.mapleS.normalMap, normalScale: new THREE.Vector2(.12, .12) })),   // light grey-blue paint
    paintGreige: muv(m({ color: 0xb3a794, roughness: .55, normalMap: TEX.mapleS.normalMap, normalScale: new THREE.Vector2(.12, .12) })),   // warm light greige paint
    blackQuartz: muv(new THREE.MeshPhysicalMaterial({ map: TEX.bquartzC, roughness: .18, clearcoat: .6, clearcoatRoughness: .08 })),
    paintNavy: muv(m({ color: 0x4b5462, roughness: .5, normalMap: TEX.mapleS.normalMap, normalScale: new THREE.Vector2(.12, .12) })),   // deep slate blue paint
    paintWhite: muv(m({ color: 0xf3f2ee, roughness: .5, normalMap: TEX.mapleS.normalMap, normalScale: new THREE.Vector2(.1, .1) })),
    cream: cloth({ ...TEX.linenS, color: 0xe3dbcd }),
    linen: cloth({ ...TEX.linenS, color: 0xbdb5a8 }),
    sage: cloth({ ...TEX.linenS, color: 0x8e9a7f }),
    charcoal: cloth({ ...TEX.linenS, color: 0x3c3f3e }),
    white: m({ color: 0xf6f5f1, roughness: .4 }),
    porcelain: new THREE.MeshPhysicalMaterial({ color: 0xfbfbf9, roughness: .18, clearcoat: 1, clearcoatRoughness: .05 }),
    rug: m({ ...TEX.woolS, color: 0xcfc6b6 }),
    rugDark: m({ ...TEX.woolS, color: 0x5d5a54 }),
    leaf: m({ color: 0x55703f, roughness: .8, flatShading: true }),
    leafDark: m({ color: 0x3e5631, roughness: .8, flatShading: true }),
    pot: m({ color: 0xd8d2c7, roughness: .7 }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0xa9c0c9, roughness: .02, metalness: .1, ior: 1.5, transparent: true, opacity: .24, depthWrite: false }),
    carGlass: m({ color: 0x15191c, roughness: .1, metalness: .6 }),
    carWhite: new THREE.MeshPhysicalMaterial({ color: 0xd9dbdc, roughness: .35, metalness: .4, clearcoat: 1, clearcoatRoughness: .04 }),
    carSilver: new THREE.MeshPhysicalMaterial({ color: 0xa6abb0, roughness: .32, metalness: .75, clearcoat: 1, clearcoatRoughness: .04 }),
    carGray: new THREE.MeshPhysicalMaterial({ color: 0x4a4f55, roughness: .32, metalness: .6, clearcoat: 1, clearcoatRoughness: .04 }),
    carBlue: new THREE.MeshPhysicalMaterial({ color: 0x1d2f4a, roughness: .3, metalness: .55, clearcoat: 1, clearcoatRoughness: .04 }),
    carRed: new THREE.MeshPhysicalMaterial({ color: 0x6a1214, roughness: .3, metalness: .5, clearcoat: 1, clearcoatRoughness: .04 }),
    carBlack: new THREE.MeshPhysicalMaterial({ color: 0x111316, roughness: .3, metalness: .5, clearcoat: 1, clearcoatRoughness: .04 }),
    tire: m({ color: 0x0d0d0d, roughness: .9 }),
    tail: m({ color: 0x7a0f12, emissive: 0x3a0406, roughness: .3 }),
    cognac: new THREE.MeshPhysicalMaterial({ color: 0x5e3a22, roughness: .42, clearcoat: .25, clearcoatRoughness: .5, normalMap: TEX.linenS.normalMap, normalScale: new THREE.Vector2(.15, .15) }),
    leatherBlack: new THREE.MeshPhysicalMaterial({ color: 0x1c1b1a, roughness: .45, clearcoat: .25, clearcoatRoughness: .5 }),
    trimWhite: m({ color: 0xf6f4ef, roughness: .45 }),
    tableTop: muv(m({ ...TEX.walnutS, color: 0x8a7a72, roughness: .7 })),
    garage: m({ color: 0x2b2d30, roughness: .55, metalness: .1 }),
    warmGlass: m({ color: 0xffd9a0, emissive: 0xffb562, emissiveIntensity: .9 }),
    lamp: m({ color: 0xf8ecd6, emissive: 0xffc27a, emissiveIntensity: 2.2, roughness: .6 }),
    lampShade: m({ color: 0xe9dcc4, emissive: 0xffbf78, emissiveIntensity: 0, roughness: .85, side: THREE.DoubleSide }),   // floor lamps: off by day, lit at dusk (app.js drives the glow)
    ceilDome: m({ color: 0xf3efe8, emissive: 0xffd6a2, emissiveIntensity: 0, roughness: .35 }),
    fire: m({ color: 0xff9a3c, emissive: 0xff7a1a, emissiveIntensity: 3 }),
    screen: m({ color: 0x0b0c0d, roughness: .15, metalness: .3 }),
    book: m({ color: 0x8a7f70, roughness: .9 }),
    water: m({ color: 0xdfe9ec, roughness: .05 }),
    glow: new THREE.MeshBasicMaterial({ color: 0xffb867, alphaMap: TEX.glow, transparent: true, opacity: .25, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }),
    glowCan: Object.assign(new THREE.MeshBasicMaterial({ color: 0xffc58a, alphaMap: TEX.glow, transparent: true, opacity: .62, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }), { userData: { dusk: 1 } }),   // pools under recessed cans, dusk only
    glowD: Object.assign(new THREE.MeshBasicMaterial({ color: 0xffb867, alphaMap: TEX.glow, transparent: true, opacity: .3, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }), { userData: { dusk: 1 } }),   // dusk-only light pools
    aoBlob: new THREE.MeshBasicMaterial({ color: 0x000000, alphaMap: TEX.soft, transparent: true, opacity: .42, depthWrite: false }),
    groove: m({ color: 0x0b0b0b, roughness: 1 }),
    shade: new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: .22, depthWrite: false }),
    aoWall: new THREE.MeshBasicMaterial({ color: 0x000000, alphaMap: TEX.wfade, transparent: true, opacity: .22, depthWrite: false })
  };
}

/* ---------------- primitives ---------------- */
const geoCache = new Map(), CAR = {};
export function metreUV(geo, ox = 0, oy = 0, oz = 0) {   // box-project UVs in metres so scanned maps keep true scale on any box size
  const p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i)), x = p.getX(i) + ox, y = p.getY(i) + oy, z = p.getZ(i) + oz;
    if (ay >= ax && ay >= az) uv.setXY(i, x, z); else if (ax >= az) uv.setXY(i, z, y); else uv.setXY(i, x, y);
  }
  uv.needsUpdate = true; return geo;
}
function rbGeo(w, h, d, r, mu = false) {
  const k = [w, h, d, r].map(v => v.toFixed(3)).join() + (mu ? 'm' : '');
  if (!geoCache.has(k)) { const g = new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2 - .001, h / 2 - .001, d / 2 - .001)); geoCache.set(k, mu ? metreUV(g) : g); }
  return geoCache.get(k);
}
function mesh(geo, mat, x = 0, y = 0, z = 0) { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; }
// alpha ramp for the under-cabinet light: bright along the top edge, fading down, with soft ends
let UC_TEX = null;
const ucTex = () => UC_TEX || (UC_TEX = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d');
  const gv = x.createLinearGradient(0, 0, 0, 128); gv.addColorStop(0, '#fff'); gv.addColorStop(.2, '#9a9a9a'); gv.addColorStop(.6, '#2a2a2a'); gv.addColorStop(1, '#000'); x.fillStyle = gv; x.fillRect(0, 0, 256, 128);
  x.globalCompositeOperation = 'multiply'; const gh = x.createLinearGradient(0, 0, 256, 0); gh.addColorStop(0, '#000'); gh.addColorStop(.07, '#fff'); gh.addColorStop(.93, '#fff'); gh.addColorStop(1, '#000'); x.fillStyle = gh; x.fillRect(0, 0, 256, 128);
  return new THREE.CanvasTexture(c); })());
const rb = (w, h, d, r, mat, x = 0, y = 0, z = 0) => mesh(rbGeo(w, h, d, r, mat.userData?.muv), mat, x, y + h / 2, z);
/* soft upholstery (Matt: furniture upgrade). A filled cushion: a rounded box whose top crowns and whose sides puff out a little,
   with normals taken from the welded shape so the curve shades smoothly across the rounded edges */
function smoothNormals(g) {
  const t = new THREE.BufferGeometry(); t.setAttribute('position', g.attributes.position.clone()); if (g.index) t.setIndex(g.index.clone());
  const w = mergeVertices(t, 1e-4); w.computeVertexNormals(); const key = (x, y, z) => Math.round(x * 1e4) + ',' + Math.round(y * 1e4) + ',' + Math.round(z * 1e4), nm = new Map(), wp = w.attributes.position, wn = w.attributes.normal;
  for (let i = 0; i < wp.count; i++) nm.set(key(wp.getX(i), wp.getY(i), wp.getZ(i)), [wn.getX(i), wn.getY(i), wn.getZ(i)]);
  const p = g.attributes.position, n = g.attributes.normal || new THREE.BufferAttribute(new Float32Array(p.count * 3), 3);
  for (let i = 0; i < p.count; i++) { const v = nm.get(key(p.getX(i), p.getY(i), p.getZ(i))); if (v) n.setXYZ(i, v[0], v[1], v[2]); }
  g.setAttribute('normal', n); n.needsUpdate = true; return g;
}
function cushionGeo(w, h, d, r, crown = .03, puff = .012) {
  const k = 'c' + [w, h, d, r, crown, puff].map(v => v.toFixed(3)).join(); if (geoCache.has(k)) return geoCache.get(k);
  const g = new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2 - .001, h / 2 - .001, d / 2 - .001)), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const u = Math.min(1, Math.abs(2 * x / w)), v = Math.min(1, Math.abs(2 * z / d)), t = (y / (h / 2) + 1) / 2;
    y += crown * (1 - u * u) * (1 - v * v) * t * t; const side = 1 - Math.pow(2 * t - 1, 2);
    x *= 1 + puff / (w / 2) * side * (1 - v * v * .6); z *= 1 + puff / (d / 2) * side * (1 - u * u * .6); p.setXYZ(i, x, y, z); }
  smoothNormals(g); geoCache.set(k, g); return g;
}
const cush = (w, h, d, r, mat, x = 0, y = 0, z = 0, crown = .03, puff = .012) => mesh(cushionGeo(w, h, d, r, crown, puff), mat, x, y + h / 2, z);
/* a throw pillow: squared-off outline with pinched corners, full in the middle and thin at the seams; faces +Z */
function pillowGeo(w, h, t) {
  const k = 'p' + [w, h, t].map(v => v.toFixed(3)).join(); if (geoCache.has(k)) return geoCache.get(k);
  const g = new THREE.SphereGeometry(.5, 32, 24), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) * 2, y = p.getY(i) * 2, z = p.getZ(i) * 2, sx = Math.sign(x) * Math.pow(Math.abs(x), .4), sy = Math.sign(y) * Math.pow(Math.abs(y), .4);
    const e = Math.max(Math.abs(sx), Math.abs(sy)), th = .14 + .86 * (1 - Math.pow(e, 5));
    p.setXYZ(i, sx * w / 2 * (1 - .07 * sy * sy), sy * h / 2 * (1 - .07 * sx * sx), z * t / 2 * th); }
  g.computeVertexNormals(); geoCache.set(k, g); return g;
}
const pillow = (w, h, t, mat, x = 0, y = 0, z = 0) => mesh(pillowGeo(w, h, t), mat, x, y, z);
const pool = (M, r, x, y, z, vertical = false, k = 1, mat = M.glow) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2), mat); if (vertical) p.position.set(x, y, z); else { p.rotation.x = -Math.PI / 2; p.position.set(x, y, z); } p.renderOrder = 3; p.scale.setScalar(k); p.castShadow = p.receiveShadow = false; p.userData.noShadow = true; return p; };
const box = (w, h, d, mat, x = 0, y = 0, z = 0) => { const g = new THREE.BoxGeometry(w, h, d); return mesh(mat.userData?.muv ? metreUV(g, x, y, z) : g, mat, x, y + h / 2, z); };
// straight prism: a convex side profile [[z, y], ...] swept across x, flat-shaded, with metre UVs for scanned maps
function prismGeo(pts, w, mu = false) {
  const n = pts.length, cz = pts.reduce((a, p) => a + p[0], 0) / n, cy = pts.reduce((a, p) => a + p[1], 0) / n, pos = [];
  const tri = (a, b, c) => { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, mx = (a[0] + b[0] + c[0]) / 3, my = (a[1] + b[1] + c[1]) / 3 - cy, mz = (a[2] + b[2] + c[2]) / 3 - cz;
    pos.push(...(nx * mx + ny * my + nz * mz >= 0 ? [a, b, c] : [a, c, b]).flat()); };   // wind every face outward
  for (let i = 0; i < n; i++) { const [z0, y0] = pts[i], [z1, y1] = pts[(i + 1) % n], A = [-w / 2, y0, z0], B = [w / 2, y0, z0], C = [w / 2, y1, z1], E = [-w / 2, y1, z1]; tri(A, B, C); tri(A, C, E); }
  for (const x of [-w / 2, w / 2]) for (let i = 1; i < n - 1; i++) tri([x, pts[0][1], pts[0][0]], [x, pts[i][1], pts[i][0]], [x, pts[i + 1][1], pts[i + 1][0]]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.computeVertexNormals();
  return mu ? metreUV(g) : g;
}
const cyl = (rt, rbot, h, mat, x = 0, y = 0, z = 0, seg = 28) => mesh(new THREE.CylinderGeometry(rt, rbot, h, seg), mat, x, y + h / 2, z);
function grp(...kids) { const g = new THREE.Group(); kids.flat().forEach(k => k && g.add(k)); return g; }

/* area rug patterns, drawn once per style and proportion: soft wool colours that sit with the homes' white, black and oak palette */
const RUG_TEX = new Map();
function rugTex(style, aspect) {
  const k = style + ':' + aspect.toFixed(2); if (RUG_TEX.has(k)) return RUG_TEX.get(k);
  const W = 768, H = Math.round(Math.min(1536, Math.max(384, W * aspect))), c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  let s = 7 + style.length * 13; const R = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const P = { vintage: ['#bfb4a2', '#5f6d78', '#94795c', '#a99d88', '#4b5660'], border: ['#c2b8a8', '#6f675c', '#9d9384'], diamond: ['#c9c0b0', '#8e8474', '#aaa090'],
    jute: ['#ad9068', '#937652', '#c3a780'], dark: ['#4f4c47', '#6a665f', '#393733'], stripe: ['#c6bdae', '#8a8174', '#5f594f'] }[style] || ['#c2b8a8', '#6f675c', '#9d9384'];
  x.fillStyle = P[0]; x.fillRect(0, 0, W, H);
  const heather = (n, a) => { for (let i = 0; i < n; i++) { x.fillStyle = `rgba(${R() > .5 ? '255,255,255' : '0,0,0'},${a * R()})`; x.fillRect(R() * W, R() * H, 1 + R() * 3, 1 + R() * 2); } };
  const frame = (inset, lw, col) => { x.strokeStyle = col; x.lineWidth = lw; x.strokeRect(inset, inset, W - 2 * inset, H - 2 * inset); };
  const m = Math.min(W, H);
  if (style === 'vintage') {   // a worn, low-contrast traditional: banded border, lattice field, centre medallion, faded by wear
    frame(m * .05, m * .035, P[1]); frame(m * .095, m * .012, P[2]); frame(m * .12, m * .006, P[4]);
    x.save(); x.beginPath(); x.rect(m * .13, m * .13, W - m * .26, H - m * .26); x.clip(); x.strokeStyle = P[3]; x.lineWidth = 3; const st = m * .11;
    for (let i = -H; i < W + H; i += st) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + H, H); x.stroke(); x.beginPath(); x.moveTo(i, H); x.lineTo(i + H, 0); x.stroke(); }
    const md = (r, col, lw) => { const ry = r * Math.min(1.5, Math.max(1, aspect)); x.strokeStyle = col; x.lineWidth = lw; x.beginPath(); x.moveTo(W / 2, H / 2 - ry); x.lineTo(W / 2 + r, H / 2); x.lineTo(W / 2, H / 2 + ry); x.lineTo(W / 2 - r, H / 2); x.closePath(); x.stroke(); };
    x.globalAlpha = .65; md(m * .2, P[1], m * .014); md(m * .15, P[2], m * .008); md(m * .09, P[4], m * .012); x.restore(); x.globalAlpha = 1;   // a faded diamond medallion
    for (let i = 0; i < 700; i++) { x.fillStyle = `rgba(226,219,206,${.18 * R()})`; x.fillRect(R() * W, R() * H, 4 + R() * 60, 1 + R() * 3); }   // wear streaks along the pile
    heather(9000, .12);
  } else if (style === 'diamond') { x.strokeStyle = P[1]; x.lineWidth = 2.5; const st = m * .14; for (let i = -H; i < W + H; i += st) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + H * .6, H); x.stroke(); x.beginPath(); x.moveTo(i, H); x.lineTo(i + H * .6, 0); x.stroke(); }
    frame(m * .045, m * .02, P[2]); heather(9000, .1);
  } else if (style === 'jute') { for (let y = 0; y < H; y += 6) { x.fillStyle = (y / 6) % 2 ? P[1] : P[2]; x.globalAlpha = .35; x.fillRect(0, y, W, 3); } x.globalAlpha = 1; for (let i = 0; i < 6000; i++) { x.fillStyle = R() > .5 ? P[1] : P[2]; x.fillRect(R() * W, R() * H, 2 + R() * 6, 2); } frame(m * .03, m * .03, P[1]);
  } else if (style === 'stripe') { const b = m * .06; for (let y = m * .12; y < H - m * .1; y += b * 2.6) { x.fillStyle = P[2]; x.fillRect(0, y, W, b * .5); x.fillStyle = P[1]; x.fillRect(0, y + b * .8, W, b * .18); } heather(9000, .1);
  } else { frame(m * .06, m * .012, P[1]); frame(m * .085, m * .005, P[1]); heather(9000, style === 'dark' ? .16 : .1); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; RUG_TEX.set(k, t); return t;
}

/* ---------------- furniture (local origin = centre on the floor, front faces +Z) ---------------- */
export function furnitureKit(M, opt = {}) {
  const SOFAS = opt.sofas || []; let sofaN = 0; const nextSofa = () => SOFAS.length ? SOFAS[sofaN++ % SOFAS.length] : null;   // each plan gets its own rotation of the sofa models
  const F = {};
  /* upholstered seating (Matt: more real, more variety): track arms, a framed deck on tapered legs, crowned seat and back cushions that lean back,
     squared throw pillows. Local frame as before: centred on x, back toward -z, the seat 0.95 m deep spanning z -0.475..0.475 */
  const ACC = () => [M.sage, M.linen, M.charcoal, M.cream];
  const legs = (g, xs, zs, mat = M.black) => { for (const x of xs) for (const z of zs) g.add(cyl(.016, .024, .12, mat, x, 0, z, 10)); };
  const AW = .17, DEP = .95, SEAT = .33, ARMH = .63;
  const seatRow = (g, fab, x0, x1, z0, z1, n) => { const cw = (x1 - x0) / n; for (let i = 0; i < n; i++) g.add(cush(cw - .014, .15, z1 - z0, .055, fab, x0 + cw * (i + .5), SEAT - .02, (z0 + z1) / 2, .028, .01)); };
  const backRow = (g, fab, x0, x1, z, n, ax = 'x') => { const cw = (x1 - x0) / n; for (let i = 0; i < n; i++) { const c = cush(cw - .018, .46, .19, .075, fab, 0, 0, 0, .04, .014); c.position.y = .23;
      const h = grp(c); h.rotation.x = -.2; if (ax === 'x') h.position.set(x0 + cw * (i + .5), SEAT + .12, z); else { h.rotation.order = 'YXZ'; h.rotation.y = Math.PI / 2; h.position.set(z, SEAT + .12, x0 + cw * (i + .5)); } g.add(h); } };
  const pillows = (g, spots, mats) => spots.forEach(([x, z, ry, s = .46], i) => { const p = pillow(s, s, .17, mats[i % mats.length]); const h = grp(p); p.position.y = s / 2;
    h.rotation.order = 'YXZ'; h.rotation.y = ry; h.rotation.x = -.32; h.rotation.z = (i % 2 ? -.08 : .1); h.position.set(x, SEAT + .1, z); g.add(h); });
  const arm = (g, fab, x, z, len, along = 'z') => g.add(along === 'z' ? cush(AW, ARMH - .12, len, .06, fab, x, .12, z, .012, .006) : cush(len, ARMH - .12, AW, .06, fab, x, .12, z, .012, .006));
  F.couch = (w = 2.25, fab = M.cream, o = {}) => {   // a straight sofa or loveseat
    const g = grp(), aL = o.armL ?? true, aR = o.armR ?? true, x0 = -w / 2 + (aL ? AW : 0), x1 = w / 2 - (aR ? AW : 0), n = o.seats || Math.max(1, Math.round((x1 - x0) / .74));
    g.add(rb(w, .22, DEP, .03, fab, 0, .1, 0), rb(w, .5, .2, .06, fab, 0, .26, -DEP / 2 + .1));   // deck and back frame
    if (aL) arm(g, fab, -w / 2 + AW / 2, 0, DEP); if (aR) arm(g, fab, w / 2 - AW / 2, 0, DEP);
    seatRow(g, fab, x0, x1, -DEP / 2 + .2, DEP / 2 - .015, n); backRow(g, fab, x0, x1, -DEP / 2 + .25, n);
    const acc = ACC().filter(m => m !== fab), pw = n > 2 ? [[x0 + .3, -.17, .18], [x0 + .62, -.13, .06, .4], [x1 - .3, -.17, -.18]] : [[x0 + .28, -.17, .16], [x1 - .28, -.17, -.16]];
    pillows(g, pw, n > 2 ? [acc[0], acc[1], acc[0]] : [acc[1], acc[0]]);
    legs(g, [-w / 2 + .07, w / 2 - .07], [-DEP / 2 + .07, DEP / 2 - .07], o.legMat || M.black); if (w > 2.2) legs(g, [0], [-DEP / 2 + .07, DEP / 2 - .07], o.legMat || M.black);
    return g;
  };
  F.sofa = (w = 2.25, fab = M.cream) => { const n = nextSofa(), sw = Math.min(w, 2.4); return (n && fitSofa(M, n === 'sectional_l' ? 'sofa_track' : n, sw, .95)) || F.couch(sw, fab); };
  F.loveseat = (w = 1.6, fab = M.cream) => { const n = nextSofa(), sw = Math.min(w, 1.75); return (n && fitSofa(M, n === 'sectional_l' ? 'sofa_charcoal' : n, sw, .92)) || F.couch(sw, fab, { seats: 2 }); };
  F.sectional = (w = 2.8, d = 2.1, fab = M.cream, kind = 'chaise') => {   // the kit's origin is the middle of the main seat; an L model fills w by d, a straight model sits along the back
    const n = nextSofa(), sm = n && (n === 'sectional_l' ? fitSofa(M, n, w, d) : fitSofa(M, n, Math.min(w, 2.4), .95));
    if (sm) { if (n === 'sectional_l') sm.position.z = d / 2 - DEP / 2; return sm; }
    return F.sectionalKit(w, d, fab, kind);
  };
  F.sectionalKit = (w = 2.8, d = 2.1, fab = M.cream, kind = 'chaise') => {   // chaise: a long seat out front on the left; corner: a second back down the left side
    const g = grp(), xl = -w / 2, zf = d - DEP / 2, x1 = w / 2 - AW, side = .95;
    g.add(rb(w, .22, DEP, .03, fab, 0, .1, 0), rb(side, .22, d - DEP, .03, fab, xl + side / 2, .1, (d - DEP) / 2 + DEP / 2 - .001 + 0));
    g.children[1].position.z = DEP / 2 + (d - DEP) / 2;
    arm(g, fab, w / 2 - AW / 2, 0, DEP);
    const accs = ACC().filter(m => m !== fab);
    if (kind === 'corner') {
      g.add(rb(w, .5, .2, .06, fab, 0, .26, -DEP / 2 + .1), rb(.2, .5, d, .06, fab, xl + .1, .26, (d - DEP) / 2));   // backs along the rear and down the left
      arm(g, fab, xl + side / 2 + .1, zf - AW / 2, side - .2, 'x');
      const nm = Math.max(1, Math.round((x1 - (xl + side)) / .74)); seatRow(g, fab, xl + .2, xl + side, -DEP / 2 + .2, DEP / 2, 1); seatRow(g, fab, xl + side, x1, -DEP / 2 + .2, DEP / 2 - .015, nm);
      { const ns = Math.max(1, Math.round((zf - AW - DEP / 2) / .74)), cz = (zf - AW - DEP / 2) / ns; for (let i = 0; i < ns; i++) g.add(cush(side - .2 - .015, .15, cz - .014, .055, fab, xl + .2 + (side - .2) / 2, SEAT - .02, DEP / 2 + cz * (i + .5), .028, .01)); }
      backRow(g, fab, xl + .2, x1, -DEP / 2 + .25, nm + 1); backRow(g, fab, -DEP / 2 + .2 + .25, zf - AW, xl + .25, Math.max(1, Math.round((zf - AW - DEP / 2) / .74)) + 0, 'z');
      pillows(g, [[xl + .5, -.15, .55], [xl + .3, .2, 1.2, .44], [x1 - .3, -.17, -.18]], [accs[0], accs[1], accs[0]]);
      legs(g, [xl + .07, w / 2 - .07], [-DEP / 2 + .07, DEP / 2 - .07]); legs(g, [xl + .07, xl + side - .07], [zf - .07]);
    } else {
      g.add(rb(w, .5, .2, .06, fab, 0, .26, -DEP / 2 + .1));
      arm(g, fab, xl + AW / 2, (d - DEP) / 2, d);   // the chaise's outer arm runs its whole length
      g.add(cush(side - AW - .012, .15, d - .2 - .012, .055, fab, xl + AW + (side - AW) / 2, SEAT - .02, (d - DEP) / 2 + .1, .03, .01));   // one long chaise cushion
      const nm = Math.max(1, Math.round((x1 - (xl + side)) / .74)); seatRow(g, fab, xl + side, x1, -DEP / 2 + .2, DEP / 2 - .015, nm);
      backRow(g, fab, xl + AW, x1, -DEP / 2 + .25, nm + 1);
      pillows(g, [[xl + AW + .3, -.17, .16], [xl + AW + .6, -.13, .05, .4], [x1 - .3, -.17, -.18]], [accs[0], accs[1], accs[0]]);
      legs(g, [xl + .07, w / 2 - .07], [-DEP / 2 + .07, DEP / 2 - .07]); legs(g, [xl + .07, xl + side - .07], [zf - .07]);
    }
    return g;
  };
  F.armchair = (fab = M.linen) => fitModel(M, 'modern_arm_chair_01', { h: .8 }) || grp(rb(.9, .42, .85, .08, fab), rb(.9, .44, .2, .09, fab, 0, .36, -.32), rb(.17, .58, .85, .08, fab, -.37), rb(.17, .58, .85, .08, fab, .37), rb(.56, .13, .6, .06, fab, 0, .42, .06));
  F.coffeeRound = (r = .5) => fitModel(M, 'coffee_table_round_01', { w: r * 2 }) || grp(cyl(r, r, .05, M.walnut, 0, .33), cyl(r * .55, r * .6, .33, M.walnut));
  const turned = (o, a) => { if (!o) return null; o.rotation.y = a; return grp(o); };
  F.vase = (k = 1, h = .32) => fitModel(M, 'ceramic_vase_0' + k, { h }) || grp(cyl(.06, .08, h, M.pot));
  const decor = (g, x, y, z, big = false) => { const v = F.vase(big ? 2 : 1, big ? .3 : .26); v.position.set(x, y, z); const v2 = F.vase(3, big ? .36 : .3); v2.position.set(x + .16, y, z + .04); v.userData.loose = v2.userData.loose = true; g.add(v, v2); };
  const books = (g, x, y, z, n = 3) => { for (let i = 0; i < n; i++) g.add(rb(.3 - i * .03, .035, .22 - i * .02, .004, [M.charcoal, M.linen, M.sage, M.cream][i % 4], x, y + i * .036, z)); };
  F.coffeeRect = (w = 1.2, d = .65) => { const t = turned(fitModel(M, 'modern_coffee_table_01', { d: w }), Math.PI / 2); if (t) { books(t, -w * .2, .4, 0); const v = F.vase(2, .22); v.position.set(w * .25, .4, 0); t.add(v); return t; }
    return grp(rb(w, .06, d, .02, M.walnut, 0, .34), rb(w - .1, .34, d - .1, .02, M.blackMatte)); };
  F.rug = (w, d, mat = M.rug, style) => {   // a woven area rug: pattern drawn to the rug's own proportions, wool pile from the scanned maps
    if (typeof style === 'string') style = style.replace(/^rug-/, ''); if (!style) return grp(box(w, .012, d, mat));
    const a = Math.round(d / w * 4) / 4, k = 'rug:' + style + ':' + mat.uuid + ':' + a; if (!M[k]) { const m2 = mat.clone(); m2.map = rugTex(style, a); m2.color.set(0xffffff); M[k] = m2; }
    const o = box(w, .012, d, M[k]); o.userData.rugStyle = style; o.userData.rugBase = mat; return grp(o); };
  F.plant = (h = 1.4) => {
    const pm = fitModel(M, h < .9 ? 'potted_plant_04' : 'potted_plant_02', { h }); if (pm) return pm;
    const g = grp(cyl(.2, .16, .4, M.pot));
    for (let i = 0; i < 9; i++) { const r = rnd(.16, .3); const s = mesh(new THREE.IcosahedronGeometry(r, 0), i % 2 ? M.leaf : M.leafDark, rnd(-.18, .18), .4 + rnd(.25, h - .5), rnd(-.18, .18)); s.rotation.set(rnd(0, 3), rnd(0, 3), 0); g.add(s); }
    g.add(cyl(.02, .02, h * .5, M.walnut, 0, .38)); return g;
  };
  F.bed = (w = 1.6, l = 2.1, duvet = M.white, accent = M.linen) => {   // upholstered frame, crowned mattress, a duvet that drapes over the sides, folded top sheet, pillows and a throw
    const head = -l / 2, g = grp(rb(w + .12, .3, l + .08, .04, M.linen, 0, .02, 0), rb(w + .2, 1.15, .1, .05, M.linen, 0, 0, head - .02),
      cush(w, .24, l - .06, .07, M.white, 0, .3, .02, .015, .008));
    for (let x = -w / 2 + .02; x < w / 2 + .1; x += (w + .16) / 7) g.add(cush((w + .16) / 7 - .016, .74, .06, .025, M.linen, x + (w + .16) / 14 - .08, .38, head + .045, .004, .012));   // channel-tufted headboard
    const dl = l * .74, dz = l / 2 - dl / 2 + .03;   // duvet over the lower three quarters, hanging down the sides and the foot
    g.add(cush(w + .08, .08, dl, .035, duvet, 0, .5, dz, .02, .006), rb(.035, .3, dl, .015, duvet, -w / 2 - .045, .26, dz), rb(.035, .3, dl, .015, duvet, w / 2 + .045, .26, dz), rb(w + .12, .3, .035, .015, duvet, 0, .26, l / 2 + .05));
    g.add(cush(w + .09, .05, .3, .025, M.white, 0, .565, dz - dl / 2 + .15, .012, .004));   // the top sheet folded back over it
    g.add(cush(w + .16, .035, .5, .015, accent, 0, .585, l / 2 - .34, .01, .004), rb(.025, .26, .5, .012, accent, -w / 2 - .075, .34, l / 2 - .34), rb(.025, .26, .5, .012, accent, w / 2 + .075, .34, l / 2 - .34));   // a throw across the foot
    const art = F.art(w > 1.7 ? 1.1 : .9, .7); art.position.set(0, 1.32, head - .08); g.add(art);
    const lean = (p, x, y, z, a) => { const h = grp(p); p.position.y = 0; h.rotation.x = a; h.position.set(x, y, z); g.add(h); };
    const pw = w > 1.7 ? 3 : 2; for (let i = 0; i < pw; i++) lean(pillow(w / pw - .05, .62, .2, M.white), -w / 2 + (w / pw) * (i + .5), .82, head + .2, -.38);   // euro shams against the headboard
    for (const s of [-1, 1]) lean(pillow(w / 2 - .1, .5, .16, M.white), s * w / 4, .7, head + .36, -.95);   // sleeping pillows
    lean(pillow(w * .42, .3, .14, accent), 0, .72, head + .55, -.7); return g;   // lumbar
  };
  F.nightstand = () => { const g = grp(fitModel(M, 'side_table_01', { h: .55 }) || rb(.5, .55, .42, .03, M.walnut), cyl(.06, .08, .3, M.pot, 0, .55), cyl(.11, .17, .2, M.lamp, 0, .82)); const l = new THREE.PointLight(0xffbe80, .8, 2.4, 2); l.position.set(0, 1.0, .05); l.userData.base = .8; g.add(l, pool(M, .42, 0, .56, 0), pool(M, .7, 0, 1.0, -.2, true)); return g; };
  /* floor lamp: weighted base, slim stem, linen drum shade; on at dusk with a pool of light on the floor and a soft halo on the wall behind */
  F.floorLamp = () => { const sh = cyl(.18, .21, .32, M.lampShade, 0, 1.28, 0, 32); sh.geometry = new THREE.CylinderGeometry(.18, .21, .32, 32, 1, true).translate(0, 0, 0);
    const l = new THREE.PointLight(0xffc488, 1.4, 3.4, 2); l.position.set(0, 1.42, 0); l.userData.base = 1.4; l.userData.dusk = 1;
    return grp(cyl(.15, .16, .025, M.black, 0, 0), cyl(.011, .011, 1.3, M.brass || M.black, 0, .02), cyl(.04, .04, .05, M.black, 0, 1.3), sh, cyl(.17, .17, .006, M.lampShade, 0, 1.31), l, pool(M, .95, 0, .025, 0, false, 1, M.glowD), pool(M, .7, 0, 1.45, -.12, true, 1, M.glowD)); };
  /* ceiling fixture for rooms with no other light: short stem and a milk-glass dome hung from the cut line, plus a pool of light on the floor (dusk only) */
  F.ceilLight = (h = 2.15, s = 1, pr = 1) => { const d = new THREE.Mesh(new THREE.SphereGeometry(.16 * s, 24, 12), M.ceilDome); d.scale.y = .4; d.position.y = h - .14; d.userData.noShadow = true;
    const c = cyl(.06, .06, .015, M.white, 0, h - .015), st = cyl(.006, .006, .1, M.black, 0, h - .115); c.userData.noShadow = st.userData.noShadow = true;
    return grp(c, st, d, cyl(.162 * s, .162 * s, .01, M.brass || M.black, 0, h - .145), pool(M, pr, 0, .022, 0, false, 1, M.glowD)); };
  const ART = [];
  F.art = (w = 1, h = .7) => {   // framed abstract canvas in the homes' muted palette
    if (!ART.length) for (let k = 0; k < 4; k++) ART.push(canvasTex(512, 360, (g, W, H) => { const pal = [['#e9e4da', '#c9b8a0', '#5f6b5a', '#2f3331'], ['#efe9e0', '#b49a7e', '#7a8a8f', '#d9cbb4'], ['#ece7df', '#3d4a45', '#c5a57a', '#a8b2a3'], ['#f1ede6', '#8e8577', '#cdbfae', '#4b4f52']][k];
      g.fillStyle = pal[0]; g.fillRect(0, 0, W, H); for (let i = 0; i < 6; i++) { g.fillStyle = pal[1 + i % 3]; g.globalAlpha = rnd(.55, .9); g.beginPath(); g.ellipse(rnd(60, W - 60), rnd(60, H - 60), rnd(40, 160), rnd(30, 120), rnd(0, 3), 0, 6.3); g.fill(); }
      g.globalAlpha = 1; g.strokeStyle = pal[3]; g.lineWidth = 3; g.beginPath(); g.moveTo(rnd(0, W), 0); g.bezierCurveTo(rnd(0, W), H * .4, rnd(0, W), H * .6, rnd(0, W), H); g.stroke(); }, 1));
    const mat = new THREE.MeshStandardMaterial({ map: ART[Math.floor(rnd(0, 4))], roughness: .9 });
    return grp(rb(w, h, .035, .004, M.black, 0, 0, 0), box(w - .05, h - .05, .002, mat, 0, .025, .018));
  };
  F.bench = (w = 1.3) => { const g = grp(cush(w, .13, .44, .045, M.linen, 0, .33, 0, .018, .006), rb(w - .02, .04, .4, .01, M.oakFurn, 0, .29, 0)); for (const x of [-w / 2 + .06, w / 2 - .06]) for (const z of [-.15, .15]) g.add(cyl(.016, .024, .29, M.oakFurn, x, 0, z, 10)); return g; };   // upholstered top on an oak frame and tapered legs
  F.chair = (mat = M.black) => grp(rb(.46, .06, .46, .02, mat, 0, .44), rb(.46, .42, .05, .02, mat, 0, .5, -.21),
    box(.035, .44, .035, mat, -.2, 0, -.2), box(.035, .44, .035, mat, .2, 0, -.2), box(.035, .44, .035, mat, -.2, 0, .2), box(.035, .44, .035, mat, .2, 0, .2));
  F.dining = (w = 2.2, d = 1, n = 3) => {
    const g = grp(rb(w, .05, d, .012, M.tableTop, 0, .72), box(.06, .72, d - .3, M.black, -w / 2 + .3), box(.06, .72, d - .3, M.black, w / 2 - .3), box(w - .6, .05, .05, M.black, 0, .1, 0));   // walnut top on black trestle legs
    const chair = () => fitModel(M, 'dining_chair_02', { h: .97 }) || F.chair();
    for (let i = 0; i < n; i++) { const x = -w / 2 + w / n * (i + .5); const a = chair(); a.position.set(x, 0, -d / 2 - .2); g.add(a); const b = chair(); b.position.set(x, 0, d / 2 + .2); b.rotation.y = Math.PI; g.add(b); }
    decor(g, -.08, .77, 0, true); return g;
  };
  F.recessed = (h = 2.15, pr = .85) => { const t = cyl(.075, .075, .008, M.white, 0, h - .008), d = cyl(.055, .055, .004, M.ceilDome, 0, h - .012); t.userData.noShadow = d.userData.noShadow = true;
    return grp(t, d, pool(M, pr, 0, .022, 0, false, 1, M.glowCan)); };   // a can in the ceiling (seen only in the walk-through) and its pool of light on the floor at dusk
  F.pendant = (drop = .9, h = 2.7) => { const pm = M.pendant, g = pm ? grp(cyl(.006, .006, drop + .1, pm, 0, h - drop - .1), cyl(.045, .21, .1, pm, 0, h - drop - .2), cyl(.035, .045, .05, pm, 0, h - drop - .1), cyl(.16, .16, .01, M.lamp, 0, h - drop - .205))   // wide shallow metal dome (finish: pendant)
      : grp(cyl(.006, .006, drop, M.black, 0, h - drop), cyl(.05, .17, .2, M.black, 0, h - drop - .2), cyl(.12, .12, .01, M.lamp, 0, h - drop - .205)); const l = new THREE.PointLight(0xffc488, 1.1, 3.2, 2); l.position.set(0, h - drop - .3, 0); l.userData.base = 1.1; g.add(l, pool(M, .42, 0, .945, 0)); return g; };
  F.ringLight = (h = 2.7, r = .55, drop = .55) => { const t = mesh(new THREE.TorusGeometry(r, .025, 10, 60), M.lamp, 0, h - drop, 0); t.rotation.x = Math.PI / 2; const l = new THREE.PointLight(0xffd29a, 1.6, 4.2, 2); l.position.set(0, h - drop - .1, 0); l.userData.base = 1.6; return grp(t, l, pool(M, .85, 0, .78, 0), cyl(.005, .005, drop, M.black, -r, h - drop), cyl(.005, .005, drop, M.black, r, h - drop)); };
  F.stool = () => {   // counter stool: padded seat and low back on a black four-leg frame with a footrest
    const seat = M.stoolSeat || M.cognac, g = grp(rb(.44, .08, .42, .035, seat, 0, .62, 0), rb(.42, .2, .05, .025, seat, 0, .74, -.2));
    for (const [x, z] of [[-.18, -.17], [.18, -.17], [-.18, .17], [.18, .17]]) { const l = cyl(.011, .013, .63, M.black, x, 0, z, 8); l.rotation.set(z * .14, 0, -x * .14); g.add(l); }
    for (const [x, z, w, d] of [[0, .19, .4, .02], [0, -.19, .4, .02], [.19, 0, .02, .4], [-.19, 0, .02, .4]]) g.add(box(w, .018, d, M.black, x, .24, z));
    g.add(box(.02, .22, .02, M.black, -.17, .66, -.2), box(.02, .22, .02, M.black, .17, .66, -.2)); return g;
  };
  const shaker = (g, cx, w, y0, h, z, mat, dir = 1, pull = null, wall = false) => {   // wall: wall cabinets, pulls at the bottom of the door   // shaker doors: separate door slabs with dark 4 mm reveals, a raised bevelled 6 cm frame, soft shadow inside the frame
    const n = Math.max(1, Math.round(w / .6)), dw = w / n, f = Math.min(.062, h * .2), gap = .004, ts = .018, tf = .014, zs = z + dir * (.002 + ts / 2), zf = z + dir * (.002 + ts + tf / 2), zo = z + dir * (.002 + ts + .0006);
    g.add(box(w, h, .002, M.groove, cx, y0, z + dir * .001));
    for (let i = 0; i < n; i++) { const x = cx - w / 2 + dw * (i + .5), ww = dw - gap, hh = h - gap, yb = y0 + gap / 2;
      g.add(rb(ww, hh, ts, .002, mat, x, yb, zs));
      for (const [bx, by, bw, bh] of [[x, yb, ww, f], [x, yb + hh - f, ww, f], [x - ww / 2 + f / 2, yb + f, f, hh - 2 * f], [x + ww / 2 - f / 2, yb + f, f, hh - 2 * f]]) g.add(rb(bw, bh, tf, .003, mat, bx, by, zf));
      g.add(box(ww - 2 * f, .016, .001, M.shade, x, yb + hh - f - .016, zo), box(.012, hh - 2 * f - .016, .001, M.shade, x - ww / 2 + f + .006, yb + f, zo));   // light from above: shadow under the top rail and beside the stile
      if (pull) g.add(box(.012, Math.min(.3, h * .4), .02, pull, x + (i % 2 ? -1 : 1) * (dw / 2 - .1), wall ? y0 + Math.max(f + .02, h * .07) : y0 + h * .55, z + dir * (.002 + ts + tf + .01))); }
  };
  F.island = (w = 2.6, d = 1, stools = 4) => {
    const im = M.isl || M.black, g = grp(rb(w - .1, .88, d - .32, .02, im, 0, 0, .16), rb(w, .05, d, .01, M.itop || M.quartz, 0, .88), box(.5, .02, .38, M.metal, .2, .93, .2));
    if (M.tap) g.add(cyl(.014, .014, .34, M.tap, .2, .93, -.04), box(.02, .02, .16, M.tap, .2, 1.25, .04), cyl(.01, .01, .05, M.tap, .2, 1.21, .11), cyl(.01, .01, .1, M.tap, .32, .93, -.04));   // gooseneck tap behind the sink (finish: tap)
    decor(g, w / 2 - .35, .93, -.05);
    if (im.userData.muv) { shaker(g, 0, w - .14, .08, .76, d / 2, im, 1, M.pull); shaker(g, 0, w - .14, .08, .76, -d / 2 + .32, im, -1); }
    for (let i = 0; i < stools; i++) { const s = F.stool(); s.userData.loose = true; s.position.set(-w / 2 + w / stools * (i + .5), 0, -d / 2 - .22); g.add(s); }
    return g;
  };
  F.counter = (len, d = .64, upper = true, wallH = 2.6, gap = 0, mat, upExt = [0, 0], splash = .64) => {   // upExt: carry the wall cabinets past either end, to meet the run around a corner; splash: backsplash height (0 under a window)
    const cab = mat || M.cab || M.black, pull = M.pull || M.brass, up = mat || M.upper || cab, g = grp(rb(len, .86, d - .04, .01, cab, 0, 0, .02), rb(len, .04, d, .01, mat ? M.quartz : M.top || M.quartz, 0, .86, 0), ...(splash > 0 ? [box(len, splash, .02, M.splash || M.hex, 0, .9, -d / 2 + .01)] : []));
    if (cab.userData.muv) { shaker(g, 0, len - .02, .08, .58, d / 2, cab, 1, pull); shaker(g, 0, len - .02, .68, .16, d / 2, cab); g.add(box(len - .04, .07, .01, M.black, 0, 0, d / 2 - .03)); }   // doors, drawer row, toe kick
    else { for (let x = -len / 2 + .3; x < len / 2 - .1; x += .6) g.add(box(.012, .3, .015, pull, x, .5, d / 2 + .01));
    for (let x = -len / 2 + .6; x < len / 2 - .05; x += .6) g.add(box(.006, .72, .006, M.metal, x, .07, d / 2 - .005));   // door seams
    g.add(box(len - .04, .006, .006, M.metal, 0, .7, d / 2 - .005), box(len - .04, .07, .01, M.black, 0, 0, d / 2 - .03)); }   // drawer line and toe kick
    if (upper) {   // wall cabinets up to the cut wall height, split around a centred hood when gap > 0
      const y = Math.max(1.42, wallH - .74), h = Math.min(.74, wallH - y), z = -d / 2 + .18;
      const runs = gap ? [[-(gap / 2 + (len - gap) / 4), (len - gap) / 2], [gap / 2 + (len - gap) / 4, (len - gap) / 2]] : [[0, len]];
      const [ea, eb] = upExt; runs[0][0] -= ea / 2; runs[0][1] += ea; runs[runs.length - 1][0] += eb / 2; runs[runs.length - 1][1] += eb;
      // under-cabinet lights: an LED strip under each run, a warm wash down the backsplash and a soft pool on the counter. No real lights, so it costs nothing to draw
      if (!M.ucWash) { M.ucWash = M.glow.clone(); M.ucWash.alphaMap = ucTex(); M.ucWash.color.set(0xffc98a); M.ucWash.opacity = .5; M.ucPool = M.ucWash.clone(); M.ucPool.opacity = .38; }
      const ucPlane = (pw, ph, mat, px, py, pz, flat) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), mat); if (flat) q.rotation.x = -Math.PI / 2; q.position.set(px, py, pz); q.renderOrder = 3; q.userData.noShadow = true; g.add(q); };
      for (const [cx, w] of runs) { if (w < .3) continue;
        const strip = box(w - .1, .012, .025, M.lamp, cx, y - .012, -d / 2 + .3); strip.userData.noShadow = true; g.add(strip);
        ucPlane(w - .04, y - .9, M.ucWash, cx, (.9 + y) / 2, -d / 2 + .024);
        ucPlane(w - .04, .42, M.ucPool, cx, .904, -d / 2 + .23, true); }
      for (const [cx, w] of runs) { g.add(rb(w, h, .36, .01, up, cx, y, z)); if (up.userData.muv) { shaker(g, cx, w - .02, y, h, z + .18, up, 1, pull, true); continue; }
        for (let x = cx - w / 2 + .3; x < cx + w / 2 - .1; x += .6) { g.add(box(.012, .18, .015, pull, x + .22, y + .04, z + .19)); g.add(box(.008, h - .03, .006, M.metal, x + .3, y + .015, z + .182)); } }
    }
    return g;
  };
  // wood-wrapped hood (finish: hood), as in the finished homes: a flat header flush with the wall-cabinet doors, a framed canopy sloping out to a framed apron, and a stainless insert with baffle filters and two lights underneath
  const woodHood = (w, hm) => {
    const g = grp(), zb = -.32, y0 = 1.56, ah = .115, ya = y0 + ah, y1 = 1.93, yT = 2.148, zh = .072, zs = .05, zf = .215, zc = zf - .014, D = zf - zb;
    g.add(rb(w, yT - y1, zh - zb, .004, hm, 0, y1, (zh + zb) / 2));   // header
    g.add(mesh(prismGeo([[zb, ya - .01], [zc, ya - .01], [zs, y1 + .01], [zb, y1 + .01]], w, true), hm));   // sloped canopy
    const dy = y1 - ya, dz = zs - zc, L = Math.hypot(dy, dz), th = Math.atan2(dz, dy), ny = -dz / L, nz = dy / L;
    for (const sx of [-1, 1]) { const st = rb(.062, L - .004, .014, .003, hm); st.rotation.x = th; st.position.set(sx * (w / 2 - .031), (ya + y1) / 2 + ny * .007, (zc + zs) / 2 + nz * .007); g.add(st); }   // canopy stiles
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(w - .13, .05), M.shade); sh.rotation.x = th; sh.position.set(0, y1 - .025 * dy / L + ny * .001, zs - .025 * dz / L + nz * .001); sh.userData.noShadow = true; g.add(sh);   // shadow under the header
    g.add(rb(w, ah, D, .005, hm, 0, y0, (zf + zb) / 2));   // apron
    g.add(rb(w, .028, .014, .003, hm, 0, ya - .028, zf + .007), rb(w, .028, .014, .003, hm, 0, y0, zf + .007));
    for (const sx of [-1, 1]) g.add(rb(.055, ah - .056, .014, .003, hm, sx * (w / 2 - .0275), y0 + .028, zf + .007));
    g.add(box(w - .11, .012, .001, M.shade, 0, ya - .04, zf + .0008));
    const liner = box(w - .09, .008, D - .07, M.metal, 0, y0 - .008, (zf + zb) / 2 - .005), fw = (w - .2) / 2, fd = D - .2, fz = (zf + zb) / 2 - .02; g.add(liner);   // stainless insert
    for (const sx of [-1, 1]) { g.add(box(fw, .006, fd, M.metal, sx * (fw / 2 + .01), y0 - .014, fz));
      for (let i = 0; i < 9; i++) g.add(box(fw - .03, .003, .009, M.groove, sx * (fw / 2 + .01), y0 - .0165, fz - fd / 2 + fd * (i + .5) / 9));   // baffle slots
      const led = cyl(.02, .02, .004, M.lamp, sx * (w / 2 - .1), y0 - .0125, zf - .055, 20); led.userData.noShadow = true; g.add(led); }
    return g;
  };
  // gas cooktop (finish: gas): black glass, five burners under three cast-iron grates, knobs along the front
  const gasTop = () => { const k = M.blackMatte, a = [box(.76, .012, .52, M.black, 0, .9, 0)];
    for (const [x, z] of [[-.25, -.12], [-.25, .12], [0, 0], [.25, -.12], [.25, .12]]) a.push(cyl(.04, .048, .016, k, x, .912, z, 18));
    for (const gx of [-.25, 0, .25]) { a.push(box(.012, .012, .44, k, gx - .105, .93, -.01), box(.012, .012, .44, k, gx + .105, .93, -.01)); for (const z of [-.225, -.01, .205]) a.push(box(.222, .012, .012, k, gx, .93, z)); }
    for (let i = 0; i < 5; i++) a.push(cyl(.017, .017, .02, M.metal, -.2 + i * .1, .912, .236, 14));
    return a; };
  // tall oven cabinet, as in the finished homes: a drawer, two stacked wall ovens with bar handles, and a pair of doors above
  F.ovenTower = (h = 2.15, mat, w = .78, d = .64) => {
    const cab = mat || M.cab || M.black, pull = M.pull || M.brass, zf = d / 2, g = grp(rb(w, h, d, .01, cab), box(w - .04, .07, .012, M.black, 0, 0, zf - .004));
    if (cab.userData.muv) { shaker(g, 0, w - .02, .1, .3, zf, cab, 1); g.add(rb(.2, .012, .022, .004, pull, 0, .3, zf + .045)); }
    g.add(box(w - .05, 1.3, .016, M.metal, 0, .43, zf + .008));
    for (const y0 of [.45, 1.09]) g.add(box(w - .1, .44, .012, M.screen, 0, y0 + .01, zf + .018), rb(w - .16, .024, .03, .01, M.metal, 0, y0 + .4, zf + .05), box(w - .1, .1, .012, M.black, 0, y0 + .5, zf + .018), box(.12, .03, .004, M.screen, 0, y0 + .535, zf + .026));
    if (cab.userData.muv) { const y = 1.76, dh = h - y, hw = (w - .02) / 2; if (dh > .2) for (const sx of [-1, 1]) { shaker(g, sx * hw / 2, hw, y, dh, zf, cab, 1); g.add(rb(.012, Math.min(.14, dh * .45), .022, .004, pull, sx * .045, y + .035, zf + .045)); } }
    return g;
  };
  // fridge alcove framed in cabinetry: a tall cabinet either side, doors across the top, the fridge between
  F.fridgeSurround = (w = 1.75, h = 2.15, mat, d = .66) => {
    const cab = mat || M.cab || M.black, pull = M.pull || M.brass, side = .36, op = w - 2 * side, zf = d / 2, g = grp(rb(op, h - 1.82, d, .01, cab, 0, 1.82));
    for (const sx of [-1, 1]) { const x = sx * (w / 2 - side / 2); g.add(rb(side, h, d, .01, cab, x), box(side - .04, .07, .012, M.black, x, 0, zf - .004));
      if (cab.userData.muv) { shaker(g, x, side - .02, .1, 1.1, zf, cab, 1); shaker(g, x, side - .02, 1.22, h - 1.22, zf, cab, 1); for (const py of [.95, 1.3]) g.add(rb(.012, .16, .022, .004, pull, x - sx * (side / 2 - .06), py, zf + .045)); } }
    if (cab.userData.muv) { const hw = (op - .02) / 2; for (const sx of [-1, 1]) { shaker(g, sx * hw / 2, hw, 1.82, h - 1.82, zf, cab, 1); g.add(rb(.012, .1, .022, .004, pull, sx * .045, 1.85, zf + .045)); } }
    g.add(rb(op - .06, 1.79, d - .02, .02, M.metal, 0, 0, .03), box(op - .08, .006, .01, M.groove, 0, .64, zf + .022), box(.006, 1.14, .01, M.groove, 0, .65, zf + .022));   // french-door fridge over a freezer drawer
    for (const sx of [-1, 1]) g.add(rb(.016, .7, .03, .006, M.metal, sx * .035, .95, zf + .05)); g.add(rb(op - .3, .016, .03, .006, M.metal, 0, .52, zf + .05));
    return g;
  };
  F.range = (w = .9) => grp(M.gas ? gasTop() : box(.76, .02, .52, M.black, 0, .905, 0), M.hood?.userData.muv ? woodHood(w, M.hood) : [box(.72, .32, .42, M.metal, 0, 1.52, -.11), box(.34, .3, .28, M.metal, 0, 1.84, -.17)]);   // stainless hood unless the plan sets finish.hood
  // pantry cabinet run, as in the finished homes: drawer-over-door base cabinets under a quartz top with no tile, wall cabinets above, and a
  // built-in microwave in a deeper cabinet at one end (micro: -1 left end, 1 right end, 0 none). Brass bar pulls throughout
  F.pantryRun = (len, d = .62, wallH = 2.6, mat, micro = -1) => {
    const cab = mat || M.cab || M.black, mw = micro ? Math.min(.76, len * .4) : 0, keep = M.pull; M.pull = M.gold;
    const g = F.counter(len, d, true, wallH, 0, cab, micro < 0 ? [-mw, 0] : [0, -mw], 0); M.pull = keep;
    if (cab.userData.muv) { const w = len - .02, n = Math.max(1, Math.round(w / .6)), dw = w / n;   // a bar pull on every drawer
      for (let i = 0; i < n; i++) g.add(rb(Math.min(.2, dw * .4), .012, .022, .004, M.gold, -w / 2 + dw * (i + .5), .754, d / 2 + .045)); }
    if (micro) { const y = Math.max(1.42, wallH - .74), top = y + Math.min(.74, wallH - y), yb = y - .05, mh = .4, x0 = Math.sign(micro) * (len / 2 - mw / 2), dp = .44, zf = -d / 2 + dp, fw = mw - .05, gw = fw * .72;
      g.add(rb(mw, top - yb, dp, .01, cab, x0, yb, -d / 2 + dp / 2));   // deeper cabinet box
      g.add(rb(fw, mh - .03, .03, .006, M.black, x0, yb + .02, zf + .014), box(fw, .012, .034, M.metal, x0, yb + .02, zf + .016));   // microwave: black frame, stainless lower edge
      g.add(box(gw - .03, mh - .1, .004, M.screen, x0 - fw / 2 + gw / 2 + .005, yb + .058, zf + .03));   // glass door
      const kx = x0 + fw / 2 - (fw - gw) / 2; g.add(box(fw - gw - .05, .03, .003, M.screen, kx, yb + mh - .085, zf + .03));   // display
      for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) g.add(box(.012, .009, .002, M.metal, kx + (c - 1) * .026, yb + .08 + r * .03, zf + .03));   // keypad
      if (cab.userData.muv) { const dh = top - yb - mh, hw = (mw - .02) / 2; for (const sx of [-1, 1]) { shaker(g, x0 + sx * hw / 2, hw, yb + mh, dh, zf, cab, 1);
        g.add(rb(.012, Math.min(.14, dh * .45), .022, .004, M.gold, x0 + sx * .045, yb + mh + .035, zf + .045)); } } }
    return g;
  };
  // built-in pantry shelving: painted white, floor to ceiling, thick shelves between full-height dividers, left empty
  F.pantryShelves = (len, h = 2.1, d = .38) => {
    const g = grp(box(len, .09, d - .04, M.white, 0, 0, -.02)), bays = Math.max(1, Math.round(len / .95)), bw = len / bays;
    for (let i = 0; i <= bays; i++) g.add(box(.035, h, d, M.white, -len / 2 + i * bw + (i === 0 ? .0175 : i === bays ? -.0175 : 0), 0));
    for (let y = .09; y < h - .2; y += .4) g.add(box(len - .035, .04, d - .005, M.white, 0, y, -.0025));
    g.add(box(len, .04, d, M.white, 0, h - .04), box(len - .035, h - .13, .012, M.white, 0, .09, -d / 2 + .006));
    return g;
  };
  F.fridge = () => grp(rb(.92, 2.05, .72, .02, M.metal), box(.012, 1.3, .02, M.black, -.04, .7, .37), box(.012, 1.3, .02, M.black, .04, .7, .37));
  // tubs: one porcelain shell (outside, rolled rim, sloped basin, flat floor) swept round a superellipse, so from above it reads as a real basin
  const tubShell = (L, W, rings) => {
    const seg = 96, pos = [], idx = [], R = rings.length;
    for (const [k, ins, y, n] of rings) for (let i = 0; i < seg; i++) { const t = i / seg * Math.PI * 2, c = Math.cos(t), sn = Math.sin(t), e = 2 / n;
      const a = Math.max(.02, L / 2 * k - ins), b = Math.max(.02, W / 2 * k - ins); pos.push(a * Math.sign(c) * Math.abs(c) ** e, y, b * Math.sign(sn) * Math.abs(sn) ** e); }
    for (let r = 0; r < R - 1; r++) for (let i = 0; i < seg; i++) { const a = r * seg + i, b = r * seg + (i + 1) % seg; idx.push(a, a + seg, b, b, a + seg, b + seg); }
    pos.push(0, rings[R - 1][2], 0); for (let i = 0; i < seg; i++) idx.push((R - 1) * seg + i, R * seg, (R - 1) * seg + (i + 1) % seg);   // basin floor
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  };
  // freestanding oval soaker like the finished homes: narrow foot, sides swelling to a thin rolled rim, deep sloped basin; floor-mounted gooseneck filler at one end
  F.tub = (l = 1.6, w = .8) => {
    const H = .6, n = 2.5, rings = [[.8, 0, 0, n], [.86, 0, .04, n], [.93, 0, .13, n], [.975, 0, .26, n], [.995, 0, .42, n], [1, 0, H - .03, n], [1, .003, H - .01, n], [1, .012, H, n], [1, .026, H, n], [1, .034, H - .01, n], [1, .038, H - .035, n],
      [.985, .045, H - .12, n], [.95, .052, .34, n], [.88, .06, .22, n], [.8, .075, .15, n], [.7, .09, .125, n], [.55, .1, .12, n]];
    const f = M.fixture || M.brass, g = grp(mesh(tubShell(l, w, rings), M.porcelain), cyl(.032, .032, .004, f, l * .24, .12, 0));   // drain toward the filler end
    g.add(cyl(.03, .04, .04, f, l / 2 + .13, 0, 0), cyl(.017, .017, .86, f, l / 2 + .13, .02, 0), box(.2, .025, .025, f, l / 2 + .04, .86, 0), cyl(.012, .012, .07, f, l / 2 - .05, .8, 0));
    return g;
  };
  // alcove tub-shower: squared apron and deck, rounded basin inside
  F.builtTub = (l = 1.55, w = .8, tile = '') => {
    const H = .55, rings = [[1, 0, 0, 14], [1, 0, H - .015, 14], [1, .006, H, 14], [1, .085, H, 6], [1, .095, H - .015, 4.5], [.99, .1, H - .1, 4], [.95, .11, .16, 3.6], [.9, .13, .1, 3.4], [.75, .14, .09, 3.2]];
    const g = grp(mesh(tubShell(l, w, rings), M.porcelain), cyl(.03, .03, .004, M.fixture || M.brass, l * .36, .09, 0));
    if (tile) { const fx = M.fixture || M.brass, T = 2.1, e = tile.includes('l') ? -1 : 1;   // tiled shower surround: the back wall and the end wall that carries the valve and head
      g.add(box(l, T - H, .015, M.quartz, 0, H, -w / 2 + .008), box(.015, T - H, w, M.quartz, e * (l / 2 - .008), H, 0));
      g.add(cyl(.045, .045, .02, fx, e * (l / 2 - .14), 1.92, 0, 18), box(.13, .014, .014, fx, e * (l / 2 - .075), 1.95, 0), box(.014, .1, .1, fx, e * (l / 2 - .022), 1.1, 0), box(.07, .02, .02, fx, e * (l / 2 - .05), .72, 0)); }
    return g;
  };
  F.vanity = (len = 1.5, sinks = 2, mirror = true, mat) => {
    const vm = mat || M.van || M.walnut, g = grp(rb(len, .82, .52, .02, vm), rb(len, .04, .56, .01, M.quartz, 0, .82));
    if (vm.userData.muv) shaker(g, 0, len - .04, .08, .7, .26, vm, 1, M.pull || M.black);
    const fx = M.fixture || M.black;
    const vlight = (x, w) => {   // wall bar with three frosted globes on short arms, like the finished homes
      g.add(rb(w, .05, .03, .01, fx, x, 1.95, -.245));
      for (const k of [-1, 0, 1]) { const gx = x + k * (w / 2 - .07);
        g.add(cyl(.008, .008, .04, fx, gx, 1.93, -.205), cyl(.03, .02, .03, fx, gx, 1.9, -.18));
        const s = mesh(new THREE.SphereGeometry(.05, 18, 12), M.lamp, gx, 1.86, -.18); g.add(s); }
      // the lights are on: warm wash up the wall, a soft pool on the counter, and a real light that fills the bath
      if (!M.vglow) { M.vglow = M.glow.clone(); M.vglow.opacity = .62; M.vglow.color.set(0xffc07a); M.vhalo = M.glow.clone(); M.vhalo.opacity = .9; M.vhalo.color.set(0xffd9a8); }
      const glowPlane = (gw, gh, mat, px, py, pz, flat) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(gw, gh), mat); if (flat) q.rotation.x = -Math.PI / 2; q.position.set(px, py, pz); q.renderOrder = 3; q.userData.noShadow = true; g.add(q); };
      glowPlane(w * 1.9, 1.05, M.vglow, x, 1.78, -.238);                      // warm wash fanning up and down the wall
      for (const k of [-1, 0, 1]) glowPlane(.2, .2, M.vhalo, x + k * (w / 2 - .07), 1.86, -.12);   // bright halo around each globe
      glowPlane(Math.max(.7, w * 1.3), .5, M.vglow, x, .866, -.03, true);      // light falling on the counter
      const l = new THREE.PointLight(0xffc98e, 2.6, 3.2, 2); l.position.set(x, 1.7, .25); l.userData.base = 2.6; g.add(l);
    };
    for (let i = 0; i < sinks; i++) {
      const x = -len / 2 + len / sinks * (i + .5);
      const s = mesh(new THREE.CylinderGeometry(.2, .2, .015, 32), M.porcelain, x, .87, .02); s.scale.z = .7; g.add(s);
      g.add(cyl(.012, .012, .18, M.fixture || M.black, x, .86, -.2));
      if (mirror) vlight(x, Math.min(.62, len / sinks - .25));   // vanity light bar over each mirror
      if (mirror && M.mirror) { const mw = Math.min(.8, len / sinks - .2), mh = .74, fr = .025;   // framed rectangular mirror (finish: mirror)
        for (const [bx, by, bw, bh] of [[x, 1.14, mw, fr], [x, 1.14 + mh - fr, mw, fr], [x - mw / 2 + fr / 2, 1.14, fr, mh], [x + mw / 2 - fr / 2, 1.14, fr, mh]]) g.add(rb(bw, bh, .025, .008, M.mirror, bx, by, -.25));
        g.add(box(mw - .02, mh - .02, .004, M.glass, x, 1.15, -.255)); }
      else if (mirror) { const t = mesh(new THREE.TorusGeometry(.32, .025, 8, 40), M.black, x, 1.55, -.26); g.add(t); const gl = mesh(new THREE.CircleGeometry(.31, 40), M.glass, x, 1.55, -.255); g.add(gl); }
    }
    return g;
  };
  // small pieces for utility rooms: an undermount sink with a gooseneck tap, a run of wall cabinets, floating wood shelves
  F.sink = (fx) => { const f = fx || M.black; return grp(box(.5, .012, .38, M.metal, 0, .896, .03), box(.42, .004, .3, M.groove, 0, .906, .03), cyl(.014, .014, .32, f, 0, .9, -.2), box(.02, .02, .17, f, 0, 1.2, -.125), cyl(.01, .01, .05, f, 0, 1.16, -.04)); };
  F.wallCab = (len, wallH = 2.6, mat) => { const up = mat || M.upper || M.cab || M.black, y = Math.max(1.42, wallH - .74), h = Math.min(.74, wallH - y), g = grp(rb(len, h, .36, .01, up, 0, y));
    if (up.userData.muv) shaker(g, 0, len - .02, y, h, .18, up, 1, M.pull || M.brass, true); return g; };
  F.floatShelves = (len, n = 2, z = 0, gap = 0, y0 = 1.36, mat) => { const g = grp(), sm = mat || M.maple;   // gap: leave the middle open (for a hood); z: shift toward the wall (-)
    const runs = gap ? [[-(gap / 2 + (len - gap) / 4), (len - gap) / 2], [gap / 2 + (len - gap) / 4, (len - gap) / 2]] : [[0, len]];
    for (const [cx, w] of runs) for (let i = 0; i < n; i++) g.add(rb(w, .055, .26, .008, sm, cx, y0 + i * .42, z)); return g; };
  F.toilet = () => grp(rb(.4, .4, .2, .04, M.porcelain, 0, .35, -.25), rb(.38, .4, .55, .16, M.porcelain, 0, 0, 0));
  F.shower = (w = 1, d = 1, open = 'f') => {   // framed black glass on every open side; the front panel carries the handle
    const g = grp(box(w, .06, d, M.marble), cyl(.1, .1, .02, M.black, 0, 2.0, -d / 2 + .2), cyl(.01, .01, .25, M.black, 0, 1.9, -d / 2 + .08));
    const panel = (len, x, z, ry, handle) => { const p = grp(box(len, .08, .04, M.marble, 0, 0, 0), box(len - .04, 1.9, .012, M.glass, 0, .08, 0), box(.025, 1.9, .03, M.black, -len / 2 + .012, .08, 0), box(.025, 1.9, .03, M.black, len / 2 - .012, .08, 0), box(len, .025, .03, M.black, 0, 1.96, 0));
      if (handle) p.add(box(.015, .35, .015, M.black, len / 2 - .28, .95, .02)); p.position.set(x, 0, z); p.rotation.y = ry; g.add(p); };
    if (open.includes('f')) panel(w, 0, d / 2, 0, true);
    if (open.includes('b')) panel(w, 0, -d / 2, 0, !open.includes('f'));
    if (open.includes('l')) panel(d, -w / 2, 0, Math.PI / 2, !/[fb]/.test(open));
    if (open.includes('r')) panel(d, w / 2, 0, Math.PI / 2, false);
    return g;
  };
  F.washer = () => { const g = grp(rb(.62, .88, .62, .03, M.white)); const d = mesh(new THREE.CylinderGeometry(.2, .2, .03, 30), M.screen, 0, .45, .31); d.rotation.x = Math.PI / 2; g.add(d); return g; };
  F.tvWall = (w = 1.8) => {   // slatted walnut media console with a slim wall-mounted TV above
    const con = fitModel(M, 'modern_wooden_cabinet', { w: Math.min(w, 2.1) }) || grp(rb(w, .45, .42, .02, M.walnut));
    const tv = grp(rb(1.42, .82, .035, .01, M.blackMatte, 0, .96, -.17), box(1.38, .78, .004, M.screen, 0, .98, -.15));
    const g = grp(con, tv); decor(g, w * .3, .5, .02); return g;
  };
  // TV hung on the wall above a fireplace, facing the sofa (same anchor and turn as the fireplace)
  F.tvMount = (w = 1.4, y0 = 1.4, z = .1) => grp(rb(w, w * .57, .035, .01, M.blackMatte, 0, y0, z), box(w - .04, w * .57 - .04, .004, M.screen, 0, y0 + .02, z + .019));
  F.desk = () => grp(rb(1.3, .04, .6, .01, M.oakFurn, 0, .74), box(.04, .74, .55, M.black, -.6), box(.04, .74, .55, M.black, .6), cyl(.06, .08, .3, M.pot, .45, .78), cyl(.1, .15, .18, M.lamp, .45, 1.02), pool(M, .4, .45, .79, 0), F.chairAt(0, .45));
  F.chairAt = (x, z) => { const c = F.chair(M.oakFurn); c.position.set(x, 0, z); c.rotation.y = Math.PI; return c; };
  F.shelves = (len, h = 2, d = .35) => { const g = grp(); for (let y = .02; y < h; y += .42) g.add(box(len, .03, d, M.white, 0, y)); g.add(box(.03, h, d, M.white, -len / 2), box(.03, h, d, M.white, len / 2));
    const parts = [], col = new THREE.Color(), PAL = [0x2f3a40, 0x8b6b4a, 0xd9d2c3, 0x5b6b56, 0x7a2f2a, 0xc8b28a, 0x3c3c3c, 0xe8e2d6, 0x6e7f8f];   // book spines, one draw call per bookcase
    for (let y = .05; y < h - .4; y += .42) { let x = -len / 2 + .05;
      while (x < len / 2 - .08) { if (Math.random() < .14) { if (len > .8 && Math.random() < .5) { const v = F.vase(1 + Math.floor(rnd(0, 3)), rnd(.2, .3)); v.position.set(x + .1, y, 0); v.userData.loose = true; g.add(v); } x += rnd(.18, .3); continue; }
        const run = Math.floor(rnd(5, 14)), lean = Math.random() < .2;
        for (let k = 0; k < run && x < len / 2 - .06; k++) { const bw = rnd(.018, .04), bh = rnd(.19, .3), bd = d * rnd(.62, .78); const bg = new THREE.BoxGeometry(bw, bh, bd); bg.translate(0, bh / 2, 0);
          if (lean && k === run - 1) { bg.rotateZ(-.25); bg.translate(.04, 0, 0); } bg.translate(x + bw / 2, y, d / 2 - bd / 2 - .02);
          col.setHex(PAL[Math.floor(rnd(0, PAL.length))]).multiplyScalar(rnd(.8, 1.1)); const n = bg.attributes.position.count, c = new Float32Array(n * 3); for (let q = 0; q < n; q++) col.toArray(c, q * 3); bg.setAttribute('color', new THREE.BufferAttribute(c, 3));
          parts.push(bg); x += bw + .002; }
        x += rnd(.04, .12); } }
    if (parts.length) { M.books ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8 }); const bm = mesh(mergeGeometries(parts), M.books); bm.userData.loose = true; g.add(bm); }
    return g; };
  F.closetRod = (len) => { const g = grp(box(len, .03, .55, M.white, 0, 1.7), cyl(.015, .015, len, M.metal, 0, 1.6)); g.children[1].rotation.z = Math.PI / 2; g.children[1].position.y = 1.62;
    for (let x = -len / 2 + .1; x < len / 2 - .05; x += .07) g.add(box(.02, rnd(.7, 1.05), .45, [M.linen, M.charcoal, M.cream, M.sage][Math.floor(Math.random() * 4)], x, rnd(.55, .9))); return g; };
  F.cubbies = (len) => { const lk = M.dropZone;
    if (lk?.userData.muv) {   // built-in drop zone (finish: dropZone): open cubbies under a wood bench, a panelled back with hooks, a row of open boxes on top
      const n = Math.max(2, Math.round(len / .65)), bw = len / n, g = grp(box(len, .04, .42, lk, 0, 0), rb(len + .02, .055, .46, .01, M.maple, 0, .43, .01), box(len, 1.12, .03, lk, 0, .48, -.195), box(len, .03, .36, lk, 0, 1.6, -.03), box(len, .03, .36, lk, 0, 1.94, -.03), box(len, .34, .02, lk, 0, 1.6, -.2));
      for (let i = 0; i <= n; i++) { const x = -len / 2 + i * bw + (i === 0 ? .02 : i === n ? -.02 : 0); g.add(box(.04, .43, .4, lk, x, 0), box(.03, .34, .36, lk, x, 1.6, -.03), box(.045, 1.12, .012, lk, x, .48, -.175)); }
      g.add(box(len, .06, .012, lk, 0, 1.3, -.175));
      for (let i = 0; i < n; i++) g.add(cyl(.012, .012, .06, M.black, -len / 2 + bw * (i + .5), 1.29, -.14), cyl(.02, .02, .012, M.black, -len / 2 + bw * (i + .5), 1.25, -.12));
      return g; }
    const g = grp(rb(len, .45, .42, .02, M.walnut, 0, 0), rb(len, .06, .44, .02, M.oakFurn, 0, .45), box(len, 1.1, .05, M.locker || M.black, 0, .5, -.2), box(len, .3, .36, M.locker || M.black, 0, 1.6, -.03));
    for (let x = -len / 2 + .25; x < len / 2; x += .5) g.add(cyl(.02, .02, .08, M.brass, x, 1.3, -.15)); return g; };
  /* cars: three body types from a refined side profile, rounded in plan (tapered nose and tail) and pulled in above the beltline (tumblehome) */
  const CARS = {
    suv:   { L: 4.7, W: 1.88, wb: 1.42, wr: .37, belt: 1.08, top: 1.66,
      body: [['m', -2.3, .34], ['l', -2.34, .64], ['q', -2.34, .98, -2.18, 1.06], ['l', -1.98, 1.52], ['q', -1.88, 1.62, -1.6, 1.63], ['l', .28, 1.62], ['q', .46, 1.6, .58, 1.5], ['l', 1.3, 1.04], ['q', 1.42, .98, 1.72, .96], ['l', 2.2, .9], ['q', 2.37, .86, 2.37, .68], ['l', 2.34, .34]],
      dlo: [[-1.93, 1.09], [-1.8, 1.49], [.3, 1.51], [1.12, 1.08]], ws: [[.58, 1.5], [1.3, 1.04]], rw: [[-2.18, 1.06], [-1.98, 1.52]], rails: true },
    sedan: { L: 4.72, W: 1.84, wb: 1.4, wr: .33, belt: .98, top: 1.45,
      body: [['m', -2.32, .32], ['l', -2.36, .6], ['q', -2.36, .86, -2.18, .9], ['l', -1.62, .97], ['q', -1.42, .99, -1.24, 1.1], ['l', -.78, 1.39], ['q', -.58, 1.45, -.32, 1.45], ['l', .32, 1.44], ['q', .52, 1.43, .66, 1.32], ['l', 1.3, .98], ['q', 1.46, .91, 1.78, .89], ['l', 2.18, .82], ['q', 2.36, .78, 2.36, .6], ['l', 2.34, .32]],
      dlo: [[-1.24, 1.02], [-.74, 1.36], [.36, 1.37], [1.14, .99]], ws: [[.66, 1.32], [1.3, .98]], rw: [[-1.24, 1.1], [-.78, 1.39]] },
    truck: { L: 5.3, W: 1.92, wb: 1.62, wr: .4, belt: 1.24, top: 1.9,
      body: [['m', -2.62, .44], ['l', -2.64, 1.14], ['l', -.86, 1.14], ['l', -.84, 1.84], ['q', -.8, 1.9, -.62, 1.9], ['l', .5, 1.89], ['q', .68, 1.87, .78, 1.77], ['l', 1.32, 1.3], ['q', 1.44, 1.22, 1.72, 1.2], ['l', 2.46, 1.12], ['q', 2.64, 1.08, 2.64, .88], ['l', 2.62, .44]],
      dlo: [[-.72, 1.34], [-.7, 1.8], [.5, 1.81], [1.2, 1.33]], ws: [[.78, 1.77], [1.32, 1.3]], rw: null, bed: true }
  };
  const carGeo = k => {
    if (CAR[k]) return CAR[k]; const C = CARS[k], L2 = C.L / 2, arch = C.wr + .07, gy = C.body[0][2];
    const sh = new THREE.Shape(); for (const [op, a, b, c, d] of C.body) op === 'm' ? sh.moveTo(a, b) : op === 'l' ? sh.lineTo(a, b) : sh.quadraticCurveTo(a, b, c, d);
    const y0 = C.wr - .04;   // wheel arches cut into the sill
    sh.lineTo(C.wb + arch, gy); sh.lineTo(C.wb + arch, y0); sh.absarc(C.wb, y0, arch, 0, Math.PI, false); sh.lineTo(-C.wb + arch, gy); sh.lineTo(-C.wb + arch, y0); sh.absarc(-C.wb, y0, arch, 0, Math.PI, false); sh.lineTo(C.body[0][1], gy);
    const shape3 = (geo, W) => { geo.translate(0, 0, -W / 2); const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) { const u = p.getX(i), v = p.getY(i), e = Math.max(0, (Math.abs(u) - (L2 - .7)) / .7), th = Math.min(1, Math.max(0, (v - C.belt) / (C.top - C.belt)));
        p.setZ(i, p.getZ(i) * (1 - .1 * e * e) * (1 - .14 * th)); }
      geo.rotateY(-Math.PI / 2); geo.computeVertexNormals(); return geo; };
    const body = shape3(new THREE.ExtrudeGeometry(sh, { depth: C.W - .16, bevelEnabled: true, bevelThickness: .08, bevelSize: .06, bevelSegments: 5, curveSegments: 16 }), C.W - .16);
    const gl = new THREE.Shape(); C.dlo.forEach(([u, v], i) => i ? gl.lineTo(u, v) : gl.moveTo(u, v)); gl.lineTo(...C.dlo[0]);
    const glass = shape3(new THREE.ExtrudeGeometry(gl, { depth: C.W + .012, bevelEnabled: false }), C.W + .012);
    const tire = new THREE.TorusGeometry(C.wr - .085, .085, 14, 32); tire.rotateY(Math.PI / 2);
    const rim = new THREE.CylinderGeometry(C.wr - .12, C.wr - .12, .05, 28); rim.rotateZ(Math.PI / 2);
    return CAR[k] = { C, body, glass, tire, rim };
  };
  F.car = (paint, type = 'suv') => {
    const { C, body, glass, tire, rim } = carGeo(CARS[type] ? type : 'suv'), g = grp(mesh(body, paint), mesh(glass, M.carGlass)), wTop = (C.W - .12) * .86;
    const pane = ([[u1, v1], [u2, v2]], back) => { const len = Math.hypot(u2 - u1, v2 - v1), n = new THREE.Vector2(v2 - v1, -(u2 - u1)).normalize(); if (n.y < 0) n.multiplyScalar(-1);
      const pm = mesh(new THREE.PlaneGeometry(wTop, len - .06), M.carGlass, 0, (v1 + v2) / 2 + n.y * .085, (u1 + u2) / 2 + n.x * .085); pm.position.y -= 0; pm.lookAt(pm.position.x, pm.position.y + n.y, pm.position.z + n.x); g.add(pm); };
    pane(C.ws); if (C.rw) pane(C.rw);
    for (const sx of [-1, 1]) {
      const zs = C.W / 2 + .005;
      g.add(box(.012, .02, C.dlo[3][0] - C.dlo[0][0] + .1, M.metal, sx * (zs - .02), C.belt + .0, (C.dlo[0][0] + C.dlo[3][0]) / 2));   // chrome beltline
      g.add(box(.012, C.belt - .42, .006, M.blackMatte, sx * zs, .44, C.dlo[0][0] + (C.dlo[3][0] - C.dlo[0][0]) * .48));   // door shut line
      g.add(rb(.13, .09, .2, .03, paint, sx * (C.W / 2 + .07), C.belt + .05, C.dlo[3][0] - .28), box(.06, .03, .03, M.blackMatte, sx * (C.W / 2 + .01), C.belt + .03, C.dlo[3][0] - .28));   // mirror
      for (const z of [C.dlo[3][0] - .6, C.dlo[0][0] + (C.dlo[3][0] - C.dlo[0][0]) * .4]) g.add(box(.02, .025, .16, M.metal, sx * zs, C.belt - .2, z));   // door handles
      for (const z of [-C.wb, C.wb]) { const wx_ = sx * (C.W / 2 - .17);
        g.add(mesh(tire, M.tire, wx_, C.wr, z), mesh(rim, M.metal, wx_ + sx * .055, C.wr, z), cyl(.05, .05, .06, M.blackMatte, wx_ + sx * .07, C.wr, z, 12).rotateZ(Math.PI / 2));
        for (let k = 0; k < 6; k++) { const sp = mesh(new THREE.BoxGeometry(.02, C.wr - .14, .05), M.blackMatte, wx_ + sx * .085, C.wr, z); sp.rotation.x = k * Math.PI / 3; sp.translateY((C.wr - .14) / 2); g.add(sp); } }
    }
    const xs = C.body.flatMap(p => p[0] === 'q' ? [p[1], p[3]] : [p[1]]), fz = Math.max(...xs) + .065, rz = Math.min(...xs) - .065, hy = C.body.find(p => p[0] === 'q' && p[1] > 2)?.[2] ?? .85;
    g.add(rb(C.W * .55, .16, .05, .02, M.blackMatte, 0, hy - .32, fz - .02), rb(.34, .055, .04, .02, M.lamp, -C.W * .34, hy - .1, fz - .03), rb(.34, .055, .04, .02, M.lamp, C.W * .34, hy - .1, fz - .03));   // grille, headlights
    g.add(rb(C.W - .2, .08, .04, .02, M.blackMatte, 0, C.body[0][2] + .02, fz - .05), rb(C.W - .2, .08, .04, .02, M.blackMatte, 0, C.body[0][2] + .02, rz + .05));   // bumper lips
    g.add(rb(.3, .07, .03, .02, M.tail, -C.W * .36, (C.rw ? C.rw[0][1] : 1.0) - .12, rz + .03), rb(.3, .07, .03, .02, M.tail, C.W * .36, (C.rw ? C.rw[0][1] : 1.0) - .12, rz + .03));   // tail lights
    if (C.rails) for (const sx of [-.62, .62]) g.add(box(.035, .04, 2.1, M.blackMatte, sx, C.top + .06, -.6));   // roof rails
    if (C.bed) g.add(box(C.W - .24, .012, 1.72, M.blackMatte, 0, 1.2, -1.74));   // tonneau cover over the bed
    return g;
  };
  // porch furniture: Poly Haven CC0 scans (a wood rocking chair; a teak-slat folding bistro table with two chairs on black frames), procedural fallbacks
  // generated outdoor models at true size: [width, depth, height, turn to face +Z]
  const OUT = { out_rocker_black: [.62, .88, 1.08, 0], out_teak_arm: [.74, .82, .82, -Math.PI / 2], out_wicker: [.74, .74, .8, -Math.PI / 2], out_dining_teak: [1.25, 1.4, .86, 0], out_loveseat: [1.45, .8, .74, Math.PI] };
  const outModel = n => n && OUT[n] && fitSofa(M, n, ...OUT[n]);
  F.rocker = () => outModel(opt.porch) || turned(fitModel(M, 'Rockingchair_01', { h: .995 }), Math.PI) || F.armchair(M.charcoal);   // the scan faces -Z; turned to face +Z like the rest of the kit
  F.rockers = () => { const a = F.rocker(), b = F.rocker(), t = fitModel(M, 'side_table_01', { h: .5 }) || rb(.42, .5, .42, .03, M.walnut);
    a.position.x = -.64; b.position.x = .64; a.rotation.y = .08; b.rotation.y = -.08; return grp(a, b, t); };   // a pair, toed in a little, with a side table between
  F.bistro = () => outModel(opt.patio) || fitModel(M, 'outdoor_table_chair_set_01', { h: .857 }) || grp(cyl(.36, .36, .03, M.oakFurn, 0, .72), cyl(.03, .03, .72, M.blackMatte, 0, 0), turned(F.chair(M.oakFurn), 0)?.translateZ(-.55), turned(F.chair(M.oakFurn), Math.PI)?.translateZ(.55));   // chairs face each other along Z
  F.outdoorSet = () => { const r = F.rockers(), b = F.bistro(); r.position.x = -1.0; b.position.x = 1.35; b.rotation.y = Math.PI / 2; return grp(r, b); };   // rockers facing out, bistro set to one side
  F.flutedFireplace = (len = 2.6, h = 2.6) => {
    const g = grp(box(len, h, .06, M.blackMatte, 0, 0, -.03));
    for (let x = -len / 2 + .03; x < len / 2; x += .07) g.add(box(.035, h, .05, M.black, x, 0, .02));
    g.add(box(1.5, .32, .08, M.fire, 0, .62, .03), box(1.62, .42, .07, M.black, 0, .57, .02));
    const fl = new THREE.PointLight(0xff8a3a, 2.2, 4, 2); fl.position.set(0, .8, .5); g.add(fl);
    return g;
  };
  // fireplace walls from the finished homes, same footprint as the fluted wall (back face against the wall):
  // 'stone' white panelled chase with a stacked-stone surround and a wood mantel, 'board' white vertical boards round a linear fire,
  // 'wood' stained boards with a black surround
  F.panelFireplace = (len = 1.8, h = 2.15, kind = 'board') => {
    const chase = kind === 'wood' ? M.walnutCab || M.walnut : M.paintWhite || M.white, g = grp(box(len, h, .08, chase, 0, 0, -.02));
    if (kind === 'stone') {
      for (const [y0, y1] of [[1.25, h - .05]]) { const n = 2, pw = (len - .12) / n; for (let i = 0; i < n; i++) { const x = -len / 2 + .06 + pw * (i + .5);   // raised panel moulding above the mantel
        for (const [bx, by, bw, bh] of [[x, y0, pw - .1, .025], [x, y1 - .025, pw - .1, .025], [x - pw / 2 + .05, y0, .025, y1 - y0], [x + pw / 2 - .05, y0, .025, y1 - y0]]) g.add(box(bw, bh, .02, chase, bx, by, .03)); } }
      if (!M.stackStone) { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); let sd = 11; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
        x.fillStyle = '#9d9891'; x.fillRect(0, 0, 256, 256);
        for (let y = 0; y < 256; y += 16) { let px = -r() * 60; while (px < 256) { const w = 30 + r() * 70, v = 200 + r() * 45 | 0; x.fillStyle = `rgb(${v},${v - 3},${v - 8})`; x.fillRect(px + 1, y + 1, w - 2, 14); px += w; } }
        const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / .6, 1 / .6); t.colorSpace = THREE.SRGBColorSpace;
        M.stackStone = new THREE.MeshStandardMaterial({ map: t, bumpMap: t, bumpScale: 2, roughness: .9 }); M.stackStone.userData.muv = true; }
      g.add(box(len - .02, 1.02, .1, M.stackStone, 0, 0, .0), rb(len + .06, .08, .24, .01, M.oakFurn, 0, 1.02, .04), box(1.1, .2, .02, M.screen, 0, .42, .055), box(1.0, .08, .025, M.fire, 0, .47, .06));
    } else {
      const bd = kind === 'wood' ? M.walnutCab || M.walnut : chase;
      for (let x = -len / 2 + .06; x < len / 2 - .03; x += .12) g.add(box(.008, h, .015, M.groove, x, 0, .025));   // board joints
      g.add(box(1.36, .4, .03, kind === 'wood' ? M.black : M.paintWhite || M.white, 0, .36, .035), box(1.2, .26, .02, M.screen, 0, .43, .05), box(1.08, .08, .025, M.fire, 0, .49, .055));
      if (kind === 'wood') g.add(box(len + .02, .12, .1, bd, 0, .95, .02));
    }
    const fl = new THREE.PointLight(0xff8a3a, 1.8, 4, 2); fl.position.set(0, .7, .5); g.add(fl);
    return g;
  };
  F.plainFireplace = (len = 1.7, h = 2.15) => {   // painted drywall chase, flat white surround, black firebox with a log fire behind glass doors
    const g = grp(box(len, h, .16, M.wall, 0, 0, 0), rb(1.22, 1.06, .05, .008, M.white, 0, 0, .1), box(.86, .64, .02, M.screen, 0, .12, .128), box(.5, .1, .02, M.fire, 0, .2, .132));
    g.add(box(.86, .03, .03, M.black, 0, .12, .135), box(.86, .03, .03, M.black, 0, .73, .135), box(.03, .64, .03, M.black, -.43, .12, .135), box(.03, .64, .03, M.black, .43, .12, .135), box(.02, .6, .03, M.black, 0, .14, .135));
    const fl = new THREE.PointLight(0xff8a3a, 1.6, 4, 2); fl.position.set(0, .6, .5); g.add(fl);
    return g;
  };
  F.shiplapFireplace = (len = 2.2, h = 2.15, sur = M.white) => {   // black shiplap chase, tile surround (white unless the plan says otherwise), linear fire, wood mantel
    const g = grp();
    for (let y = 0; y < h - .01; y += .16) g.add(box(len, .15, .1, M.black, 0, y, 0));
    g.add(box(1.5, 1.0, .03, sur, 0, .02, .06), box(1.12, .34, .02, M.screen, 0, .38, .08), box(1.0, .1, .025, M.fire, 0, .44, .085));
    g.add(rb(len, .08, .2, .01, M.oakFurn, 0, 1.18, .08));
    const fl = new THREE.PointLight(0xff8a3a, 2.0, 4, 2); fl.position.set(0, .7, .5); g.add(fl);
    return g;
  };
  F.stair = (steps = 15, run = .27, rise = .21, width = 1.05, mat = M.oak, base = 0) => {
    const g = grp();
    for (let i = 0; i < steps; i++) { g.add(box(run + .02, .04, width, mat, i * run, (i + 1) * rise - .04)); g.add(box(.02, rise, width, M.white, i * run - run / 2 + .01, i * rise)); }
    const len = Math.hypot(steps * run, steps * rise), ang = Math.atan2(steps * rise, steps * run);
    const rail = mesh(new THREE.BoxGeometry(len, .04, .03), M.black, steps * run / 2 - run / 2, steps * rise / 2 + .95, width / 2); rail.rotation.z = ang; g.add(rail);
    for (let i = 0; i < steps; i += 1) g.add(box(.02, .95, .02, M.black, i * run, (i + 1) * rise, width / 2));
    if (base) { const o = grp(g); g.position.y = base; if (base > .3) o.add(box(width, base, width, M.white, -run / 2 - width / 2, 0)); return o; }   // upper flight of a U stair, with its landing
    return g;
  };
  F.post = (h = 2.7) => grp(rb(.22, h, .22, .02, M.black));
  // open guard rail, as in the finished homes: wood newel posts, black horizontal bars. Stands on a wall line in place of the wall
  F.railing = (len, h = .95) => { const g = grp(), n = Math.max(1, Math.round(len / 1.6));
    for (let i = 0; i <= n; i++) g.add(rb(.09, h + .06, .09, .01, M.oakFurn, -len / 2 + .045 + (len - .09) * i / n, 0));
    for (let k = 0; k < 6; k++) g.add(box(len - .09, .022, .022, M.blackMatte, 0, .12 + k * (h - .14) / 5));
    return g; };
  // statement chandeliers for two-story spaces, hung from the floor above (placed on the upper floor; the body hangs below it)
  // 'wheel': black ring with candle globes on a chain; 'cascade': a cluster of glass globes on cords at staggered drops
  F.chandelier = (top = 2.4, drop = 2.8, kind = 'wheel', rr = .5) => { const g = grp(), y = top - drop, bk = M.blackMatte;
    g.add(cyl(.09, .09, .03, bk, 0, top - .03));
    if (kind === 'wheel') { const r = rr;
      g.add(cyl(.008, .008, drop - .3, bk, 0, y + .3));
      for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, c = cyl(.004, .004, .45, bk, Math.cos(a) * r * .5, y + .02, Math.sin(a) * r * .5); c.rotation.z = Math.cos(a) * .9; c.rotation.x = -Math.sin(a) * .9; g.add(c); }
      const ring = mesh(new THREE.TorusGeometry(r, .018, 8, 48), bk, 0, y, 0); ring.rotation.x = Math.PI / 2; g.add(ring);
      for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, x = Math.cos(a) * r, z = Math.sin(a) * r; g.add(cyl(.014, .014, .1, bk, x, y, z, 10)); const b = mesh(new THREE.SphereGeometry(.045, 14, 10), M.lamp, x, y + .14, z); b.userData.noShadow = true; g.add(b); }
    } else {
      g.add(cyl(.18, .18, .02, bk, 0, top - .05));
      const pts = [[0, 0, 0], [.16, .1, .5], [-.15, .08, .9], [.05, -.17, 1.3], [-.1, .16, .2], [.18, -.1, 1.1], [-.17, -.08, .7], [.02, .19, 1.5]];
      for (const [x, z, dz] of pts) { const by = y + .9 - dz * .55; g.add(cyl(.003, .003, top - by - .07, bk, x, by + .07, z, 6)); const b = mesh(new THREE.SphereGeometry(.075, 16, 12), M.globe || M.lamp, x, by, z); b.userData.noShadow = true; g.add(b); }
    }
    const l = new THREE.PointLight(0xffd29a, 1.8, 6, 2); l.position.set(0, y - .1, 0); l.userData.base = 1.8; g.add(l);
    return g; };
  return F;
}

/* ---------------- architecture ---------------- */
// One floor: { polygon:[[x,y]...] (plan px), holes:[[...]], walls:[{a:[x,y], b:[x,y], ext, open:[[from,to,kind]]}], patches:[{poly, mat}], height }
export function buildFloor(def, M) {
  const root = new THREE.Group(), wallsG = new THREE.Group(), floorG = new THREE.Group(), furnG = new THREE.Group();
  root.add(floorG, wallsG, furnG);
  const H = def.height, T = .3;

  // slab
  const shape = new THREE.Shape(def.polygon.map(([x, y]) => new THREE.Vector2(wx(x), -wz(y))));
  (def.holes || []).forEach(h => shape.holes.push(new THREE.Path(h.map(([x, y]) => new THREE.Vector2(wx(x), -wz(y))))));
  const slabGeo = new THREE.ExtrudeGeometry(shape, { depth: T, bevelEnabled: false });
  slabGeo.rotateX(-Math.PI / 2); slabGeo.translate(0, -T, 0);
  const slab = new THREE.Mesh(slabGeo, [M.oak, M.slab]); slab.receiveShadow = true; slab.castShadow = true; floorG.add(slab);
  for (const p of def.patches || []) {
    const sh = new THREE.Shape(p.poly.map(([x, y]) => new THREE.Vector2(wx(x), -wz(y))));
    const g = new THREE.ShapeGeometry(sh); g.rotateX(-Math.PI / 2); g.translate(0, .004, 0);
    const m = new THREE.Mesh(g, M[p.mat]); m.receiveShadow = true; floorG.add(m);
  }
  for (const p of def.outdoor || []) {   // patios: slab outside the walls
    const sh = new THREE.Shape(p.poly.map(([x, y]) => new THREE.Vector2(wx(x), -wz(y))));
    const g = new THREE.ExtrudeGeometry(sh, { depth: .18, bevelEnabled: false }); g.rotateX(-Math.PI / 2); g.translate(0, -.18, 0);
    const m = new THREE.Mesh(g, [M[p.mat], M.slab]); m.receiveShadow = true; floorG.add(m);
  }

  // walls
  for (const w of closeCorners(def.walls)) addWall(wallsG, w, H, M, def.winTop);
  { wallsG.updateMatrixWorld(true); const parts = []; wallsG.traverse(c => { if (c.userData.trim) parts.push(c); });   // all millwork in one draw call
    if (parts.length) { const geo = mergeGeometries(parts.map(c => c.geometry.clone().applyMatrix4(c.matrixWorld))); parts.forEach(c => c.parent.remove(c)); const mm = new THREE.Mesh(geo, M.trimWhite); mm.castShadow = mm.receiveShadow = true; wallsG.add(mm); }
    mergeStatic(wallsG); }
  root.userData = { wallsG, floorG, furnG };
  return root;
}

/* Sharp corners: walls stop at their centre line, which leaves a notch where two meet. Each horizontal wall is
   stretched by half the thickness of the vertical wall it touches, so corners and T-joints close up solid.
   Only one wall of each pair grows, so no two faces overlap and flicker. Openings keep their plan positions. */
function closeCorners(walls) {
  const px = 1 / Math.abs(wx(1) - wx(0)), th = w => (w.ext ? .22 : .13) * px, eps = 1.5;
  const onV = (pt, v) => Math.abs(pt[0] - v.a[0]) < eps && pt[1] >= Math.min(v.a[1], v.b[1]) - eps && pt[1] <= Math.max(v.a[1], v.b[1]) + eps;
  const verts = walls.filter(w => w.a[0] === w.b[0]);
  return walls.map(w => {
    if (w.a[1] !== w.b[1] || w.a[0] === w.b[0]) return w;
    const lo = w.a[0] < w.b[0] ? 'a' : 'b', hi = lo === 'a' ? 'b' : 'a', o = { ...w, a: [...w.a], b: [...w.b] };
    for (const [k, dir] of [[lo, -1], [hi, 1]]) { const hit = verts.filter(v => onV(w[k], v)); if (hit.length) o[k][0] += dir * (Math.max(...hit.map(th)) / 2 + .004 * px); }
    return o;
  });
}
function splitCap(geo) {   // BoxGeometry group 2 is the +y face: return [sides, top] as separate geometries
  const idx = geo.index.array, out = [];
  for (const [want, keep] of [[0, gi => gi !== 2], [2, gi => gi === 2]]) { const list = [];
    geo.groups.forEach((gr, gi) => { if (keep(gr.materialIndex)) for (let i = gr.start; i < gr.start + gr.count; i++) list.push(idx[i]); });
    const g = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'uv']) g.setAttribute(k, geo.attributes[k]); g.setIndex(list); out.push([g, want]); }
  return out;
}
/* closet doors (Matt): white shaker panels with black pulls. Reach-in closets wider than about 1.2 m get a pair of bypass sliding doors
   on a track inside the opening; narrower closets and walk-ins a single hinged door. Built along the wall from s to e (metres), centred in it */
function closetDoor(seg, s, e, t, kind, M) {
  const H = 2.06, white = [], black = [], add = (list, w, h, d, x, y, z) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); list.push(g); };
  const leaf = (x0, x1, z, pullAt) => { const w = x1 - x0, cx = (x0 + x1) / 2; add(white, w, H, .034, cx, H / 2 + .01, z);
    for (const sd of [-1, 1]) { const fz = z + sd * .019, st = Math.min(.1, w * .16);   // shaker stiles and rails proud of the slab on both faces
      add(white, st, H, .008, x0 + st / 2, H / 2 + .01, fz); add(white, st, H, .008, x1 - st / 2, H / 2 + .01, fz);
      for (const [y, rh] of [[H - .05, .1], [1.0, .1], [.12, .2]]) add(white, w - 2 * st, rh, .008, cx, y + .01, fz);
      add(black, .016, .28, .02, pullAt, 1.02, z + sd * .03); } };
  const w = e - s;
  if (kind === 'bypass') { const half = w / 2 + .03; leaf(s + .01, s + half, -.025, s + .08); leaf(e - half, e - .01, .025, e - .08); }
  else leaf(s + .01, e - .01, 0, e - .09);
  const mk = (list, mat) => { if (!list.length) return; const m = new THREE.Mesh(mergeGeometries(list), mat); m.castShadow = m.receiveShadow = true; seg.add(m); };
  mk(white, M.trimWhite); mk(black, M.black);
}
function addWall(G, w, H, M, winTop = 2.25) {
  const [x1, y1] = w.a, [x2, y2] = w.b, t = w.ext ? .22 : .13, h = w.h ?? H;
  const ax = wx(x1), az = wz(y1), bx = wx(x2), bz = wz(y2);
  const len = Math.hypot(bx - ax, bz - az), ang = Math.atan2(bz - az, bx - ax);
  const horiz = y1 === y2, vert = x1 === x2;
  const toT = v => { // plan coordinate along the wall -> metres from start
    if (horiz) return Math.abs(wx(v) - ax); if (vert) return Math.abs(wz(v) - az); return v * len; };
  const ops = (w.open || []).map(([f, tt, kind, opt]) => { const a = toT(f), b = toT(tt); return [Math.min(a, b), Math.max(a, b), kind, opt || {}]; }).sort((p, q) => p[0] - q[0]);
  const seg = new THREE.Group(); seg.position.set(ax, 0, az); seg.rotation.y = -ang; G.add(seg);
  const mats = [M.wall, M.wall, M.cap, M.wall, M.wall, M.wall];
  // millwork: 10 cm baseboards on both faces, 7 cm casings round doors and openings, casing and sill round windows
  const trim = (px, py, pw, ph, dep = .014) => { if (pw < .01 || ph < .01) return; for (const sd of [-1, 1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(pw, ph, dep), M.trimWhite); m.position.set(px + pw / 2, py + ph / 2, sd * (t / 2 + dep / 2)); m.userData.trim = true; seg.add(m); } };
  const casing = (s, e, top, sill = null) => { const c = .07; trim(s - c, sill ?? 0, c, top - (sill ?? 0), .02); trim(e, sill ?? 0, c, top - (sill ?? 0), .02); if (top + c <= h - .005) trim(s - c, top, e - s + 2 * c, c, .022);
    if (sill !== null) { trim(s - c, sill - c, e - s + 2 * c, c); trim(s - .09, sill - .02, e - s + .18, .025, .05); } };
  const piece = (s, e, y0, y1) => { if (e - s < .005 || y1 - y0 < .005) return; if (y0 === 0 && !w.noTrim) trim(s, 0, e - s, Math.min(.1, y1 - .01)); const bg = metreUV(new THREE.BoxGeometry(e - s, y1 - y0, t), (s + e) / 2, (y0 + y1) / 2); for (const [geo, mat] of splitCap(bg)) { const m = new THREE.Mesh(geo, mat === 2 ? M.cap : M.wall); m.position.set((s + e) / 2, (y0 + y1) / 2, 0); m.castShadow = m.receiveShadow = true; seg.add(m); } };
  const frame = (s, e, y0, y1) => { const f = .035; for (const [px, py, pw, ph] of [[s, y0, e - s, f], [s, y1 - f, e - s, f], [s, y0, f, y1 - y0], [e - f, y0, f, y1 - y0]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(pw, ph, t * .55), M.black); m.position.set(px + pw / 2, py + ph / 2, 0); seg.add(m); } };
  const pane = (s, e, y0, y1, mat = M.glass) => { const m = new THREE.Mesh(new THREE.BoxGeometry(e - s, y1 - y0, .02), mat); m.position.set((s + e) / 2, (y0 + y1) / 2, 0); seg.add(m); };
  let cur = 0;
  for (const [s, e, kind, opt] of ops) {
    piece(cur, s, 0, h);
    if (kind === 'door') { piece(s, e, 2.1, h); casing(s, e, 2.1); if (opt.closet) closetDoor(seg, s, e, t, opt.closet, M); }
    else if (kind === 'opening') { piece(s, e, Math.min(h, 2.4), h); casing(s, e, Math.min(h, 2.4)); }
    else if (kind === 'window' || kind === 'windowLow' || kind === 'windowHigh') { const sill = opt.sill ?? (kind === 'window' ? .9 : kind === 'windowHigh' ? 1.75 : .5), top = Math.min(opt.top ?? winTop, h - .12); piece(s, e, 0, sill); casing(s, e, Math.min(h, top), sill); piece(s, e, Math.min(h, top), h); pane(s, e, sill, Math.min(h, top)); frame(s, e, sill, Math.min(h, top)); const mid = (s + e) / 2;   // opt: { sill, top } per window (metres), rail: meeting rail across the middle, mid: centre mullion
      if (opt.rail) { const rr = new THREE.Mesh(new THREE.BoxGeometry(e - s, .045, t * .55), M.black); rr.position.set(mid, (sill + Math.min(h, top)) / 2, 0); seg.add(rr); }
      if (opt.mid ?? e - s > 1.1) { const mm = new THREE.Mesh(new THREE.BoxGeometry(.03, Math.min(h, top) - sill, t * .55), M.black); mm.position.set(mid, (sill + Math.min(h, top)) / 2, 0); seg.add(mm); } }
    else if (kind === 'slider') { piece(s, e, 2.35, h); pane(s, e, 0, 2.35); frame(s, e, 0, 2.35); const mm = new THREE.Mesh(new THREE.BoxGeometry(.04, 2.35, t * .55), M.black); mm.position.set((s + e) / 2, 1.175, 0); seg.add(mm); }
    else if (kind === 'front') { piece(s, e, 2.4, h); pane(s, e, 0, 2.4, M.warmGlass); frame(s, e, 0, 2.4); }
    else if (kind === 'double') { const top = Math.min(h, 2.4); piece(s, e, top, h); pane(s, e, 0, top); frame(s, e, 0, top); for (const [px, py, pw, ph] of [[(s + e) / 2 - .03, 0, .06, top], [s, 0, e - s, .32], [s, top * .55, e - s, .04]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(pw, ph, t * .6), M.black); m.position.set(px + pw / 2, py + ph / 2, 0); seg.add(m); } }
    else if (kind === 'garage') { piece(s, e, 2.3, h); const d = new THREE.Mesh(new THREE.BoxGeometry(e - s, 2.3, .06), M.garage); d.position.set((s + e) / 2, 1.15, 0); d.castShadow = true; seg.add(d);
      for (let y = .35; y < 2.2; y += .42) { const g = new THREE.Mesh(new THREE.BoxGeometry(Math.min(.6, (e - s) * .25), .14, .07), M.warmGlass); g.position.set(s + .45, y, 0); seg.add(g); } }
    cur = e;
  }
  piece(cur, len, 0, h);
}

/* ---------------- room picking ---------------- */
export function roomPicker(r, y, H) {
  const [x1, y1, x2, y2] = r.rect;
  const w = Math.abs(wx(x2) - wx(x1)), d = Math.abs(wz(y2) - wz(y1));
  const m = new THREE.Mesh(new THREE.BoxGeometry(w - .15, .05, d - .15), new THREE.MeshBasicMaterial({ color: 0xc9a15a, transparent: true, opacity: 0, depthWrite: false }));
  m.position.set((wx(x1) + wx(x2)) / 2, .03, (wz(y1) + wz(y2)) / 2);
  m.userData.room = r; m.renderOrder = 2;
  return m;
}
export const roomCenter = r => { const [x1, y1, x2, y2] = r.rect; return new THREE.Vector3((wx(x1) + wx(x2)) / 2, 0, (wz(y1) + wz(y2)) / 2); };
export const roomSize = r => { const [x1, y1, x2, y2] = r.rect; return Math.max(Math.abs(wx(x2) - wx(x1)), Math.abs(wz(y2) - wz(y1))); };
export { THREE };
