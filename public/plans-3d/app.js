// Shared plan explorer: textured exterior -> roof-off reveal -> furnished dollhouse -> room fly-ins.
// Reads everything plan-specific from plan.js. Do not put plan details in this file.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { configure, makeMaterials, furnitureKit, buildFloor, roomPicker, roomCenter, roomSize, wx, wz, loadModels, mergeStatic } from './engine.js?v=1126hk2';
import { exteriorMaterials, buildShell, hipRoof, buildSite, buildGradientSky, contactShadow, skyEnvironment } from './exterior.js?v=1126hk2';
import { Sky } from 'three/addons/objects/Sky.js';
import { planSheet, footprint, injectCSS } from './plansvg.js?v=1126hk2';
/* Speed: three.js pastes the lighting code once per point light ("unrolled"). With a dozen room lamps every material shader
   becomes huge, and on Windows (Direct3D) each one took 60 ms+ to compile: ~15 s of frozen page on a first visit.
   One real loop over the same lights gives identical lighting and compiles about 2.5x faster. */
{ const c = THREE.ShaderChunk.lights_fragment_begin, a = c.indexOf('#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )'), b = c.indexOf('#endif', c.indexOf('#pragma unroll_loop_end', a)) + 6;
  if (a >= 0 && b > a) THREE.ShaderChunk.lights_fragment_begin = c.slice(0, a) + `#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )
	PointLight pointLight;
	for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
		pointLight = pointLights[ i ];
		getPointLightInfo( pointLight, geometryPosition, directLight );
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
#endif` + c.slice(b); }
injectCSS();
// ?plan=<id> loads plans/<id>.js (multi-plan site); without it the folder's own plan.js is used.
const PLAN_ID = (new URLSearchParams(location.search).get('plan') || '').replace(/[^a-z0-9-]/g, '');
// start the slow downloads together instead of one after another: furniture models and the ambient-occlusion pass load while the plan is fetched
const MODELS_P = loadModels(['Rockingchair_01', 'outdoor_table_chair_set_01', 'potted_plant_02', 'potted_plant_04', 'modern_arm_chair_01', 'coffee_table_round_01', 'modern_coffee_table_01', 'modern_wooden_cabinet', 'dining_chair_02', 'side_table_01', 'ceramic_vase_01', 'ceramic_vase_02', 'ceramic_vase_03']);
const N8P = /lite/.test(location.search) ? Promise.resolve(null) : import('n8ao').catch(() => null);
const { PLAN } = await import(PLAN_ID ? './plans/' + PLAN_ID + '.js?v=1126hk2' : './plan.js?v=1126hk2');
// a different sofa for each plan, and a different one again upstairs (generated models, true size); a plan can set its own list with sofas: [...]
const SOFA_SETS = { cypress: ['sectional_l', 'sofa_charcoal'], dogwood: ['sofa_track', 'sectional_l'], harmony: ['sofa_leather', 'sofa_track'], magnolia: ['sectional_l', 'sofa_leather'], myrtle: ['sofa_charcoal', 'sofa_track'],
  acacia: ['sofa_track', 'sofa_leather'], sycamore: ['sectional_l', 'sofa_charcoal'], sycamore2: ['sofa_leather', 'sectional_l'], hickory: ['sectional_l', 'sofa_charcoal'] };
const SOFAS = PLAN.sofas || SOFA_SETS[PLAN.id || PLAN_ID] || ['sofa_track', 'sofa_leather', 'sofa_charcoal', 'sectional_l'];
// porch chairs and patio sets vary by plan too; a missing model falls back to the scanned rocker and bistro set
const OUT_SETS = { cypress: ['out_rocker_black', 'out_dining_teak'], dogwood: ['out_teak_arm', 'out_loveseat'], harmony: ['out_wicker', 'out_dining_teak'], magnolia: ['out_rocker_black', 'out_loveseat'],
  myrtle: ['out_teak_arm', 'out_dining_teak'], acacia: ['out_wicker', 'out_loveseat'], sycamore: ['out_rocker_black', 'out_dining_teak'], sycamore2: ['out_teak_arm', 'out_loveseat'] };   // the Hickory has no porch or patio furniture
const [PORCH, PATIO] = PLAN.outdoor || OUT_SETS[PLAN.id || PLAN_ID] || [];
const MODELS_PLAN = loadModels([...new Set([...SOFAS, ...(SOFAS.includes('sectional_l') ? ['sofa_track', 'sofa_charcoal'] : []), PORCH, PATIO].filter(Boolean))].map(n => n + '.glb'));   // only this plan's generated sofas and outdoor pieces
document.title = PLAN.name + ' in 3D';

configure(PLAN.scale.S, PLAN.scale.ox, PLAN.scale.oy);
const $ = id => document.getElementById(id);
const stage = $('stage'), canvas = $('gl');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const narrow = () => innerWidth <= 860;
const pad = n => String(n + 1).padStart(2, '0');
const gs = window.gsap; gs.ticker.lagSmoothing(300, 33);   // a slow frame pauses the animation instead of making it jump ahead
const LITE = /lite/.test(location.search);
const lerp = THREE.MathUtils.lerp;

/* ---------------- static copy from the plan ---------------- */
const PLAN_IDS = ['cypress', 'dogwood', 'harmony', 'magnolia', 'myrtle'];
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const strip = s => s.replace(/<\/?em>/g, '');
const PHONE = PLAN.editorial?.phone || '';
const TAP = matchMedia('(hover: none)').matches ? 'Tap' : 'Click';
$('planName').textContent = PLAN.name; $('loadName').textContent = PLAN.name;
$('navCta').textContent = PLAN.cta; $('navPhone').textContent = PHONE; $('navCall').href = 'tel:' + PHONE.replace(/[^0-9]/g, '');
$('navCall').setAttribute('aria-label', 'Call ' + PLAN.builder + ' at ' + PHONE);
$('sealLink').href = '/floorplans' + (PLAN_ID ? '?plan=' + PLAN_ID : '');
$('heroName').textContent = PLAN.name; $('heroTitle').textContent = strip(PLAN.hero.title);
$('heroDims').innerHTML = [[PLAN.sqft, 'sq ft'], [PLAN.beds, 'bedrooms'], [PLAN.baths, 'baths'], [PLAN.garage, 'garage']].map(s => '<li><b>' + s[0] + '</b>' + s[1] + '</li>').join('');
if (!PLAN.exterior.back) $('sides').hidden = true;
// plan switcher: every plan's footprint, drawn from its own file the first time the menu opens
{ const btn = $('planBtn'), box = $('plans'); let built = false;
  const close = () => { box.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); };
  btn.onclick = async e => { e.stopPropagation(); const open = !box.classList.contains('open');
    if (open && !built) { built = true; const all = await Promise.all(PLAN_IDS.map(id => import('./plans/' + id + '.js?v=1126hk2').then(m => [id, m.PLAN]).catch(() => null)));
      box.innerHTML = all.filter(Boolean).map(([id, P]) => '<a href="explorer.html?plan=' + id + '"' + (id === PLAN_ID ? ' aria-current="page"' : '') + '><i data-fp="' + id + '"></i><b>' + P.short + '</b><span>' + P.sqft + ' sq ft, ' + P.beds + ' bed</span></a>').join('') + '<a class="all" href="/floorplans?plan=' + PLAN_ID + '">Back to all floor plans</a>';
      all.filter(Boolean).forEach(([id, P]) => box.querySelector('[data-fp="' + id + '"]').replaceWith(footprint(P))); }
    box.classList.toggle('open', open); btn.setAttribute('aria-expanded', String(open)); };
  addEventListener('click', e => { if (!box.contains(e.target)) close(); }); addEventListener('keydown', e => { if (e.key === 'Escape') close(); }); }
(() => {
  const E = PLAN.editorial;
  $('ed').innerHTML = '<div class="lede"><h2 class="statement">' + strip(E.h2) + '</h2><p>' + E.lede + '</p></div>' +
    '<div class="gallery">' + E.gallery.map(g => '<figure><div class="im" style="background-image:url(' + g[0] + ')" role="img" aria-label="' + esc(g[1]) + '"></div><figcaption>' + g[1] + '</figcaption></figure>').join('') + '</div>' +
    '<section class="numbers" aria-label="' + esc(PLAN.name) + ' in numbers">' + E.numbers.map(n => '<div><b>' + n[0] + '</b><span>' + n[1] + '</span></div>').join('') + '</section>' +
    '<section class="closer" id="closer">' + (PLAN.logo ? '<span class="seal"><img src="' + PLAN.logo.dark + '" alt="' + esc(PLAN.builder) + '"></span>' : '<span></span>') + '<div><h2>' + E.closerKicker + '</h2><p>' + E.closer + '</p></div><div class="actions"><a class="phone" href="tel:' + E.phone.replace(/[^0-9]/g, '') + '">' + E.phone + '</a><button class="btn-star" type="button" id="edCta">' + PLAN.cta + '</button></div></section>' +
    '<p class="fine">' + E.fine + ' Treat it as a guide, not a construction drawing: the official floor plan is the final word.</p>' +
    '<div class="credit"><a href="https://koolvisiondesign.com" target="_blank" rel="noopener">3D plan experience designed by Kool Vision Design<img src="img/kvd-logo.png" alt="Kool Vision Design"></a></div>';
})();

/* ---------------- renderer ---------------- */
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
const TOUCH = matchMedia('(pointer: coarse)').matches;   // phones and tablets: lighter settings, same look
// phones: sharp (1.5x) when the view is still, lighter (0.85x) while it moves; pixel count is what slows a phone down most
let hiDpr = Math.min(devicePixelRatio, 1.5); const LO_DPR = .85;
renderer.setPixelRatio(hiDpr);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = TOUCH ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
// the light-olive backdrop lives in the scene (not CSS) so glow and AO passes can't punch through it
{ const c = document.createElement('canvas'); c.width = 1024; c.height = 640; const g = c.getContext('2d');
  const gr = g.createRadialGradient(430, 352, 0, 430, 352, 720); gr.addColorStop(0, '#dcdcc4'); gr.addColorStop(.55, '#c6c8a8'); gr.addColorStop(1, '#aeb190');
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 640); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; scene.background = t; }
scene.fog = new THREE.FogExp2(0xcbd8e6, .0045);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), .04).texture;
const camera = new THREE.PerspectiveCamera(34, 1, .25, 500);   // a nearer near-plane wastes depth precision and makes distant layers flicker
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true; controls.dampingFactor = .07; controls.screenSpacePanning = false;   // panning slides along the floor instead of up and down the screen
controls.zoomToCursor = true;   // scroll zooms toward whatever the pointer is on, not the middle of the house

const hemi = new THREE.HemisphereLight(0xfff1dd, 0x2a241d, .32); scene.add(hemi);
const key = new THREE.DirectionalLight(0xffe6c8, 3.1); key.castShadow = true;
key.shadow.mapSize.set(LITE || TOUCH ? 1024 : 2048, LITE || TOUCH ? 1024 : 2048); key.shadow.bias = -.0004; key.shadow.normalBias = .02;
Object.assign(key.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 90 });
scene.add(key, key.target);
const fill = new THREE.DirectionalLight(0xbfd2ff, .45); scene.add(fill);
const shadowGround = new THREE.Mesh(new THREE.PlaneGeometry(140, 140), new THREE.ShadowMaterial({ opacity: .38, transparent: true, depthWrite: false }));
shadowGround.rotation.x = -Math.PI / 2; shadowGround.position.y = -.33; shadowGround.receiveShadow = true;   // unused now the lawn stays in view inside

/* ---------------- build the house ---------------- */
await MODELS_P; await MODELS_PLAN;
/* exterior elevations: a plan can offer several looks from the floor plan book (A, B, C). Each one changes only the outside:
   finishes, siding, roof shapes and wall cladding. The floor plan, rooms and every interior wall stay exactly the same. */
const ELEVS = PLAN.elevations || [];
let elev = ELEVS.find(e => e.id === new URLSearchParams(location.search).get('elev')) || ELEVS.find(e => e.default) || ELEVS[0] || {};
const elevStyle = e => { const st = { ...PLAN.style, ...(e.style || {}) }; return { ...st, id: st.brickScan === false ? undefined : st.brickId || PLAN.short.toLowerCase() }; };   // brickId: borrow another plan's scanned brick for this elevation
function exDef(def, e = elev) {   // the floor as the outside of this elevation sees it
  const R = e.remap || {}, C = (e.cladding || {})[def.id], same = (p, q) => p[0] === q[0] && p[1] === q[1];
  const walls = def.walls.map(w => { if (!w.ext) return w; let o = w.clad ? { ...w, clad: R[w.clad] ?? w.clad } : w;
    const t = (e.walls || []).find(t => t.floor === def.id && same(t.a, w.a) && same(t.b, w.b)); if (t) { o = { ...o, ...t.set }; if (o.clad === null) delete o.clad; } return o; });
  return { ...def, cladding: C ?? R[def.cladding] ?? def.cladding, walls };
}
const roofList = (e = elev) => [...(e.roofs || PLAN.roofs).map((r, i) => e.roofPatch?.[i] ? { ...r, ...e.roofPatch[i] } : r), ...(e.addRoofs || [])];
const X = exteriorMaterials(elevStyle(elev));
/* Speed: each separate mesh is a separate draw call, and the browser spent ~17 ms a frame just issuing ~1000 of them.
   Static pieces that share a material (wall panels, trim, roof planes, beds) are baked into one mesh per material. */
const _inv = new THREE.Matrix4(), _mw = new THREE.Matrix4();
function mergeByMaterial(root) {
  root.updateMatrixWorld(true); _inv.copy(root.matrixWorld).invert(); const groups = new Map();
  root.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || Array.isArray(o.material) || !o.visible || o.children.length || Object.keys(o.userData).length || o.morphTargetInfluences || o.onBeforeRender !== THREE.Object3D.prototype.onBeforeRender) return;
    const g = o.geometry, at = Object.entries(g.attributes); if (at.some(([, a]) => a.isInterleavedBufferAttribute) || Object.keys(g.morphAttributes).length) return;
    const k = [o.material.uuid, o.castShadow, o.receiveShadow, o.renderOrder, o.frustumCulled, !!g.index, at.map(([n, a]) => n + a.itemSize + a.normalized + a.array.constructor.name).sort().join('|')].join(';');
    (groups.get(k) || groups.set(k, []).get(k)).push(o);
  });
  for (const list of groups.values()) { if (list.length < 2) continue;
    const geos = list.map(o => { const g = o.geometry.clone(); _mw.multiplyMatrices(_inv, o.matrixWorld); g.applyMatrix4(_mw); g.clearGroups();
      if (_mw.determinant() < 0) { const ix = g.index; if (ix) { for (let i = 0; i < ix.count; i += 3) { const t = ix.getX(i + 1); ix.setX(i + 1, ix.getX(i + 2)); ix.setX(i + 2, t); } } else flipTris(g); }   // mirrored pieces: keep faces pointing outward
      return g; });
    const merged = mergeGeometries(geos); geos.forEach(g => g.dispose()); if (!merged) continue;
    const m0 = list[0], mm = new THREE.Mesh(merged, m0.material); Object.assign(mm, { castShadow: m0.castShadow, receiveShadow: m0.receiveShadow, renderOrder: m0.renderOrder, frustumCulled: m0.frustumCulled });
    list.forEach(o => o.parent.remove(o)); root.add(mm);
  }
  return root;
}
function flipTris(g) { for (const a of Object.values(g.attributes)) { const n = a.itemSize, arr = a.array; for (let i = 0; i < a.count; i += 3) for (let c = 0; c < n; c++) { const t = arr[(i + 1) * n + c]; arr[(i + 1) * n + c] = arr[(i + 2) * n + c]; arr[(i + 2) * n + c] = t; } } return g; }
function makeShell(def) { const xd = exDef(def); const sh = mergeByMaterial(buildShell(xd, X, X[xd.cladding] || X.brick, -.32, def.shellTop, def.winTop)); sh.traverse(c => { if (c.isMesh) c.userData.floor = def.id; }); return sh; }
const floors = [];
/* lamps the plans don't list: a floor lamp beside the seating in each living / family room (two in big ones) and by the desk in each office,
   and a ceiling fixture in every indoor room that has no light of its own. Spots are checked against walls, doorways and furniture. */
const LAMP_ROOM = /living|great|family|lounge|loft|bonus|office|study|den\b|media|flex|game/i;
/* recessed cans (Matt): every room gets ceiling lights evenly spaced by its size, about one per 2.8 m each way (a 19 ft square living room: 4,
   a bedroom: 1 or 2, a long hall: 2), each throwing a pool of light at dusk; the cans themselves only show in the walk-through, where the ceiling is */
const NO_CANS = /garage|porch|patio|deck|stair|balcon/i;
function recessSpots(def) {
  const S_ = Math.abs(wx(1) - wx(0)), out = [];
  const segD = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy) * S_; };
  const indoor = p => inPoly(p, def.polygon) && !(def.holes || []).some(h => inPoly(p, h));
  for (const r of def.rooms) { if (NO_CANS.test(r.id + ' ' + r.n)) continue;
    const [x1, y1, x2, y2] = r.rect, a = [Math.min(x1, x2), Math.min(y1, y2)], b = [Math.max(x1, x2), Math.max(y1, y2)], W = (b[0] - a[0]) * S_, D = (b[1] - a[1]) * S_;
    if (W * D < 2.5) continue;
    const nx = Math.min(4, Math.max(1, Math.round(W / 2.8))), nz = Math.min(4, Math.max(1, Math.round(D / 2.8))), pr = Math.min(1.05, Math.max(.5, Math.min(W / nx, D / nz) * .4));
    let pts = []; for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const p = [a[0] + (b[0] - a[0]) * (i + .5) / nx, a[1] + (b[1] - a[1]) * (j + .5) / nz];
      if (indoor(p) && !def.walls.some(w => !w.h && segD(p, w.a, w.b) < .35)) pts.push(p); }
    if (!pts.length) { const c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (indoor(c) && !def.walls.some(w => !w.h && segD(c, w.a, w.b) < .25)) pts = [c]; }
    if (pts.length) out.push({ r, pts, pr }); }
  return out;
}
/* furniture upgrade (Matt): each living area's seating is chosen for the room it sits in instead of one sectional everywhere. Big great rooms get an
   L sectional (a chaise, or a second back down the side), mid-size living rooms a sofa and loveseat in an L, smaller ones a sofa with the chairs;
   coffee tables follow the seating, and every rug gets a woven pattern suited to its room (see the rug pass for its size) */
const PSEED = [...(PLAN.id || PLAN.name || 'plan')].reduce((a, c) => a + c.charCodeAt(0), 0);
function roomOf(def, [x, y]) { const S_ = Math.abs(wx(1) - wx(0));
  for (const r of def.rooms) { const [x1, y1, x2, y2] = r.rect; if (x >= Math.min(x1, x2) && x <= Math.max(x1, x2) && y >= Math.min(y1, y2) && y <= Math.max(y1, y2)) return { r, A: Math.abs((x2 - x1) * (y2 - y1)) * S_ * S_ }; } return null; }
function composeFurniture(def) {
  const S_ = Math.abs(wx(1) - wx(0)), K = PLAN.roomy ?? 1, out = [], sets = new Map(), DEP = .95;
  const off = ([x, y], rot, lx, lz) => { const t = THREE.MathUtils.degToRad(rot), c = Math.cos(t), s = Math.sin(t); return [x + (lx * c + lz * s) / K / S_, y + (-lx * s + lz * c) / K / S_]; };
  def.furniture.forEach(([fn, p, rot, args = []], i) => {
    const rm = roomOf(def, p), tag = rm ? rm.r.id + ' ' + rm.r.n : '';
    if (!rm || (fn !== 'sectional' && fn !== 'sofa')) { out.push([fn, p, rot, args, rm]); return; }
    const A = rm.A, v = (PSEED + i) % 2, fab = args[fn === 'sofa' ? 1 : 2] ?? 'cream', main = /living|great|family/i.test(tag);
    let kind = fn === 'sofa' ? (A < 12 ? 'loveseat' : 'sofa') : main ? (A >= 36 ? (v ? 'corner' : 'chaise') : A >= 28 ? (v ? 'chaise' : 'pair') : A >= 23 ? 'pair' : 'sofa')
      : A >= 26 ? (v ? 'corner' : 'chaise') : A >= 15 ? (v ? 'chaise' : 'sofa') : 'loveseat';
    const w = Math.min(args[0] ?? 2.8, 2.7), d = Math.min(args[1] ?? 2.1, 1.8);
    sets.set(rm.r, { kind, rot, p, w, d });
    if (fn === 'sofa') out.push([kind, p, rot, kind === 'loveseat' ? [1.6, fab] : args, rm]);
    else if (kind === 'chaise' || kind === 'corner') out.push(['sectional', p, rot, [w, d, fab, kind], rm]);
    else if (kind === 'sofa') out.push(['sofa', p, rot, [Math.min(w, 2.3), fab], rm]);
    else if (kind === 'loveseat') out.push(['loveseat', p, rot, [1.6, fab], rm]);
    else { const ws = Math.min(2.3, w - .35), lw = Math.min(1.7, Math.max(1.4, d - .5));   // a sofa along the back and a loveseat where the chaise was, at right angles
      out.push(['sofa', off(p, rot, (w - ws) / 2, 0), rot, [ws, fab], rm], ['loveseat', off(p, rot, -w / 2 + DEP / 2, DEP / 2 + .12 + lw / 2), rot + 90, [lw, fab], rm]); }
  });
  const RUGS = { main: ['vintage', 'diamond', 'border'][PSEED % 3] };
  return out.map(([fn, p, rot, args = [], rm], i) => {
    const tag = rm ? rm.r.id + ' ' + rm.r.n : '', set = rm && sets.get(rm.r);
    if (/^coffee/.test(fn) && set && (set.kind === 'corner' || set.kind === 'pair')) return ['coffeeRect', off(set.p, set.rot, DEP / 2 + .12, DEP / 2 + .78), set.rot, [1.25, .7]];   // centred in the L, a walkway from both seats
    if (fn === 'rug') { const mat = args[2] ?? 'rug', st = mat === 'rugDark' ? 'dark' : /living|great|family/i.test(tag) ? RUGS.main : /dining|nook|breakfast/i.test(tag) ? 'jute'
        : /entry|foyer|hall|mud|gallery/i.test(tag) ? 'vintage' : /bonus|loft|media|game|flex|lounge/i.test(tag) ? 'stripe' : /office|study|den\b/i.test(tag) ? 'diamond' : ['border', 'diamond'][(PSEED + i) % 2];
      return ['rug', p, rot, [args[0], args[1], mat, 'rug-' + st]]; }
    return [fn, p, rot, args];
  });
}
/* which doors open into a closet (a room called a closet or walk-in, or an unnamed nook holding a closet rod or shelves): they get closet doors */
function tagClosets(def) {   // a closet: the small dead-end space behind a door (under about 7 m2, by flood fill inside the walls) with no bath, laundry or kitchen fixtures in it
  const S_ = Math.abs(wx(1) - wx(0)), CLO = /closet|wic|walk-?in|linen|coat|storage/i, NOT = /bath|powder|laundry|pantry|mud|kitchen|bed|primary|office|study|hall|loft|bonus|living|great|dining|garage|stair|foyer|entry/i;
  const cs = .15 / S_, xs = def.polygon.map(p => p[0]), ys = def.polygon.map(p => p[1]), X0 = Math.min(...xs), Y0 = Math.min(...ys), NX = Math.ceil((Math.max(...xs) - X0) / cs) + 1, NY = Math.ceil((Math.max(...ys) - Y0) / cs) + 1;
  const segD = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); };
  const blocked = new Uint8Array(NX * NY), at = (i, j) => [X0 + (i + .5) * cs, Y0 + (j + .5) * cs];
  for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) { const p = at(i, j); blocked[i + j * NX] = !inPoly(p, def.polygon) || def.walls.some(w => !w.h && segD(p, w.a, w.b) < cs * .55 + .05 / S_) ? 1 : 0; }
  const fixtures = def.furniture.filter(([fn]) => /^(toilet|vanity|washer|tub|builtTub|shower|counter|range|fridge|bed|sofa|sectional|desk|pantryShelves|pantryRun)$/.test(fn)).map(([, p]) => p);
  const region = p => { const i0 = Math.floor((p[0] - X0) / cs), j0 = Math.floor((p[1] - Y0) / cs); if (i0 < 0 || j0 < 0 || i0 >= NX || j0 >= NY || blocked[i0 + j0 * NX]) return null;
    const seen = new Set([i0 + j0 * NX]), st = [[i0, j0]]; while (st.length) { const [i, j] = st.pop(); if (seen.size > 7 / .0225) return null;
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = i + di, b = j + dj, k = a + b * NX; if (a < 0 || b < 0 || a >= NX || b >= NY || blocked[k] || seen.has(k)) continue; seen.add(k); st.push([a, b]); } }
    return seen; };
  const roomAt = ([x, y]) => def.rooms.find(r => { const [x1, y1, x2, y2] = r.rect; return x >= Math.min(x1, x2) && x <= Math.max(x1, x2) && y >= Math.min(y1, y2) && y <= Math.max(y1, y2); });
  for (const w of def.walls) { if (!w.open) continue; const hor = w.a[1] === w.b[1], ver = w.a[0] === w.b[0]; if (!hor && !ver) continue;
    w.open = w.open.map(o => { const [f, t, kind, opt = {}] = o; if (kind !== 'door' || opt.closet === false) return o; const m = (f + t) / 2;
      const isCloset = [-1, 1].some(sd => { const p = hor ? [m, w.a[1] + sd * .35 / S_] : [w.a[0] + sd * .35 / S_, m], r = roomAt(p); if (r && CLO.test(r.id + ' ' + r.n)) return true;
        if (r && NOT.test(r.id + ' ' + r.n) && r.rect && Math.abs((r.rect[2] - r.rect[0]) * (r.rect[3] - r.rect[1])) * S_ * S_ > 7) { /* a named big room's rect can still hold a walled-off closet: fall through to the flood fill */ }
        const reg = region(p); if (!reg || reg.size < 4) return false;
        if (fixtures.some(q => { const i = Math.floor((q[0] - X0) / cs), j = Math.floor((q[1] - Y0) / cs); return reg.has(i + j * NX); })) return false;
        let ways = 0; for (const w2 of def.walls) for (const o2 of w2.open || []) { if (/window/.test(o2[2])) continue; const m2 = (o2[0] + o2[1]) / 2, h2 = w2.a[1] === w2.b[1];   // a closet is a dead end: one way in
          for (const sd of [-1, 1]) { const q = h2 ? [m2, w2.a[1] + sd * .3 / S_] : [w2.a[0] + sd * .3 / S_, m2], i = Math.floor((q[0] - X0) / cs), j = Math.floor((q[1] - Y0) / cs); if (reg.has(i + j * NX)) { ways++; break; } } }
        return ways <= 1; });
      if (!isCloset) return o; const wid = Math.abs(t - f) * S_;
      return [f, t, kind, { ...opt, closet: opt.closet || (wid >= 1.2 ? 'bypass' : 'single') }]; }); }
}
function autoLights(def, furnG) {
  const S_ = Math.abs(wx(1) - wx(0)), out = [], lamps = [];
  const segD = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy) * S_; };
  const doors = def.walls.flatMap(w => (w.open || []).filter(o => !['window', 'windowLow', 'windowHigh'].includes(o[2])).map(o => w.a[1] === w.b[1] ? [[o[0], w.a[1]], [o[1], w.a[1]]] : [[w.a[0], o[0]], [w.a[0], o[1]]]));
  furnG.updateMatrixWorld(true); const things = [];
  for (const o of furnG.children) { const b = new THREE.Box3(); o.traverse(c => { if (c.isMesh && !c.userData.noShadow) b.expandByObject(c); }); if (!b.isEmpty() && b.max.y - b.min.y > .06) things.push([o.userData.fn, b, o]); }
  const spots = recessSpots(def), cans = new Set(spots.map(s => s.r));
  const lit = new Set(['pendant', 'ringLight', 'nightstand', 'floorLamp']), seat = new Set(['sofa', 'loveseat', 'sectional', 'armchair']);
  const inRect = (r, X, Z) => { const [x1, y1, x2, y2] = r.rect; return X >= Math.min(wx(x1), wx(x2)) && X <= Math.max(wx(x1), wx(x2)) && Z >= Math.min(wz(y1), wz(y2)) && Z <= Math.max(wz(y1), wz(y2)); };
  const boxD = (b, X, Z) => Math.hypot(Math.max(b.min.x - X, 0, X - b.max.x), Math.max(b.min.z - Z, 0, Z - b.max.z));
  const indoor = p => inPoly(p, def.polygon) && !(def.holes || []).some(h => inPoly(p, h));
  for (const r of def.rooms) {
    const [x1, y1, x2, y2] = r.rect, a = [Math.min(x1, x2), Math.min(y1, y2)], b = [Math.max(x1, x2), Math.max(y1, y2)], cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2;
    const W = (b[0] - a[0]) * S_, D = (b[1] - a[1]) * S_; if (!indoor([cx, cy])) continue;
    let has = roomSize(r) > 6 || things.some(([fn, , o]) => lit.has(fn) && inRect(r, o.position.x, o.position.z));
    if (LAMP_ROOM.test(r.id + ' ' + r.n) && !/tech|closet/i.test(r.id + ' ' + r.n) && !things.some(([fn, , o]) => fn === 'floorLamp' && inRect(r, o.position.x, o.position.z))) {   // a lamp the plan places itself wins
      const want = /office|study|den\b/i.test(r.id + ' ' + r.n) ? new Set(['desk']) : seat, n = W * D > 20 ? 2 : 1, ins = .36 / S_, cand = [];
      for (const fx of [0, .25, .5, .75, 1]) for (const fy of [0, .25, .5, .75, 1]) { if (fx % 1 && fy % 1) continue;   // corners and points along each wall
        const p = [a[0] + ins + (b[0] - a[0] - 2 * ins) * fx, a[1] + ins + (b[1] - a[1] - 2 * ins) * fy], X = wx(p[0]), Z = wz(p[1]);
        if (!indoor(p) || def.walls.some(w => segD(p, w.a, w.b) < .27) || !def.walls.some(w => !w.h && segD(p, w.a, w.b) < .55) || doors.some(([s, e]) => segD(p, s, e) < 1.0) || things.some(([, bb]) => boxD(bb, X, Z) < .2)) continue;
        const near = things.filter(([fn]) => want.has(fn)).map(([, bb]) => boxD(bb, X, Z)), dn = near.length ? Math.min(...near) : 9;
        cand.push([p, X, Z, Math.abs(dn - .3) + (fx % 1 || fy % 1 ? .25 : 0)]); }
      cand.sort((p, q) => p[3] - q[3]);
      for (const [p, X, Z, sc] of cand) { if (lamps.length && lamps.some(([lx, lz]) => Math.hypot(lx - X, lz - Z) < 2.6)) continue; if (sc > 2.5 && lamps.some(q => q[2] === r)) break;
        out.push(['floorLamp', p, []]); lamps.push([X, Z, r]); has = true; if (lamps.filter(q => q[2] === r).length >= n) break; }
    }
    if (has || W * D < 1.3 || def.walls.some(w => segD([cx, cy], w.a, w.b) < .3) || cans.has(r)) continue;   // a room with recessed cans needs no flush mount
    const m = Math.min(W, D); out.push(['ceilLight', [cx, cy], [def.height, Math.min(1.15, Math.max(.75, m / 2.6)), Math.min(1.35, m * .45)]]);
  }
  for (const s of spots) for (const p of s.pts) out.push(['recessed', p, [def.height, s.pr]]);
  return out;
}
// loose furniture (hidden by the Empty toggle); cabinets, counters, appliances, baths, fireplaces and built-in shelves stay
const LOOSE = new Set(['sofa', 'loveseat', 'sectional', 'armchair', 'coffeeRound', 'coffeeRect', 'rug', 'plant', 'bed', 'nightstand', 'bench', 'chair', 'dining', 'desk', 'tvWall', 'outdoorSet', 'rockers', 'bistro', 'car', 'closetRod', 'floorLamp']), looseObjs = [];
/* Real ceilings. The plans were traced with interior walls cut at 2.15 m (7 ft), just above the 2.1 m doors, so every room read
   like a 7-ft ceiling, furniture looked oversized and the tops of the windows were sliced off. Walls now stand at real height:
   9 ft on a ground floor, 8 ft above (a plan can set its own with floor.ceiling), always under the outside wall top. */
for (const d of PLAN.floors) if (d.planHeight === undefined) { d.planHeight = d.height; d.height = Math.min(d.ceiling ?? (d.elev > 0 ? 2.44 : 2.74), (d.shellTop ?? 3) - .1); }
/* Roomy scale (Matt: rooms still felt too small at true scale). The house stays exactly to plan; people, furniture and fixtures
   are drawn at 1/ROOMY of it, so every room reads ROOMY times larger (1.2: about 45% more floor around the furniture, ceilings and
   doors read 10.8 ft and 8.3 ft; 1.3 was slightly too far). Pieces that met a wall still meet it, built-ins that span wall to wall still span it, ceiling
   fixtures still hang from the real ceiling. Cars go with the people (next to house-scale cars the furniture looked like toys);
   porch posts and stairs belong to the house and keep its scale. */
const ROOMY = PLAN.roomy ?? 1;   // true scale: checked against garage doors (16 ft / 9 ft) and interior doors on every plan, the houses are drawn to scale, so furniture is too
const HOUSE_SCALE = new Set(['post', 'stair', 'railing', 'chandelier']), NO_SNAP = new Set(['rug', 'pendant', 'ringLight', 'ceilLight', 'recessed', 'post', 'stair', 'car', 'railing', 'chandelier']);
const SPAN = { counter: [0], vanity: [0], tub: [0], builtTub: [0], shower: [0, 1], closetRod: [0], shelves: [0], pantryShelves: [0], pantryRun: [0], wallCab: [0], floatShelves: [0], cubbies: [0], rug: [0, 1] };   // lengths sized to fit their alcove or room
function roomyArgs(fn, a, ceil) {
  a = [...a]; const K = ROOMY;
  for (const i of SPAN[fn] || []) if (typeof a[i] === 'number') a[i] *= K;
  if (fn === 'pendant') { const h = a[1] ?? 2.7, d = a[0] ?? .9; a[1] = h * K; a[0] = h * K - (h - d); }   // still hung from the ceiling, lamp at a person's height
  else if (fn === 'ringLight') { const h = a[0] ?? 2.7, d = a[2] ?? .55; a[0] = h * K; a[2] = h * K - (h - d); }
  else if (fn === 'ceilLight' || fn === 'recessed') a[0] = (a[0] ?? 2.15) * K;
  else if (/Fireplace$/.test(fn) && (a[1] ?? 0) > ceil - .12) a[1] *= K;   // chase runs up to the ceiling
  return a;
}
const worldBox = o => { o.updateMatrixWorld(true); const b = new THREE.Box3(); o.traverse(c => { if (c.isMesh && !c.userData.noShadow) b.expandByObject(c); }); return b; };
const CEIL_MAT = new THREE.MeshStandardMaterial({ color: 0xf3f0ea, roughness: .95, side: THREE.BackSide });   // seen from below, in the walk-through
let floorN = 0;
for (const def of [...PLAN.floors].sort((a, b) => a.elev - b.elev)) {
  const M = makeMaterials(); Object.values(M).forEach(m => { m.envMapIntensity = .42; });
  for (const [k, v] of Object.entries(PLAN.finish || {})) if (M[v]) M[k] = M[v];   // per-plan cabinet finishes: cab, isl
  tagClosets(def);
  const F = furnitureKit(M, { porch: PORCH, patio: PATIO, sofas: [...SOFAS.slice(floorN % SOFAS.length), ...SOFAS.slice(0, floorN % SOFAS.length)] }), g = buildFloor(def, M), { furnG } = g.userData; floorN++;
  const blobs = [], blobsL = [], strips = [], recs = [];
  const faces = def.walls.filter(w => !w.h).flatMap(w => { const t = (w.ext ? .22 : .13) / 2, [ax, ay] = w.a, [bx, by] = w.b;   // inner and outer faces of every wall, world units
    if (ax === bx) { const X = wx(ax), lo = Math.min(wz(ay), wz(by)), hi = Math.max(wz(ay), wz(by)); return [{ k: 'x', v: X - t, s: -1, lo, hi }, { k: 'x', v: X + t, s: 1, lo, hi }]; }
    if (ay === by) { const Z = wz(ay), lo = Math.min(wx(ax), wx(bx)), hi = Math.max(wx(ax), wx(bx)); return [{ k: 'z', v: Z - t, s: -1, lo, hi }, { k: 'z', v: Z + t, s: 1, lo, hi }]; }
    return []; });
  const touches = (b, k, side) => { const lo = k === 'x' ? b.min.z : b.min.x, hi = k === 'x' ? b.max.z : b.max.x, e = side < 0 ? b.min[k] : b.max[k];   // side -1: the item's low face, against a wall face looking +
    return faces.some(f => f.k === k && f.s === -side && Math.min(hi, f.hi) - Math.max(lo, f.lo) > .1 && (side < 0 ? e - f.v : f.v - e) > -.04 && (side < 0 ? e - f.v : f.v - e) < .2); };
  function fitHuman(o, fn) {   // shrink to people scale, then slide back against whatever wall it stood against
    const b0 = worldBox(o); o.scale.multiplyScalar(1 / ROOMY); const b1 = worldBox(o), r = { o, fn, b0, d: [0, 0], wall: { x: false, z: false } };
    if (!NO_SNAP.has(fn)) for (const [k, i] of [['x', 0], ['z', 1]]) { const lo = touches(b0, k, -1), hi = touches(b0, k, 1); r.wall[k] = lo || hi;
      if (lo && !hi) r.d[i] = b0.min[k] - b1.min[k]; else if (hi && !lo) r.d[i] = b0.max[k] - b1.max[k]; }
    o.position.x += r.d[0]; o.position.z += r.d[1]; return r;
  }
  const place = (fn, [x, y], rot, args = []) => {
    if (fn === 'shower') {   // which sides of the shower have no wall behind them: those get glass
      const [w, d] = args, r = THREE.MathUtils.degToRad(rot), c = Math.cos(r), sn = Math.sin(r), px = 1 / Math.abs(wx(1) - wx(0)), near = .2 * px;
      const segD = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); };
      const side = (lx, lz) => [x + (lx * c + lz * sn) * px, y + (-lx * sn + lz * c) * px];
      args[2] = [['f', 0, d / 2], ['b', 0, -d / 2], ['l', -w / 2, 0], ['r', w / 2, 0]].filter(([, lx, lz]) => !def.walls.some(wl => !wl.h && segD(side(lx, lz), wl.a, wl.b) < near)).map(q => q[0]).join('');
    }
    { const dH = def.height - def.planHeight, at = v => Math.abs((v ?? 0) - def.planHeight) < .06;
      if (dH > .01) { if (fn === 'pendant' && at(args[1])) args = [(args[0] ?? .9) + dH, def.height];
        else if (fn === 'ringLight' && at(args[0])) args = [def.height, args[1] ?? .55, .55 + dH];
        else if (/Fireplace$/.test(fn) && at(args[1])) args = [args[0], def.height, ...args.slice(2)]; } }
    // everyday furniture sizes: a standard sectional (max 8.9 x 5.9 ft, was up to 9.8 x 7.9) and floor plants about a third smaller
    if (fn === 'sectional') args = [Math.min(args[0] ?? 2.8, 2.7), Math.min(args[1] ?? 2.1, 1.8), ...args.slice(2)];
    else if (fn === 'sofa') args = [Math.min(args[0] ?? 2.25, 2.3), ...args.slice(1)];
    else if (fn === 'loveseat') args = [Math.min(args[0] ?? 1.6, 1.75), ...args.slice(1)];
    else if (fn === 'plant') args = [(args[0] ?? 1.4) * .78, ...args.slice(1)];
    const human = ROOMY !== 1 && !HOUSE_SCALE.has(fn); if (human) args = roomyArgs(fn, args, def.height);
    const o = F[fn](...args.map(v => typeof v === 'string' && M[v] ? M[v] : v)); o.userData.fn = fn; o.userData.args = args;
    o.position.set(wx(x), 0, wz(y)); o.rotation.y = THREE.MathUtils.degToRad(rot);
    if (fn === 'car') o.scale.setScalar(args[1] === 'truck' ? .84 : .88);   // compact cars and a mid-size pickup: full-size ones crowded the garage bays next to the doors
    mergeStatic(o);
    o.traverse(c => { if (c.isMesh && !c.userData.noShadow) c.castShadow = c.receiveShadow = true; });
    // porch posts, patio sets and anything else outside the walls stay with the house, so they still show while the interior is skipped outside
    const outside = fn === 'post' || fn === 'outdoorSet' || fn === 'rockers' || fn === 'bistro' || !inPoly([x, y], def.polygon); (outside ? g : furnG).add(o);
    const loose = LOOSE.has(fn); if (loose) looseObjs.push(o); else o.traverse(c => { if (c.userData.loose) looseObjs.push(c); });
    const r = human ? fitHuman(o, fn) : { o, fn, b0: worldBox(o), d: [0, 0], wall: { x: true, z: true } }; r.loose = loose; recs.push(r);
  };
  for (const [fn, p, rot, args] of composeFurniture(def)) place(fn, p, rot, args);
  { // pieces that stood against a bigger one (nightstands by a bed, a fridge at the end of a run) close back up to it; pieces sitting on one (a range in its counter) move with it
    const area = b => (b.max.x - b.min.x) * (b.max.z - b.min.z), ov = (a, b, k) => Math.min(a.max[k], b.max[k]) - Math.max(a.min[k], b.min[k]);
    const pool = recs.filter(r => !NO_SNAP.has(r.fn)).sort((p, q) => area(q.b0) - area(p.b0));
    pool.forEach((r, ri) => { const big = pool.slice(0, ri), c = r.b0.getCenter(new THREE.Vector3());
      const host = big.find(q => c.x > q.b0.min.x && c.x < q.b0.max.x && c.z > q.b0.min.z && c.z < q.b0.max.z);
      if (host) { r.o.position.x += host.d[0] - r.d[0]; r.o.position.z += host.d[1] - r.d[1]; r.d = [...host.d]; return; }
      for (const [k, i, o] of [['x', 0, 'z'], ['z', 1, 'x']]) { if (r.wall[k]) continue; let best = null;
        for (const q of big) { if (ov(r.b0, q.b0, o) < .05) continue;
          const gl = q.b0.min[k] - r.b0.max[k], gr = r.b0.min[k] - q.b0.max[k];   // r on q's low side / high side
          if (gl > -.05 && gl < .15 && (!best || gl < best.g)) best = { q, g: gl, lowSide: true }; if (gr > -.05 && gr < .15 && (!best || gr < best.g)) best = { q, g: gr, lowSide: false }; }
        if (!best) continue; const qb = worldBox(best.q.o), rb = worldBox(r.o);
        const sh = best.lowSide ? (qb.min[k] - best.g) - rb.max[k] : (qb.max[k] + best.g) - rb.min[k]; r.o.position[k] += sh; r.d[i] += sh; } });
  }
  let slabs = [];   // every straight wall on this floor as a slab (shared by the clean-up passes below)
  { // QA pass (Matt, Nov 26): nothing pokes through a wall or doorway, plants don't sit inside other pieces, coffee tables leave a walkway
    const INWALL = /Fireplace$|^(tvWall|pendant|ringLight|ceilLight|recessed|post|stair|car|range)$/, BUILT = /^(counter|vanity|shelves|pantryShelves|pantryRun|cubbies|builtTub|tub|shower|washer|fridge|toilet|island|closetRod)$/;
    slabs = def.walls.flatMap(w => { const t = (w.ext ? .22 : .13) / 2, [ax, ay] = w.a, [bx, by] = w.b, k = ax === bx ? 'x' : ay === by ? 'z' : null; if (!k) return [];
      const V = k === 'x' ? wx(ax) : wz(ay), m = k === 'x' ? wz : wx, lo = Math.min(m(k === 'x' ? ay : ax), m(k === 'x' ? by : bx)), hi = Math.max(m(k === 'x' ? ay : ax), m(k === 'x' ? by : bx));
      const gaps = (w.open || []).filter(o => o[2] === 'opening').map(o => [Math.min(m(o[0]), m(o[1])), Math.max(m(o[0]), m(o[1]))]).sort((p, q) => p[0] - q[0]);
      const segs = []; let cur = lo; for (const [s, e] of gaps) { segs.push([cur, s]); cur = e; } segs.push([cur, hi]);
      return [{ k, V, t, h: w.h || 99, segs }]; });
    const clearWalls = r => { const b = worldBox(r.o), built = BUILT.test(r.fn);
      for (const [k, o] of [['x', 'z'], ['z', 'x']]) { let up = 0, dn = 0, upF = -1e9, dnF = 1e9;
        for (const s of slabs) if (s.k === k && b.min.y < s.h) for (const [lo, hi] of s.segs) { if (Math.min(b.max[o], hi) - Math.max(b.min[o], lo) < .05) continue;
          const c = (b.min[k] + b.max[k]) / 2, need = built ? 2 * s.t - .02 : .01;
          if (c > s.V) { const p = s.V + s.t - b.min[k]; if (p > need && b.max[k] > s.V + s.t) { up = Math.max(up, p); upF = Math.max(upF, s.V + s.t); } }
          else { const p = b.max[k] - (s.V - s.t); if (p > need && b.min[k] < s.V - s.t) { dn = Math.max(dn, p); dnF = Math.min(dnF, s.V - s.t); } } }
        if (up && dn) { if (r.fn === 'rug') { const ax = Math.round(Math.abs(r.o.rotation.y) / (Math.PI / 2)) % 2 ? (k === 'x' ? 'z' : 'x') : k, size = b.max[k] - b.min[k], fit = dnF - upF - .1;   // a rug wider than its room: trim it to fit
            if (fit > .5) { r.o.scale[ax] *= fit / size; r.o.position[k] += (upF + dnF) / 2 - (b.min[k] + b.max[k]) / 2; } } continue; }
        const sh = up ? up + .005 : dn ? -(dn + .005) : 0; if (sh) { r.o.position[k] += sh; b.min[k] += sh; b.max[k] += sh; } } };
    for (const r of recs) if (/Fireplace$/.test(r.fn)) {   // a fireplace hangs on the face of the wall behind it (Acacia's and Sycamore's had sunk into the wall, leaving only the mantel)
      const b = worldBox(r.o), bx = -Math.sin(r.o.rotation.y), bz = -Math.cos(r.o.rotation.y), k = Math.abs(bx) > Math.abs(bz) ? 'x' : 'z', o = k === 'x' ? 'z' : 'x', back = k === 'x' ? Math.sign(bx) : Math.sign(bz);
      const edge = back < 0 ? b.min[k] : b.max[k], c = (b.min[k] + b.max[k]) / 2; let best = null;
      for (const s of slabs) if (s.k === k && s.segs.some(([lo, hi]) => Math.min(b.max[o], hi) - Math.max(b.min[o], lo) > .3)) {
        const face = s.V - back * s.t, dist = (s.V - c) * back; if (dist > -.05 && dist < .5 && (!best || dist < best.dist)) best = { face, dist }; }
      if (best) r.o.position[k] += best.face - back * .004 - edge;
    }
    for (const r of recs) if (!INWALL.test(r.fn)) clearWalls(r);
    const ovl = (a, b) => Math.min(a.max.x, b.max.x) - Math.max(a.min.x, b.min.x) > .02 && Math.min(a.max.z, b.max.z) - Math.max(a.min.z, b.min.z) > .02;
    for (const pl of recs.filter(r => r.fn === 'plant')) { const b = worldBox(pl.o);   // a plant tucked into a piece slides along the wall, out of its way
      for (const q of recs) { if (q === pl || /^(rug|pendant|ringLight|ceilLight|recessed)$/.test(q.fn)) continue; const qb = worldBox(q.o); if (!ovl(b, qb)) continue;
        const opts = ['x', 'z'].flatMap(k => [qb.min[k] - b.max[k] - .03, qb.max[k] - b.min[k] + .03].map(d => ({ k, d }))).sort((p, q2) => Math.abs(p.d) - Math.abs(q2.d));
        for (const { k, d } of opts) { pl.o.position[k] += d; const nb = worldBox(pl.o), hit = slabs.some(s => s.k === k && s.segs.some(([lo, hi]) => Math.min(nb.max[k === 'x' ? 'z' : 'x'], hi) - Math.max(nb.min[k === 'x' ? 'z' : 'x'], lo) > .05 && nb.max[k] > s.V - s.t && nb.min[k] < s.V + s.t));
          if (!hit) { b.copy(nb); break; } pl.o.position[k] -= d; } } }
    const seats = recs.filter(r => r.fn === 'sectional' || r.fn === 'sofa' || r.fn === 'loveseat');
    for (const tb of recs.filter(r => /^coffee/.test(r.fn))) for (let pass = 0; pass < 2; pass++) {   // the table keeps ~40 cm from each seat front and ~30 cm from a chaise
      const c0 = worldBox(tb.o).getCenter(new THREE.Vector3()), near = seats.map(q => [q, q.o.position.distanceTo(c0)]).filter(([, d]) => d < 3.2).sort((p, q) => p[1] - q[1]);
      for (const [s] of near) {
        const [w = s.fn === 'sofa' ? 2.25 : s.fn === 'loveseat' ? 1.6 : 2.8, d = 2.1] = s.o.userData.args || [], inv = s.o.matrixWorld.clone().invert(), lb = worldBox(tb.o).applyMatrix4(inv), lc = lb.getCenter(new THREE.Vector3());
        if (lc.z <= 0) continue; let dx = 0, dz = 0; const front = .475, chaseX = -w / 2 + .95, chaseZ = d - .475;
        if (s.fn === 'sectional' && lc.x < chaseX) dz = Math.max(0, chaseZ + .4 - lb.min.z);    // in front of the chaise end
        else { dz = Math.max(0, front + .4 - lb.min.z); if (s.fn === 'sectional' && lb.min.z < chaseZ) dx = Math.max(0, chaseX + .3 - lb.min.x); }
        if (dx > .6 || dz > .6) continue;   // too far off to be a placement slip: leave it as drawn
        if (dx || dz) { const v = new THREE.Vector3(dx, 0, dz).applyMatrix3(new THREE.Matrix3().setFromMatrix4(s.o.matrixWorld)); tb.o.position.x += v.x; tb.o.position.z += v.z; } } }
  }
  { // armchairs that face a coffee table across the room pull in to conversation distance (about 50 cm from its edge), if nothing is in the way
    const tables = recs.filter(r => /^coffee/.test(r.fn)), others = recs.filter(r => !/^(rug|pendant|ringLight|ceilLight|recessed)$/.test(r.fn));
    const ov = (p, q) => Math.min(p.max.x, q.max.x) - Math.max(p.min.x, q.min.x) > .02 && Math.min(p.max.z, q.max.z) - Math.max(p.min.z, q.min.z) > .02;
    for (const ch of recs.filter(r => r.fn === 'armchair')) { const cb = worldBox(ch.o), cc = cb.getCenter(new THREE.Vector3()), f = new THREE.Vector3(Math.sin(ch.o.rotation.y), 0, Math.cos(ch.o.rotation.y));
      const t = tables.map(q => [q, worldBox(q.o)]).map(([q, b]) => [q, b, b.getCenter(new THREE.Vector3())]).filter(([, , tc]) => tc.distanceTo(cc) < 3.6).sort((p, q) => p[2].distanceTo(cc) - q[2].distanceTo(cc))[0]; if (!t) continue;
      const to = t[2].clone().sub(cc).setY(0), dist = to.length(); to.normalize(); if (f.dot(to) < .6) continue;
      const gap = Math.max(t[1].min.x - cb.max.x, cb.min.x - t[1].max.x, t[1].min.z - cb.max.z, cb.min.z - t[1].max.z); if (gap < .75) continue;
      for (let mv = gap - .5; mv > .05; mv -= .15) { ch.o.position.addScaledVector(to, mv); const nb = worldBox(ch.o);
        if (!others.some(q => q !== ch && q !== t[0] && ov(nb, worldBox(q.o)))) break; ch.o.position.addScaledVector(to, -mv); } }
  }
  { // nothing sits inside anything else: a loose piece that overlaps another slides the shortest way out (and never into a wall)
    const MOV = /^(armchair|loveseat|sofa|coffeeRound|coffeeRect|bench|plant|floorLamp|desk|chair)$/, BIG = /^(sectional|sofa|loveseat|bed|dining|island|counter|tvWall|vanity|fridge)$/;
    const area = b => (b.max.x - b.min.x) * (b.max.z - b.min.z), solid = recs.filter(r => !/^(rug|pendant|ringLight|ceilLight|recessed|chandelier|post|stair|car)$/.test(r.fn));
    for (let it = 0; it < 3; it++) for (const r of solid) { if (!MOV.test(r.fn)) continue;
      for (const q of solid) { if (q === r) continue; const a = worldBox(r.o), b = worldBox(q.o);
        if (q.fn === 'sectional' && /^coffee/.test(r.fn)) continue; if (!BIG.test(q.fn) && area(a) > area(b)) continue;   // the smaller one moves
        const px = Math.min(a.max.x, b.max.x) - Math.max(a.min.x, b.min.x), pz = Math.min(a.max.z, b.max.z) - Math.max(a.min.z, b.min.z), py = Math.min(a.max.y, b.max.y) - Math.max(a.min.y, b.min.y);
        if (px < .03 || pz < .03 || py < .03) continue;
        const opts = [['x', px], ['z', pz]].sort((p, q2) => p[1] - q2[1]);
        for (const [k, pen] of opts) { const s = (a.min[k] + a.max[k]) / 2 < (b.min[k] + b.max[k]) / 2 ? -1 : 1; r.o.position[k] += s * (pen + .04); const nb = worldBox(r.o);
          if (!slabs.some(sl => sl.k === k && sl.segs.some(([lo, hi]) => Math.min(nb.max[k === 'x' ? 'z' : 'x'], hi) - Math.max(nb.min[k === 'x' ? 'z' : 'x'], lo) > .05 && nb.max[k] > sl.V - sl.t && nb.min[k] < sl.V + sl.t))) break;
          r.o.position[k] -= s * (pen + .04); } } }
  }
  { // rugs sized to what they sit under: front legs of the seating on the rug, a bed's lower two thirds plus a border, a table with its chairs pulled out
    const R4 = r => { const [x1, y1, x2, y2] = r.rect; return { x0: Math.min(wx(x1), wx(x2)), x1: Math.max(wx(x1), wx(x2)), z0: Math.min(wz(y1), wz(y2)), z1: Math.max(wz(y1), wz(y2)) }; };
    const inR = (R, v) => v.x >= R.x0 && v.x <= R.x1 && v.z >= R.z0 && v.z <= R.z1, ovl = (p, q) => Math.min(p.max.x, q.max.x) > Math.max(p.min.x, q.min.x) && Math.min(p.max.z, q.max.z) > Math.max(p.min.z, q.min.z);
    const kindOf = fn => /^(sofa|loveseat|sectional|armchair)$/.test(fn) ? 'seat' : /^coffee/.test(fn) ? 'table' : fn === 'bed' ? 'bed' : fn === 'dining' ? 'dining' : null;
    for (const rg of recs.filter(q => q.fn === 'rug')) {
      const rb0 = worldBox(rg.o), c = rb0.getCenter(new THREE.Vector3()), rm = def.rooms.find(r => inR(R4(r), c)); if (!rm) continue; const R = R4(rm);
      const near = recs.filter(q => q !== rg && kindOf(q.fn)).map(q => { const b = worldBox(q.o); return { q, k: kindOf(q.fn), b, c: b.getCenter(new THREE.Vector3()) }; }).filter(o => inR(R, o.c));
      const bed = near.find(o => o.k === 'bed' && ovl(o.b, rb0)), din = near.find(o => o.k === 'dining' && ovl(o.b, rb0)), grp = near.filter(o => (o.k === 'seat' || o.k === 'table') && Math.hypot(o.c.x - c.x, o.c.z - c.z) < 2.9);
      let X0, X1, Z0, Z1;
      if (bed) { const b = bed.b, hd = new THREE.Vector3(0, 0, -1).applyQuaternion(bed.q.o.quaternion), k = Math.abs(hd.x) > Math.abs(hd.z) ? 'x' : 'z', o = k === 'x' ? 'z' : 'x';
        const ac = [b.min[o] - .55, b.max[o] + .55], al = hd[k] < 0 ? [b.min[k] + .62, b.max[k] + .6] : [b.min[k] - .6, b.max[k] - .62];
        [X0, X1, Z0, Z1] = k === 'x' ? [...al, ...ac] : [...ac, ...al]; }
      else if (din) [X0, X1, Z0, Z1] = [din.b.min.x - .3, din.b.max.x + .3, din.b.min.z - .3, din.b.max.z + .3];
      else if (grp.some(o => o.k === 'seat') && grp.length > 1) { const U = new THREE.Box3(); grp.forEach(o => U.union(o.b)); X0 = U.min.x + .42; X1 = U.max.x - .42; Z0 = U.min.z + .42; Z1 = U.max.z - .42;
        for (const t of grp.filter(o => o.k === 'table')) { const cx = (t.b.min.x + t.b.max.x) / 2, cz = (t.b.min.z + t.b.max.z) / 2;   // at least the table plus a wide border, at most a 10 x 13 ft rug, centred on the table
          X0 = Math.min(X0, t.b.min.x - .75); X1 = Math.max(X1, t.b.max.x + .75); Z0 = Math.min(Z0, t.b.min.z - .75); Z1 = Math.max(Z1, t.b.max.z + .75);
          const [mx, mz] = X1 - X0 > Z1 - Z0 ? [3.96, 3.05] : [3.05, 3.96]; if (X1 - X0 > mx) { X0 = Math.max(X0, cx - mx / 2); X1 = X0 + mx; } if (Z1 - Z0 > mz) { Z0 = Math.max(Z0, cz - mz / 2); Z1 = Z0 + mz; } } }
      else continue;
      X0 = Math.max(X0, R.x0 + .3); X1 = Math.min(X1, R.x1 - .3); Z0 = Math.max(Z0, R.z0 + .3); Z1 = Math.min(Z1, R.z1 - .3); if (X1 - X0 < 1.2 || Z1 - Z0 < 1.2) continue;
      const old = rg.o, m0 = old.children[0], n = F.rug(X1 - X0, Z1 - Z0, m0?.userData.rugBase || M.rug, m0?.userData.rugStyle); n.userData.fn = 'rug'; n.position.set((X0 + X1) / 2, 0, (Z0 + Z1) / 2);
      n.traverse(q => { if (q.isMesh) q.receiveShadow = true; }); old.parent.add(n); old.parent.remove(old); const li = looseObjs.indexOf(old); if (li >= 0) looseObjs[li] = n; rg.o = n; rg.b0 = worldBox(n);
    }
  }
  autoLights(def, furnG).forEach(([fn, p, args]) => place(fn, p, 0, args));
  for (const { o, fn, loose } of recs) if (!['rug', 'pendant', 'ringLight', 'ceilLight', 'recessed', 'range', 'post', 'stair', 'railing', 'chandelier'].includes(fn)) {   // soft contact shadow under every piece so nothing floats
    const b = worldBox(o), w = b.max.x - b.min.x, d = b.max.z - b.min.z;
    const pg = new THREE.PlaneGeometry(w * 1.5 + .2, d * 1.5 + .2); pg.rotateX(-Math.PI / 2); pg.translate((b.min.x + b.max.x) / 2, .018, (b.min.z + b.max.z) / 2);    // just above rug tops (.012) so they never fight
    (loose ? blobsL : blobs).push(pg);
  }
  // ambient occlusion along the base of every wall
  for (const w of def.walls) { if (w.h) continue;
    const [x1, y1] = w.a, [x2, y2] = w.b, hor = y1 === y2, t = (w.ext ? .22 : .13) / 2;
    const ops = (w.open || []).filter(o => !['window', 'windowLow', 'windowHigh'].includes(o[2])).map(o => [Math.min(o[0], o[1]), Math.max(o[0], o[1])]).sort((p, q) => p[0] - q[0]);
    let cur = hor ? Math.min(x1, x2) : Math.min(y1, y2); const end = hor ? Math.max(x1, x2) : Math.max(y1, y2), segs = [];
    for (const [s0, e0] of ops) { segs.push([cur, s0]); cur = e0; } segs.push([cur, end]);
    for (const [s0, e0] of segs) { const L = (e0 - s0) * wx(1) + (e0 - s0) * -wx(0); if (L < .1) continue;
      for (const side of [-1, 1]) { const st = new THREE.Mesh(new THREE.PlaneGeometry(L, .32)); st.rotation.x = -Math.PI / 2;
        if (hor) { st.position.set((wx(s0) + wx(e0)) / 2, .011, wz(y1) + side * (t + .16)); if (side < 0) st.rotation.z = Math.PI; }
        else { st.rotation.z = side > 0 ? Math.PI / 2 : -Math.PI / 2; st.position.set(wx(x1) + side * (t + .16), .011, (wz(s0) + wz(e0)) / 2); }
        st.updateMatrix(); strips.push(st.geometry.applyMatrix4(st.matrix)); } } }
  // one draw call each for all contact shadows and all wall-base shading on this floor
  for (const [list, mat, L] of [[blobs, M.aoBlob], [blobsL, M.aoBlob, 1], [strips, M.aoWall]]) if (list.length) { const mm = new THREE.Mesh(mergeGeometries(list), mat); mm.renderOrder = 2; g.userData.floorG.add(mm); if (L) { mm.userData.blob = 1; looseObjs.push(mm); } }
  // small fixture lights: keep the glow, drop the per-lamp light except one per light group (pendants over an island count once)
  { const pls = []; furnG.traverse(c => { if (c.isPointLight && c.userData.base) pls.push(c); }); const kept = [];
    for (const l of pls) { const p = l.getWorldPosition(new THREE.Vector3()); if (l.userData.base < 1 || kept.some(k => k.distanceTo(p) < 1.6)) { l.parent.remove(l); continue; } kept.push(p); } }
  const lights = [];
  const cans = recessSpots(def).flatMap(s => s.pts.map(([x, y]) => new THREE.Vector3(wx(x), def.height - .3, wz(y))));   // the shared can lights move between these (see syncCans)
  // ceiling fixtures (flush mounts, cans, pendants, chandeliers) hang from a ceiling that is only there in the walk-through: from above they hid, their light stays
  const fixtures = []; for (const r of recs) if (/^(ceilLight|recessed|pendant|ringLight|chandelier)$/.test(r.fn)) r.o.userData.fixture = true, r.o.traverse(c => { if (c.isMesh && c.material?.blending !== THREE.AdditiveBlending) { c.visible = false; fixtures.push(c); } });
  for (const r of def.rooms) if (roomSize(r) > 6) { const c = roomCenter(r); const l = new THREE.PointLight(0xffc98a, 3.2, 6.5, 2); l.userData.base = 3.2; l.userData.room = 1; l.position.set(c.x, def.height - .3, c.z); g.add(l); lights.push(l); }
  furnG.traverse(c => { if (c.isPointLight && c.userData.base) lights.push(c); });
  const pickers = def.rooms.map(r => { const p = roomPicker(r); g.add(p); return p; });
  const shell = makeShell(def);
  g.add(shell); g.position.y = def.elev; scene.add(g);
  // a ceiling over the whole floor (open-to-below cut out), shown only while walking through: from above it would hide the rooms
  const cs = new THREE.Shape(def.polygon.map(([x, y]) => new THREE.Vector2(wx(x), -wz(y)))); (def.holes || []).forEach(h => cs.holes.push(new THREE.Path(h.map(([x, y]) => new THREE.Vector2(wx(x), -wz(y))))));
  const cg = new THREE.ShapeGeometry(cs); cg.rotateX(-Math.PI / 2); const ceil = new THREE.Mesh(cg, CEIL_MAT); ceil.position.y = def.height; ceil.visible = false; g.add(ceil);
  floors.push({ def, M, clad: exDef(def).cladding, group: g, furn: furnG, mats: Object.values(M), pickers, shell, lights, ceil, fixtures, cans, opacity: 1 });
}
/* constant light count: every interior point light sits at scene level and is dimmed (never hidden) when its floor or furniture is hidden.
   Hiding a light changes the light count, which makes three.js recompile every shader: the stall people felt when switching floors */
const lightRig = [];
if (TOUCH) floors.forEach(f => { f.lights = f.lights.filter(l => { if (l.userData.room) return true; l.parent?.remove(l); return false; }); });   // phones: room lights only; fixture glows stay
floors.forEach(f => f.lights.forEach(l => { const a = new THREE.Object3D(); a.position.copy(l.position); l.parent.add(a); l.parent.remove(l); scene.add(l); l.userData.lvl = l.intensity; lightRig.push([l, a]); }));
const vis = o => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return true; };
/* the recessed cans' real light: a fixed set of lights (a constant count, so no shader ever recompiles) that follow the view to the cans nearest it,
   fading in and out at the edge of the set so nothing pops; every can keeps its pool of light on the floor. Phones get the pools only */
const canPool = []; for (let i = 0; i < (TOUCH ? 0 : 8); i++) { const l = new THREE.PointLight(0xffd4a3, 0, 4.6, 2); scene.add(l); canPool.push(l); }
const _cv = new THREE.Vector3();
function syncCans() { if (!canPool.length) return; const d = mood.dusk, at = walk.on ? camera.position : controls.target, near = [];
  if (d > .01) for (const f of floors) { if (!vis(f.furn)) continue; const y = f.group.position.y; for (const c of f.cans) { _cv.set(c.x, c.y + y, c.z); near.push([_cv.distanceToSquared(at), c.x, c.y + y, c.z]); } }
  near.sort((p, q) => p[0] - q[0]); const cut = near.length > canPool.length ? Math.sqrt(near[canPool.length][0]) : 1e9;
  canPool.forEach((l, i) => { const n = near[i]; if (!n) { l.intensity = 0; return; } l.position.set(n[1], n[2], n[3]); l.intensity = 1.6 * 1.3 * d * Math.min(1, (cut - Math.sqrt(n[0])) / 1.5); });
}
function syncLights() { for (const [l, a] of lightRig) { a.getWorldPosition(l.position); l.intensity = vis(a) ? l.userData.lvl : 0; } syncCans(); }
function inPoly([px, py], poly) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > py) !== (yj > py) && px < (xj - xi) * (py - yi) / (yj - yi) + xi) c = !c; } return c; }
const byId = id => floors.find(f => f.def.id === id);
const idx = id => floors.findIndex(f => f.def.id === id);
const multi = floors.length > 1;
const centre = new THREE.Box3().setFromObject(floors[0].group).getCenter(new THREE.Vector3());
// inside, the sun's shadow map only needs to cover the house, so tighten it for crisper, cleaner furniture shadows
const hsz = new THREE.Box3().setFromObject(floors[0].group).getSize(new THREE.Vector3()), SH_IN = Math.min(22, Math.hypot(hsz.x, hsz.z) / 2 + 1.5);
key.target.position.set(centre.x, 0, centre.z);

const roofs = new THREE.Group();
const postMats = {}, postMat = c => postMats[c ?? 0] ??= new THREE.MeshStandardMaterial({ color: c ?? 0x1b1c1d, roughness: .8 });
function buildRoofs() {   // roofs and porch framing for the current elevation (rebuilt when the elevation changes)
  for (const c of [...roofs.children]) { roofs.remove(c); c.traverse(o => o.geometry?.dispose()); }
  const RL = roofList();
RL.forEach((r, i) => { const h = mergeByMaterial(hipRoof(X, r.rect, r.base + i * .008, r.pitch, r.oh, { ...r, wallTop: r.wallTop ?? byId(r.floor || PLAN.floors[0].id)?.def.elev + byId(r.floor || PLAN.floors[0].id)?.def.shellTop }));   // 8 mm apart so overlapping roofs of equal pitch never share a plane
h.traverse(c => { if (c.isMesh) c.userData.floor = r.floor; }); roofs.add(h); });
// porch framing: every post outside the walls runs up to a beam under the roof that covers it (gable porches: under the gable face)
{ const S_ = Math.abs(wx(1) - wx(0)), beams = new Set();
  // an elevation can add its own porch posts ({ at: [x, y], color, w, floor }): they run from the ground to the beam
  const elevPosts = f => (elev.posts || []).filter(p => (p.floor || PLAN.floors[0].id) === f.def.id).map(p => ['post', p.at, 0, [-.3], p]);
  for (const f of floors) for (const [fn, [x, y], , args = [], ep] of [...f.def.furniture, ...elevPosts(f)]) { if (fn !== 'post') continue;
    const hits = RL.map((r, i) => [r, i]).filter(([r]) => (r.floor || PLAN.floors[0].id) === f.def.id).filter(([r]) => { const e = r.oh / S_ + 4, [x1, y1, x2, y2] = r.rect; return x >= Math.min(x1, x2) - e && x <= Math.max(x1, x2) + e && y >= Math.min(y1, y2) - e && y <= Math.max(y1, y2) + e; });
    if (!hits.length) continue; let top = Infinity;
    for (const [r, i] of hits) { const [x1, y1, x2, y2] = r.rect, by = r.base + i * .008 + .03 - Math.max(0, r.oh - .22) * .404 - f.def.elev;
      const dE = [['b', Math.abs(y - Math.min(y1, y2))], ['f', Math.abs(y - Math.max(y1, y2))], ['l', Math.abs(x - Math.min(x1, x2))], ['r', Math.abs(x - Math.max(x1, x2))]].sort((p, q) => p[1] - q[1])[0][0];
      const gableHere = r.gable && (dE === 'f' || (r.gable === 'both' && dE === 'b')), bTop = gableHere ? (r.wallTop ?? f.def.shellTop) : by - .2, bH = .26; top = Math.min(top, bTop - bH);
      const key = i + dE; if (beams.has(key)) continue; beams.add(key);
      const along = dE === 'f' || dE === 'b', len = along ? Math.abs(wx(x2) - wx(x1)) : Math.abs(wz(y2) - wz(y1)), g = new THREE.BoxGeometry(along ? len : .2, bH, along ? .2 : len);
      const bm = new THREE.Mesh(g, X.trim); bm.position.set(along ? (wx(x1) + wx(x2)) / 2 : wx(x), bTop - bH / 2, along ? wz(y) : (wz(y1) + wz(y2)) / 2); bm.castShadow = bm.receiveShadow = true; bm.userData.floor = f.def.id; f.shell.add(bm); }
    const h0 = args[0] ?? 2.7; if (top > h0 + .02) { const pw = ep ? ep.w ?? .26 : .22, ex = new THREE.Mesh(new THREE.BoxGeometry(pw, top - h0, pw), ep ? postMat(ep.color) : X.trim); ex.position.set(wx(x), h0 + (top - h0) / 2, wz(y)); ex.castShadow = true; ex.userData.floor = f.def.id; f.shell.add(ex); } } }
}
buildRoofs();
scene.add(roofs);
const site = mergeByMaterial(buildSite(X, PLAN.site, PLAN.floors.filter(f => !f.elev).flatMap(f => [f.polygon, ...(f.outdoor || []).map(o => o.poly)]))); scene.add(site);
// afternoon sun + physically based sky (visible, and baked into reflections for every exterior finish)
const SUN = new THREE.Vector3(-17, 28, 21);
const sky = buildGradientSky(); scene.add(sky);
const skyEnv = skyEnvironment(renderer, SUN, Sky);
Object.values(X).forEach(m => { if (m.isMeshStandardMaterial) { m.envMap = skyEnv; if (m !== X.lit && m !== X.litDim) m.envMapIntensity = [X.brick, X.stone, X.siding, X.siding2].includes(m) ? .12 : .4; } });
/* speed: the outside of the house, the lawn and the grass never need the interior lamps, so their shaders skip the point-light loop entirely
   (on a phone that loop ran for every pixel of lawn and wall on every frame) */
const NOPT = THREE.ShaderChunk.lights_fragment_begin.replace('#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )', '#if 0');
function noPointLights(m) {
  if (!m?.isMeshStandardMaterial || m.userData.nopt) return; m.userData.nopt = 1;
  const prev = m.onBeforeCompile, key = prev.toString();
  m.onBeforeCompile = (sh, r) => { prev.call(m, sh, r); sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_begin>', NOPT); };
  m.customProgramCacheKey = () => key + '|nopt';
}
Object.values(X).forEach(noPointLights); noPointLights(site.userData.grass?.material);
// phones: drop the extra fabric-sheen and clear-coat layers (each doubles the lighting maths per pixel); the look barely changes at phone size
if (TOUCH) floors.forEach(f => f.mats.concat(Object.values(X)).forEach(m => { if (m?.isMeshPhysicalMaterial) { m.sheen = 0; m.clearcoat = 0; } }));
floors.forEach(f => f.mats.forEach(m => { if (m.blending === THREE.AdditiveBlending) { m.userData.glow = 1; m.userData.ob = m.opacity; } }));
X.lit.emissive.set(0xffa451); X.litDim.emissive.set(0xff9a48); X.dlit?.emissive.set(0xffa451);
const envMats = []; { const seen = new Set();
  Object.values(X).forEach(m => { if (m?.isMeshStandardMaterial && !seen.has(m)) { seen.add(m); envMats.push([m, m.envMapIntensity, m === X.lit || m === X.litDim ? .7 : .85]); } });
  floors.forEach(f => f.mats.forEach(m => { if (m?.isMeshStandardMaterial && !seen.has(m)) { seen.add(m); envMats.push([m, m.envMapIntensity, .7]); } }));
  const gm = site.userData.grass?.material; if (gm) envMats.push([gm, gm.envMapIntensity, .85]); }
const lanternGlow = [], porchFix = []; let _lt = null;   // porchFix: lights hung from a porch ceiling, shown only while the roof is on
function lanternTex() { if (_lt) return _lt; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), gr = g.createRadialGradient(64, 56, 2, 64, 64, 64);
  gr.addColorStop(0, '#fff'); gr.addColorStop(.25, '#8a8a8a'); gr.addColorStop(.6, '#262626'); gr.addColorStop(1, '#000'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return (_lt = new THREE.CanvasTexture(c)); }
const contact = contactShadow(X, floors.map(f => f.def.polygon), site.userData.dots || []); scene.add(contact);
const lanternGlass = new THREE.MeshStandardMaterial({ color: 0x2a2724, roughness: .2, emissive: 0xffb46a, emissiveIntensity: 0 }); noPointLights(lanternGlass);
// wall lanterns: back plate, arm, black frame with glass sides and a cap (daytime: unlit, dusk: lit). Optional 4th value: mounting height
/* lanterns the plans don't list: one each side of the front door and one beside every other outside door (back porch, patio, side doors) */
function autoLanterns() {
  const f0 = floors[0].def, S_ = Math.abs(wx(1) - wx(0)), have = (PLAN.lights?.coach || []).map(([x, y]) => [x, y]), out = [];
  for (const w of f0.walls) { if (!w.ext) continue; const hor = w.a[1] === w.b[1], lo = hor ? Math.min(w.a[0], w.b[0]) : Math.min(w.a[1], w.b[1]), hi = hor ? Math.max(w.a[0], w.b[0]) : Math.max(w.a[1], w.b[1]);
    const ops = (w.open || []).map(o => [Math.min(o[0], o[1]), Math.max(o[0], o[1]), o[2]]), free = v => v > lo + .15 / S_ && v < hi - .15 / S_ && !ops.some(([s, e]) => v > s - .12 / S_ && v < e + .12 / S_);
    for (const [s0, e0, k] of ops) { if (!['front', 'slider', 'door'].includes(k)) continue; const g = .32 / S_;
      if (k !== 'front' && ops.some(([s, e, kk]) => kk === 'front' && s < e0 + .35 / S_ && e > s0 - .35 / S_)) continue;   // sidelights belong to the front door
      let a0 = s0, b0 = e0; if (k === 'front') for (let more = 1; more;) { more = 0; for (const [s, e] of ops) if (s < a0 && e > a0 - .35 / S_) { a0 = s; more = 1; } else if (e > b0 && s < b0 + .35 / S_) { b0 = e; more = 1; } }   // lanterns go outside the sidelights
      let spots = (k === 'front' ? [a0 - g, b0 + g] : [e0 + g, s0 - g]).filter(free).slice(0, k === 'front' ? 2 : 1), hy = 1.95;
      let hang = 0; if (!spots.length) { spots = [(s0 + e0) / 2]; hy = { front: 2.4, slider: 2.35, door: 2.1 }[k] + .38; hang = 1; }   // no wall either side: hang a lantern from the porch ceiling in front of the door (or over it, if uncovered)
      for (const v of spots) { const p = hor ? [v, w.a[1]] : [w.a[0], v], tst = hor ? [v, w.a[1] + 6] : [w.a[0] + 6, v], outPos = !inPoly(tst, f0.polygon);
        if (have.some(([x, y]) => Math.hypot(x - p[0], y - p[1]) * S_ < 1.3)) continue; have.push(p);
        out.push([p[0], p[1], hor ? (outPos ? 's' : 'n') : (outPos ? 'e' : 'w'), hy, hang]); } } }
  return out;
}
scene.updateMatrixWorld(true); const groundRay = new THREE.Raycaster(), lanternPoolMat = new THREE.MeshBasicMaterial({ color: 0xffa95c, alphaMap: lanternTex(), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false , toneMapped: false }), lanternPools = [];
for (let [x, y, dir = 's', hy, hang] of [...(PLAN.lights?.coach || []), ...autoLanterns()]) {
  if (hang) { const n = { s: [0, 1], n: [0, -1], e: [1, 0], w: [-1, 0] }[dir]; groundRay.set(new THREE.Vector3(wx(x) + n[0] * 1.1, 5.2, wz(y) + n[1] * 1.1), new THREE.Vector3(0, -1, 0));
    const up = groundRay.intersectObject(roofs, true)[0]; hang = up && up.point.y > 2.7 ? up.point.y - .12 : 0; if (hang) hy = Math.min(hang - .55, 2.55); }
  const L = new THREE.Group(), b = (w, h, d, px, py, pz, mat = X.fixture) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); o.position.set(px, py, pz); o.castShadow = true; L.add(o); };
  if (hang) b(.012, hang - hy - .2, .012, 0, .2 + (hang - hy - .2) / 2, 0); else { b(.1, .2, .02, 0, .05, -.15); b(.03, .03, .1, 0, .12, -.09); }   // chain from the porch ceiling, or plate + arm on the wall
  b(.15, .03, .15, 0, .17, 0); b(.11, .05, .11, 0, .205, 0); b(.15, .025, .15, 0, -.16, 0);   // cap, chimney, base
  for (const [px, pz] of [[-.07, -.07], [.07, -.07], [-.07, .07], [.07, .07]]) b(.012, .31, .012, px, 0, pz);
  b(.13, .3, .13, 0, 0, 0, lanternGlass);
  { const gp = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 2.3), new THREE.MeshBasicMaterial({ color: 0xffb36c, alphaMap: lanternTex(), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false , toneMapped: false }));
    gp.position.set(0, -.8, -.185); gp.visible = false; if (hang) gp.scale.setScalar(0.001); gp.renderOrder = 3; L.add(gp); lanternGlow.push(gp); }   // dusk: warm light washing the wall around the lantern
  L.rotation.y = { s: 0, n: Math.PI, e: Math.PI / 2, w: -Math.PI / 2 }[dir]; const o = { s: [0, .2], n: [0, -.2], e: [.2, 0], w: [-.2, 0] }[dir].map(v => v * (hang ? 5.5 : 1));
  L.position.set(wx(x) + o[0], hy ?? PLAN.lights?.coachY ?? 2.6, wz(y) + o[1]); scene.add(L); if (hang) porchFix.push(L);
  { const n = { s: [0, 1], n: [0, -1], e: [1, 0], w: [-1, 0] }[dir], gx = L.position.x + n[0] * (hang ? .1 : .8), gz = L.position.z + n[1] * (hang ? .1 : .8);   // the pool of light it throws on the porch, walk or drive below
    groundRay.set(new THREE.Vector3(gx, L.position.y - .45, gz), new THREE.Vector3(0, -1, 0)); const gr = site.userData.grass, gRay = gr?.raycast; if (gr) gr.raycast = () => {};
    const hit = groundRay.intersectObjects([floors[0].group, site], true).find(h => h.face && h.object.visible && Math.abs(h.face.normal.y) > .5); if (gr) gr.raycast = gRay;
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(3, 3), lanternPoolMat); pl.rotation.x = -Math.PI / 2; pl.position.set(gx, (hit ? hit.point.y : -.29) + .015, gz); pl.renderOrder = 3; pl.visible = false; scene.add(pl); lanternPools.push(pl); } }
// covered porches and patios: a ceiling light under the porch roof, throwing a pool of light on the porch floor at dusk
for (const r of floors[0].def.rooms) { const [x1, y1, x2, y2] = r.rect, cx = (x1 + x2) / 2, cy = (y1 + y2) / 2; if (inPoly([cx, cy], floors[0].def.polygon) || !/porch|patio|deck|lanai/i.test(r.id + ' ' + r.n)) continue;
  const rf = roofList().find(q => (q.floor || PLAN.floors[0].id) === floors[0].def.id && cx >= Math.min(q.rect[0], q.rect[2]) && cx <= Math.max(q.rect[0], q.rect[2]) && cy >= Math.min(q.rect[1], q.rect[3]) && cy <= Math.max(q.rect[1], q.rect[3])); if (!rf) continue;
  const X0 = wx(cx), Z0 = wz(cy), top = (rf.wallTop ?? rf.base) - .04, L = new THREE.Group();
  const dm = new THREE.Mesh(new THREE.SphereGeometry(.17, 20, 10), lanternGlass); dm.scale.y = .4; const rim = new THREE.Mesh(new THREE.CylinderGeometry(.18, .18, .03, 20), X.fixture); rim.position.y = .03; L.add(dm, rim); L.position.set(X0, top - .06, Z0); scene.add(L); porchFix.push(L);
  groundRay.set(new THREE.Vector3(X0, top - .3, Z0), new THREE.Vector3(0, -1, 0)); const gr = site.userData.grass, gRay = gr?.raycast; if (gr) gr.raycast = () => {};
  const hit = groundRay.intersectObjects([floors[0].group, site], true).find(h => h.face && Math.abs(h.face.normal.y) > .5 && h.point.y < .3); if (gr) gr.raycast = gRay;
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(5, 5), lanternPoolMat); pl.rotation.x = -Math.PI / 2; pl.position.set(X0, (hit ? hit.point.y : 0) + .015, Z0); pl.renderOrder = 3; pl.visible = false; scene.add(pl); lanternPools.push(pl); }
/* ---------------- dusk lighting outside: window light on the ground, landscape uplights in the beds ---------------- */
const duskFx = [];
const gradTex = draw => { const c = document.createElement('canvas'); c.width = c.height = 128; draw(c.getContext('2d')); return new THREE.CanvasTexture(c); };
const glowMat = (tex, color) => new THREE.MeshBasicMaterial({ color, alphaMap: tex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
const spillMat = glowMat(gradTex(g => { const gr = g.createRadialGradient(64, 0, 4, 64, 0, 128); gr.addColorStop(0, '#fff'); gr.addColorStop(.3, '#888'); gr.addColorStop(.7, '#1c1c1c'); gr.addColorStop(1, '#000'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }), 0xffb067);
const washMat = glowMat(gradTex(g => { g.translate(64, 128); g.scale(.5, 1); const gr = g.createRadialGradient(0, 0, 2, 0, 0, 128); gr.addColorStop(0, '#fff'); gr.addColorStop(.35, '#7a7a7a'); gr.addColorStop(.75, '#151515'); gr.addColorStop(1, '#000'); g.fillStyle = gr; g.fillRect(-128, -128, 256, 256); }), 0xffc58a);
{ const ground = floors.find(f => !f.def.elev); ground.group.updateMatrixWorld(true);
  // warm light falling out of every ground-floor window and glazed door onto the lawn, walk and porch
  for (const sp of ground.shell.userData.spots) {
    const a = sp.seg.localToWorld(new THREE.Vector3(sp.x, 0, sp.z)), n = sp.seg.localToWorld(new THREE.Vector3(sp.x, 0, sp.z + sp.out)).sub(a).setY(0).normalize();
    const w = sp.w * 1.5 + .4, dp = sp.low ? 2.4 : 1.5, h = new THREE.Group(); h.position.set(a.x + n.x * dp / 2, -.255, a.z + n.z * dp / 2); h.rotation.y = Math.atan2(n.x, n.z);
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(w, dp), spillMat); pl.rotation.x = -Math.PI / 2; pl.renderOrder = 2; h.add(pl); h.visible = false; scene.add(h); duskFx.push(h); }
  // landscape uplights: a small fixture every ~2.4 m along each bed that sits against the house, washing the wall above it
  const def = ground.def, ext = def.walls.filter(w => w.ext), S_ = Math.abs(wx(1) - wx(0));
  for (const [x1, y1, x2, y2] of PLAN.site?.beds || []) {
    const hor = Math.abs(x2 - x1) >= Math.abs(y2 - y1), lo = hor ? Math.min(y1, y2) : Math.min(x1, x2), hi = hor ? Math.max(y1, y2) : Math.max(x1, x2), c = hor ? (x1 + x2) / 2 : (y1 + y2) / 2;
    const side = inPoly(hor ? [c, lo - 4] : [lo - 4, c], def.polygon) ? -1 : inPoly(hor ? [c, hi + 4] : [hi + 4, c], def.polygon) ? 1 : 0; if (!side) continue;
    const edge = side < 0 ? lo : hi, out = -side;   // the wall is on the bed's house side; light faces away from it
    const a0 = hor ? Math.min(x1, x2) : Math.min(y1, y2), a1 = hor ? Math.max(x1, x2) : Math.max(y1, y2), L = (a1 - a0) * S_, n = Math.max(1, Math.round(L / 2.4));
    for (let i = 0; i < n; i++) { const along = a0 + (a1 - a0) * (i + .5) / n;
      const wall = ext.filter(w => hor ? w.a[1] === w.b[1] && along >= Math.min(w.a[0], w.b[0]) && along <= Math.max(w.a[0], w.b[0]) : w.a[0] === w.b[0] && along >= Math.min(w.a[1], w.b[1]) && along <= Math.max(w.a[1], w.b[1]))
        .map(w => [w, Math.abs((hor ? w.a[1] : w.a[0]) - edge)]).sort((p, q) => p[1] - q[1])[0];
      if (!wall || wall[1] > 40) continue;
      const wl = hor ? wall[0].a[1] : wall[0].a[0], face = (hor ? wz(wl) : wx(wl)) + out * .19;
      const px = hor ? wx(along) : face, pz = hor ? face : wz(along), nx = hor ? 0 : out, nz = hor ? out : 0;
      const wash = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 3.1), washMat); wash.position.set(px, -.3 + 1.55, pz); wash.rotation.y = Math.atan2(nx, nz); wash.renderOrder = 3; wash.visible = false; scene.add(wash); duskFx.push(wash);
      const fx = new THREE.Group(); fx.position.set(px + nx * .32, -.3, pz + nz * .32);
      const body = new THREE.Mesh(new THREE.CylinderGeometry(.045, .05, .14, 10), X.fixture), lens = new THREE.Mesh(new THREE.CylinderGeometry(.038, .038, .012, 10), lanternGlass);
      body.position.y = .07; lens.position.y = .145; fx.add(body, lens);
      scene.add(fx); } } }
const fadeMats = [X.lawn, X.drive, X.mulch, X.shrub, X.shrub2, X.bark];
const roofMats = [X.shingle, X.trim, X.soffit];
roofMats.forEach(m => { m.transparent = true; });

/* ---------------- post ---------------- */
let composer = null, bloom = null, outline = null, aoPass = null;
// N8AO: soft, stable ambient occlusion in corners, under cabinets and where furniture meets walls (loaded lazily; the page works without it)
const N8 = await N8P;
function setupPost(w, h) {
  try {
    const rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 2 });
    composer = new EffectComposer(renderer, rt);
    if (N8) { aoPass = new N8.N8AOPass(scene, camera, w, h); Object.assign(aoPass.configuration, { aoRadius: .65, distanceFalloff: .4, intensity: 3, aoSamples: 8, denoiseSamples: 4, denoiseRadius: 8, halfRes: true, depthAwareUpsampling: true, gammaCorrection: false, color: new THREE.Color(0x14110d) }); aoPass.setQualityMode?.('Performance'); composer.addPass(aoPass); }
    else composer.addPass(new RenderPass(scene, camera));
    bloom = new UnrealBloomPass(new THREE.Vector2(w, h), .12, .3, 1.1); composer.addPass(bloom);
    // no outline pass: it re-rendered the whole house for the hover edge (~20 ms a frame on a laptop GPU); the warm glow marks the floor instead
    composer.addPass(new OutputPass());
  } catch (e) { composer = null; }
}
const ui = { offset: 0 };
function applyOffset() {
  const w = stage.clientWidth, h = stage.clientHeight;
  // exterior: level camera + vertical lens shift keeps verticals plumb, like an architectural photo
  camera.setViewOffset(w, h, narrow() ? 0 : Math.round(lerp(-.04 * w, Math.min(210, w * .16), ui.offset)), Math.round(h * lerp(PLAN.exterior.shift ?? .16, narrow() ? .03 : 0, ui.offset)), w, h);
  camera.updateProjectionMatrix();
}
let lastWH = '';
function resize() {
  const w = stage.clientWidth, h = stage.clientHeight; const key_ = w + 'x' + h + '@' + renderer.getPixelRatio(); if (key_ === lastWH) return; lastWH = key_;   // phones fire resize while scrolling; skip when nothing changed
  renderer.setSize(w, h, false); camera.aspect = w / h; applyOffset();
  if (!composer && !narrow() && !LITE) setupPost(w * renderer.getPixelRatio(), h * renderer.getPixelRatio());
  composer?.setSize(w, h);
}
new ResizeObserver(resize).observe(stage); resize();

/* ---------------- mood: 1 = daytime exterior, 0 = dollhouse ---------------- */
const mood = { ext: 1, roof: 1, dusk: 0 }; floors.forEach(f => { mood[f.def.id] = 1; });
const C = a => new THREE.Color(a);
const EXT = { hs: C(0xcfe0ff), hg: C(0x5e5b55), hi: .62, kc: C(0xfff2e2), ki: 3.6, fi: .12, exp: .82 };   // near-neutral daylight, like the builder's photos and renders: a warm sun turned white brick cream and charcoal shingles brown
const INT = { hs: C(0xfff1dd), hg: C(0x2a241d), hi: .25, kc: C(0xffe8cc), ki: 3.4, fi: .38, exp: 1.05 };
// dusk: the sun has just set. Cool violet sky light, a faint pink glow from the horizon, and the house lamps become the main light inside
const EXTD = { hs: C(0x8482c4), hg: C(0x352a3c), hi: .85, kc: C(0xff8f86), ki: .55, fi: .12, exp: 1.08 };
const INTD = { hs: C(0x6f6f9c), hg: C(0x1c1a22), hi: .1, kc: C(0xff9a8a), ki: .3, fi: .05, exp: 1.2 };
const FOG_DAY = C(0xcbd8e6), FOG_DUSK = C(0x6b5a80), _c1 = new THREE.Color(), _c2 = new THREE.Color();
const mixC = (a, b, ad, bd, t, d) => _c1.copy(a).lerp(b, t).lerp(_c2.copy(ad).lerp(bd, t), d);
function applyMood() {
  const t = mood.ext;
  const d = mood.dusk, L = (k) => lerp(lerp(INT[k], EXT[k], t), lerp(INTD[k], EXTD[k], t), d);
  hemi.color.copy(mixC(INT.hs, EXT.hs, INTD.hs, EXTD.hs, t, d)); hemi.groundColor.copy(mixC(INT.hg, EXT.hg, INTD.hg, EXTD.hg, t, d)); hemi.intensity = L('hi');
  key.color.copy(mixC(INT.kc, EXT.kc, INTD.kc, EXTD.kc, t, d)); key.intensity = L('ki');
  key.position.set(lerp(lerp(-14, SUN.x, t), -34, d), lerp(lerp(26, SUN.y, t), 9, d), lerp(lerp(16, SUN.z, t), 14, d));   // dusk: the last light comes in low from the west
  fill.intensity = L('fi'); fill.position.set(lerp(16, 10, t), lerp(10, 8, t), lerp(-12, 24, t));
  renderer.toneMappingExposure = L('exp');
  scene.fog.color.copy(FOG_DAY).lerp(FOG_DUSK, d); sky.material.uniforms.dusk.value = d;
  // dusk: windows turn see-through onto the lit rooms (with a faint warm sheen), lanterns and bed lights come on, window light spills outside
  X.lit.transparent = X.litDim.transparent = true; X.lit.opacity = lerp(.5, .26, d); X.litDim.opacity = lerp(.56, .34, d);   /* see-through day and dusk (Matt): a light tint and the sky reflection by day */
  X.lit.emissiveIntensity = .3 * d; X.litDim.emissiveIntensity = .2 * d; if (X.dlit) X.dlit.emissiveIntensity = .85 * d;   /* front-door lites glow rather than go clear */ lanternGlass.emissiveIntensity = 4 * d;
  { const de = d * t; duskFx.forEach(o => { o.visible = de > .01; }); spillMat.opacity = .45 * de; washMat.opacity = .5 * de; }
  envMats.forEach(([m, e, k]) => { m.envMapIntensity = e * (1 - k * d); });   // daytime sky and room reflections fade with the light
  lanternGlow.forEach(g => { g.material.opacity = .7 * d; g.visible = d > .01; }); lanternPoolMat.opacity = .6 * d; lanternPools.forEach(p => { p.visible = d > .01; });
  const se = lerp(SH_IN, 22, t), sc = key.shadow.camera; if (Math.abs(sc.right - se) > .01) { Object.assign(sc, { left: -se, right: se, top: se, bottom: -se }); sc.updateProjectionMatrix(); }
  if (bloom) { bloom.strength = lerp(lerp(.12, 0, t), lerp(.2, .14, t), mood.dusk); bloom.enabled = bloom.strength > .002; }
  // the sky, lawn, drive and beds stay exactly as they are outside (Matt: no backdrop change going inside); only the 3D grass blades fade, to keep the inside light
  { const gr = site.userData.grass; if (gr && !gr.userData.off) { const gm = gr.material; gr.visible = t > .5; gm.opacity = Math.min(1, (t - .5) / .4); gm.transparent = t < .999; gm.depthWrite = t > .9; } }   // the 400k-blade lawn fades out early in the reveal instead of riding along
  floors.forEach(f => { f.lights.forEach(l => { l.userData.lvl = (l.userData.base ?? 4.5) * (l.userData.dusk ? 1.3 * d : lerp(1 - t * .85, 1.3, d)); }); glowOp(f); f.M.lampShade.emissiveIntensity = 1.9 * d; f.M.ceilDome.emissiveIntensity = 2.2 * d; const s = mood[f.def.id];
    f.furn.visible = true;   // windows are see-through day and night, so the rooms always show through them
    f.shell.scale.y = Math.max(.001, s); f.shell.visible = s > .01; });
  roofs.position.y = (1 - mood.roof) * 9; roofs.visible = mood.roof > .01; porchFix.forEach(o => { o.visible = mood.roof > .5; });
  roofMats.forEach(m => { m.opacity = mood.roof; m.depthWrite = mood.roof > .6; });
}
applyMood();

/* ---------------- camera ---------------- */
const state = { view: floors[0].def.id, room: -1, inside: false, tour: null, busy: false };
const side = { v: 'front' };
const sph = (t, r, polar, az) => new THREE.Vector3(t.x + r * Math.sin(polar) * Math.sin(az), t.y + r * Math.cos(polar), t.z + r * Math.sin(polar) * Math.cos(az));
function fly(pos, tgt, dur = 1.6, ease = 'power3.inOut') {
  gs.killTweensOf(camera.position); gs.killTweensOf(controls.target);
  if (reduce) { camera.position.copy(pos); controls.target.copy(tgt); return; }
  gs.to(camera.position, { x: pos.x, y: pos.y, z: pos.z, duration: dur, ease }); gs.to(controls.target, { x: tgt.x, y: tgt.y, z: tgt.z, duration: dur, ease });
}
function floorTarget(id) { const f = byId(id); const t = centre.clone(); t.y = f.def.elev + (f.def.elev > 0 ? .3 : 0); return t; }
function overviewPose(id) {
  const t = id === 'both' ? centre.clone().setY(2.5 * floors.length) : floorTarget(id);
  const r = narrow() ? 62 : (id === 'both' ? 46 : 38);
  return [sph(t, r, id === 'both' ? .95 : .74, .62), t];
}
function exteriorPose() { const E = PLAN.exterior; const t = new THREE.Vector3(wx(E.target[0]), E.height, wz(E.target[1])); return [sph(t, narrow() ? E.distance * 1.8 : E.distance, Math.PI / 2, side.v === 'back' ? Math.PI : 0), t]; }
const currentAz = () => { const d = camera.position.clone().sub(controls.target); return Math.atan2(d.x, d.z); };
function exteriorControls(on) {
  controls.autoRotate = false; const back = side.v === 'back';
  controls.minPolarAngle = on ? 1.1 : .08; controls.maxPolarAngle = on ? Math.PI / 2 : 1.48;
  controls.minAzimuthAngle = on ? (back ? Math.PI - 1 : -1) : -Infinity; controls.maxAzimuthAngle = on ? (back ? -Math.PI + 1 : 1) : Infinity;
  controls.minDistance = on ? 13 : 2.5; controls.maxDistance = on ? 60 : 70; controls.enablePan = !on;
}
function setFloorOpacity(f, o) {
  f.opacity = o;
  for (const m of f.mats) { const u = m.userData; if (u.glow) continue; if (u.base === undefined) { u.base = m.opacity; u.tr = m.transparent; u.dw = m.depthWrite; } m.opacity = u.base * o; m.transparent = u.tr || o < .999; m.depthWrite = u.dw && o > .6; }
  f.group.visible = o > .01; glowOp(f);
}
// lamp glows (additive planes) brighten at dusk and fade with their floor
function glowOp(f) { for (const m of f.mats) { const u = m.userData; if (!u.glow) continue; m.opacity = u.ob * f.opacity * (u.dusk ? mood.dusk : 1 + .7 * mood.dusk); m.visible = m.opacity > .003; } }   // dusk-only pools (new lamps, ceiling fixtures) are skipped entirely by day
/* floors above the one in view lift away; 'both' pulls every floor apart; 'house' puts them back */
function stack(view, dur = 1.3) {
  if (reduce) dur = 0; const vi = idx(view);
  floors.forEach((f, i) => {
    let y = f.def.elev, o = 1;
    if (view === 'both') y += i * 4.6; else if (view !== 'house' && i > vi) { y += 7; o = 0; }
    gs.to(f.group.position, { y, duration: dur, ease: 'power3.inOut' });
    const t = { v: f.opacity }; gs.to(t, { v: o, duration: dur * .8, ease: 'power2.inOut', onUpdate: () => setFloorOpacity(f, t.v) });
  });
}

/* ---------------- the reveal ---------------- */
function enter(view) {
  if (state.busy) return; state.busy = true; stopIdle(); hoverFloor(null);
  stage.classList.add('is-in'); coach(null); exteriorControls(false); controls.enabled = false;
  const d = reduce ? 0 : 1;
  const tl = gs.timeline({ onUpdate: applyMood, onComplete: () => { state.busy = false; controls.enabled = true; stage.classList.add('grab'); onInside(); } });
  tl.to(mood, { roof: 0, duration: 1.1 * d, ease: 'power2.in' }, 0);
  [...floors].reverse().forEach((f, k) => tl.to(mood, { [f.def.id]: 0, duration: 1.05 * d, ease: 'power3.inOut' }, (.45 + k * .3) * d));
  tl.to(mood, { ext: 0, duration: 1.6 * d, ease: 'power2.inOut' }, .6 * d)
    .to(ui, { offset: 1, duration: 1.4 * d, ease: 'power2.inOut', onUpdate: applyOffset }, .5 * d);
  setTimeout(() => stack(view, 1.3), 500 * d);
  const [pos, tgt] = overviewPose(view); setTimeout(() => fly(pos, tgt, 2.2, 'power3.inOut'), 300 * d);
  state.inside = true; setView(view, true);
}
function leave() {
  if (walk.on) endWalk(true);
  if (state.busy) return; state.busy = true; stopTour(); hidePhoto(); closeRoomQuiet();
  stage.classList.remove('is-in', 'grab'); stage.classList.add('hold'); coach(null); controls.enabled = false;
  const d = reduce ? 0 : 1; stack('house', 1.2);
  const tl = gs.timeline({ onUpdate: applyMood, onComplete: () => { state.busy = false; controls.enabled = true; exteriorControls(true); state.inside = false; stage.classList.remove('hold'); startIdle(); } });
  tl.to(ui, { offset: 0, duration: 1 * d, onUpdate: applyOffset }, 0).to(mood, { ext: 1, duration: 1.6 * d, ease: 'power2.inOut' }, 0);
  floors.forEach((f, k) => tl.to(mood, { [f.def.id]: 1, duration: 1.05 * d, ease: 'power3.out' }, (.5 + k * .4) * d));
  tl.to(mood, { roof: 1, duration: 1.0 * d, ease: 'power3.out' }, (.9 + floors.length * .4) * d);
  const [pos, tgt] = exteriorPose(); fly(pos, tgt, 2.2);
  dotsEl.innerHTML = ''; dotEls = [];
}

/* ---------------- plan panel, room pins, floors ---------------- */
const dotsEl = $('dots'), dossier = $('dossier'), panel = $('panel');
let dotEls = [];
const activeFloor = () => state.view === 'both' ? null : byId(state.view);
const ICON = {
  prev: '<svg class="i" viewBox="0 0 20 20"><path d="M12 5 7 10l5 5"/></svg>', next: '<svg class="i" viewBox="0 0 20 20"><path d="m8 5 5 5-5 5"/></svg>',
  play: '<svg class="i" viewBox="0 0 20 20"><path d="M7 5.2v9.6L15 10z"/></svg>', pause: '<svg class="i" viewBox="0 0 20 20"><path d="M7.5 5v10M12.5 5v10"/></svg>',
  back: '<svg class="i" viewBox="0 0 20 20"><path d="M4 7h12M4 13h12" opacity=".0"/><path d="M8.5 6 4.5 10l4 4M4.5 10h11"/></svg>',
  full: '<svg class="i" viewBox="0 0 20 20" style="width:15px;height:15px"><path d="M4 8V4h4M16 8V4h-4M4 12v4h4M16 12v4h-4"/></svg>',
  walk: '<svg class="i" viewBox="0 0 20 20"><circle cx="11" cy="3.6" r="1.6"/><path d="m8.2 18 1.6-5.2 2.4 2.2V18M7 9.6l2.4-3h2.8l2.2 3.6 2 .6M9.4 6.6 8.6 11l3.2 1.8"/></svg>',
  exit: '<svg class="i" viewBox="0 0 20 20"><path d="M12 4h3.5v12H12M8.5 6.5 5 10l3.5 3.5M5 10h8"/></svg>'
};
$('levels').innerHTML = multi ? [...floors].reverse().map(f => '<button type="button" data-v="' + f.def.id + '">' + f.def.facade.short + '</button>').join('') + '<button type="button" data-v="both">Both</button>' : '';
if (!multi) { $('levels').hidden = true; $('sheetTitle').textContent = 'Floor plan'; }
$('mapHelp').textContent = TAP + ' any room on the plan to step inside it';
// the blueprint: same walls as the model, every room a button
const plan = planSheet(PLAN, { floors: [floors[0].def.id], interactive: true, label: narrow() ? 10 : 11,
  onPick: (fid, i) => { if (state.busy) return; stopTour(); if (narrow()) openPanel(false); const f = byId(fid); if (state.room === fid + ':' + i) { closeRoom(); return; } openRoom(f, i); },
  onHover: (fid, i, on) => highlight(byId(fid), i, on, 'plan') });
$('map').append(plan.el);
function buildDots() {
  dotsEl.innerHTML = ''; dotEls = [];
  for (const f of (state.view === 'both' ? floors : [activeFloor()])) f.def.rooms.forEach((r, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'dot'; b.setAttribute('aria-label', r.n);
    b.innerHTML = '<span class="lbl">' + r.n + '</span><span class="no"></span>';
    b.onclick = e => { e.stopPropagation(); stopTour(); openRoom(f, i); };
    b.onmouseenter = () => highlight(f, i, true); b.onmouseleave = () => highlight(f, i, false);
    dotsEl.appendChild(b); dotEls.push({ b, f, i, p: roomCenter(r) });
  });
}
function highlight(f, i, on, src) {
  if (!f || !f.pickers[i]) return;
  gs.to(f.pickers[i].material, { opacity: on ? .2 : (state.room === f.def.id + ':' + i ? .16 : 0), duration: .25 });
  dotEls.find(d => d.f === f && d.i === i)?.b.classList.toggle('hot', on);
  if (src !== 'plan') plan.setHover(f.def.id, i, on);
}
const NOTE = '<p class="note more">An illustrated model built from the plan drawings to help you picture the layout. Room sizes, walls and finishes are close but not exact; the official floor plan is the final word.</p>';
const statsHTML = st => '<dl class="stats more">' + st.map(s => '<div><dd>' + s[0] + '</dd><dt>' + s[1] + '</dt></div>').join('') + '</dl>';
const moreB = label => '<button class="pb mob" type="button" data-more>' + label + '</button>';
function wireCard() { dossier.querySelectorAll('[data-more]').forEach(b => b.onclick = () => openPanel(true)); dossier.scrollTop = 0; }
function openPanel(on) { panel.classList.toggle('open', on); $('grip').setAttribute('aria-expanded', String(on)); $('mapT').setAttribute('aria-expanded', String(on)); $('mapT').querySelector('span').textContent = on ? 'Hide' : 'Plan'; $('grip').setAttribute('aria-label', on ? 'Show less' : 'Show more'); requestAnimationFrame(() => plan.fit()); }
$('grip').onclick = $('mapT').onclick = () => openPanel(!panel.classList.contains('open'));
function sheetFor(v) {
  plan.show(v === 'both' ? null : [v]); plan.setActive(null);
  const n = (v === 'both' ? floors : [byId(v)]).reduce((a, f) => a + f.def.rooms.length, 0);
  $('roomCount').textContent = n + ' rooms';
}
function floorCard() {
  const v = state.view, c = v === 'both' ? PLAN.both : byId(v).def.copy;
  const title = v === 'both' ? 'The whole house' : multi ? byId(v).def.label : PLAN.name;
  dossier.innerHTML = '<p class="from">' + c.gold + '</p><h2>' + title + '</h2>' + statsHTML(c.stats) + '<p class="desc more">' + c.desc + '</p>' +
    '<div class="row"><button class="pb dark" type="button" id="tourGo">' + ICON.play + (v === 'both' ? 'Tour the main floor' : 'Take the tour') + '</button>' + moreB('About this floor') + '</div>' + NOTE;
  $('tourGo').onclick = () => startTour(); wireCard();
}
function roomCard(f, i) {
  const r = f.def.rooms[i], list = f.def.rooms, n = list.length, P_ = list[(i - 1 + n) % n], N_ = list[(i + 1) % n];
  dossier.innerHTML = (r.p ? '<button class="rph more" type="button" id="photoB" aria-label="See the finished ' + esc(r.n.toLowerCase()) + ' full screen"><img src="' + r.p + '" alt="' + esc(r.c || r.n) + '" decoding="async" onload="this.classList.add(\'in\')"><span>' + ICON.full + 'See it finished</span></button>' : '') +
    '<div class="rhead"><div><p class="from">' + (multi ? f.def.label : PLAN.name) + ', ' + (i + 1) + ' of ' + n + '</p><h2>' + r.n + '</h2></div>' +
    '<div class="steps"><button type="button" id="prevB" aria-label="Previous room: ' + esc(P_.n) + '" title="' + esc(P_.n) + '">' + ICON.prev + '</button><button type="button" id="nextB" aria-label="Next room: ' + esc(N_.n) + '" title="' + esc(N_.n) + '">' + ICON.next + '</button></div></div>' +
    (state.tour ? '<div class="prog" style="--t:' + TOUR_MS / 1000 + 's"><i></i></div>' : '') + '<p class="desc more">' + r.d + '</p>' +
    '<div class="row">' + (walk.on ? '<button class="pb" type="button" id="backB">' + ICON.exit + 'Leave the walk-through</button>' : '<button class="pb dark" type="button" id="walkIn">' + ICON.walk + 'Walk in</button><button class="pb more" type="button" id="backB">' + ICON.back + 'Back to ' + (state.view === 'both' ? 'the whole house' : multi ? f.def.label.toLowerCase() : 'the plan') + '</button>') + moreB(r.p ? 'Photo and details' : 'Details') + '</div>' + NOTE;
  $('prevB').onclick = () => { stopTour(); openRoom(f, (i - 1 + n) % n); };
  $('nextB').onclick = () => { stopTour(); openRoom(f, (i + 1) % n); };
  $('backB').onclick = () => { stopTour(); closeRoom(); };
  if (r.p) $('photoB').onclick = () => showPhoto(f, r);
  if ($('walkIn')) $('walkIn').onclick = () => startWalk(f, i);
  wireCard();
}
function setView(v, fromEnter) {
  if (walk.on) endWalk(true);
  state.view = v; state.room = -1; openPanel(false);
  $('levels').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v));
  if (!fromEnter) { stack(v); const [p, t] = overviewPose(v); fly(p, t, 1.6); }
  floors.forEach(f => f.pickers.forEach(p => { p.material.opacity = 0; }));
  sheetFor(v); buildDots(); floorCard();
}
$('levels').querySelectorAll('button').forEach(b => b.onclick = () => { if (state.busy) return; stopTour(); if (b.dataset.v !== state.view || state.room !== -1) setView(b.dataset.v); });
$('resetB').onclick = () => { stopTour(); setView(state.view); };
// Furnished / Empty: hide loose furniture to show the bare rooms; built-ins stay
let furnished = true;
const setFurnished = on => { furnished = on;
  // furniture floats down into place, or lifts and shrinks away, a few pieces at a time instead of popping
  const n = looseObjs.length, D = .55, spread = Math.min(.7, n * .012);
  looseObjs.forEach((o, i) => {
    const u = o.userData; if (u.y0 === undefined) { u.y0 = o.position.y; u.s0 = o.scale.clone(); }
    gs.killTweensOf(o.position); gs.killTweensOf(o.scale);
    if (u.blob) { gs.killTweensOf(o); if (on) o.visible = true; else gs.delayedCall(spread + D * .6, () => { if (!furnished) { o.visible = false; wake(200); } }); return; }   // contact shadows just appear and go
    const delay = (i * 7 % n) / n * spread;   // scattered order, so the room fills in rather than sweeping
    if (on) {
      o.visible = true; o.position.y = u.y0 + .9; o.scale.copy(u.s0).multiplyScalar(.001);
      gs.to(o.position, { y: u.y0, duration: D, delay, ease: 'back.out(1.4)' });
      gs.to(o.scale, { x: u.s0.x, y: u.s0.y, z: u.s0.z, duration: D * .8, delay, ease: 'power2.out' });
    } else {
      gs.to(o.position, { y: u.y0 + .9, duration: D * .8, delay, ease: 'power2.in' });
      gs.to(o.scale, { x: u.s0.x * .001, y: u.s0.y * .001, z: u.s0.z * .001, duration: D * .8, delay, ease: 'power2.in', onComplete: () => { o.visible = false; o.position.y = u.y0; o.scale.copy(u.s0); wake(200); } });
    }
  });
  wake((spread + D) * 1000 + 900);
  $('furnB').setAttribute('aria-checked', String(on)); wake(); };
$('furnB').onclick = () => setFurnished(!furnished);
// day / dusk: the sky sets to a pink-violet dusk, windows glow, and inside the house's own lamps become the main light
function setDusk(on) {
  gs.to(mood, { dusk: on ? 1 : 0, duration: reduce ? 0 : 1.8, ease: 'power2.inOut', onUpdate: () => { applyMood(); todR.value = Math.round(mood.dusk * 100); }, overwrite: 'auto' }); wake(2200);
}
// the time-of-day slider: drag the sun down and the house goes to dusk, windows lit
const todR = $('todR');
todR.addEventListener('input', () => { gs.killTweensOf(mood, 'dusk'); mood.dusk = todR.value / 100; applyMood(); wake(900); });
$('dayB').onclick = () => setDusk(false); $('duskB').onclick = () => setDusk(true);
// exterior elevation picker (only for plans the book shows in more than one look)
function swapMat(a, b) {   // give an existing material another finish, keeping its lighting hooks, glow and fade state
  const k = { env: a.envMap, ei: a.envMapIntensity, em: a.emissive.clone(), eI: a.emissiveIntensity, ob: a.onBeforeCompile, ck: a.customProgramCacheKey, ud: a.userData, tr: a.transparent, op: a.opacity, dw: a.depthWrite, side: a.side };
  a.copy(b); Object.assign(a, { envMap: k.env, envMapIntensity: k.ei, emissiveIntensity: k.eI, onBeforeCompile: k.ob, customProgramCacheKey: k.ck, userData: k.ud, transparent: k.tr, opacity: k.op, depthWrite: k.dw, side: k.side });
  a.emissive.copy(k.em); a.needsUpdate = true;
}
function setElevation(id) {
  const e = ELEVS.find(x => x.id === id); if (!e || e === elev) return; elev = e;
  document.querySelectorAll('#elev button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.e === id)));
  try { const u = new URL(location.href); u.searchParams.set('elev', id); history.replaceState(null, '', u); } catch (er) {}
  canvas.style.transition = 'opacity .2s ease'; canvas.style.opacity = '.1';
  setTimeout(() => {
    const nX = exteriorMaterials({ ...elevStyle(e), facadeOnly: true });
    for (const k of Object.keys(nX)) if (X[k] && k !== 'lit' && k !== 'litDim') swapMat(X[k], nX[k]);
    X._style = elevStyle(e);
    floors.forEach(f => { f.group.remove(f.shell); f.shell.traverse(o => o.geometry?.dispose()); f.shell = makeShell(f.def); f.group.add(f.shell); f.clad = exDef(f.def).cladding; });
    buildRoofs(); applyMood(); glowFloor(0); wake(1500);
    setTimeout(() => { canvas.style.transition = 'opacity .5s ease'; canvas.style.opacity = '1'; }, 140);
  }, 220);
}
if (ELEVS.length > 1) { const box = $('elev'); box.hidden = false; $('elevSep').hidden = false;
  box.innerHTML = '<span>Exterior</span>' + ELEVS.map(e => '<button type="button" data-e="' + e.id + '" aria-pressed="' + (e === elev) + '" aria-label="' + esc(e.name) + '" title="' + esc(e.name) + '"><img src="' + e.img + '" alt="" decoding="async"><b>' + e.id + '</b></button>').join('');
  box.querySelectorAll('button').forEach(b => b.onclick = () => setElevation(b.dataset.e)); }
$('facadeB').onclick = leave;

function openRoom(f, i, overhead) {   // picking a room steps into it at eye height; only the tour keeps the view from above
  if (walk.on && f === walk.f) { walkToRoom(f, i); return; }
  if (state.view !== 'both' && f.def.id !== state.view) return;
  if (!overhead) { startWalk(f, i, true); return; }
  state.room = f.def.id + ':' + i; plan.setActive(f.def.id, i);
  const r = f.def.rooms[i], c = roomCenter(r); c.y = f.group.position.y + .4;
  const dist = Math.max(7.5, roomSize(r) * 1.9 + 3.5) * (narrow() ? 1.35 : 1);
  fly(sph(c, dist, .64, currentAz()), c, 1.5);
  dotEls.forEach(d => d.b.classList.toggle('cur', d.f === f && d.i === i));
  floors.forEach(ff => ff.pickers.forEach((p, j) => gs.to(p.material, { opacity: ff === f && j === i ? .16 : 0, duration: .4 })));
  roomCard(f, i);
}
function closeRoomQuiet() { state.room = -1; plan.setActive(null); dotEls.forEach(d => d.b.classList.remove('cur')); floors.forEach(f => f.pickers.forEach(p => gs.to(p.material, { opacity: 0, duration: .3 }))); }
function closeRoom() { if (walk.on) { endWalk(); return; } closeRoomQuiet(); const [p, t] = overviewPose(state.view); fly(p, t, 1.4); floorCard(); }
// the tour: every room on this floor in turn, with a progress bar; any drag, click or key takes back control
// It runs at eye level: each room is shown from the spot a listing photographer would pick (photoPose), with a quick fade between rooms.
const TOUR_MS = 4600, TOUR_FIRST = 6000;   // the first room also has the walk down from above
function startTour() {
  stopTour(); if (!walk.on && state.view === 'both') setView(floors[0].def.id); const f = walk.on ? walk.f : activeFloor();
  let i = 0; const next = () => { i++; if (i >= f.def.rooms.length) { stopTour(); closeRoom(); return; } state.tour = setTimeout(next, TOUR_MS); tourShot(f, i); };
  state.tour = setTimeout(next, walk.on ? TOUR_MS : TOUR_FIRST);
  stage.classList.add('touring'); $('tourB').innerHTML = ICON.pause + '<span>Pause</span>';
  if (walk.on) { walk.room = -1; tourShot(f, 0); } else startWalk(f, 0, 'tour');
}
function stopTour() { if (!state.tour) return; clearTimeout(state.tour); state.tour = null; tourRelease(); stage.classList.remove('touring'); $('tourB').innerHTML = ICON.play + '<span>Tour</span>'; dossier.querySelector('.prog')?.remove(); }
$('tourB').onclick = () => { if (state.busy) return; state.tour ? stopTour() : startTour(); };
controls.addEventListener('start', stopTour);

function showPhoto(f, r) {
  $('photoImg').src = r.p; $('photoImg').alt = r.c;
  $('photoCap').innerHTML = '<small>' + PLAN.name + ', ' + f.def.label.toLowerCase() + '</small><h3>' + r.n + '</h3><p>' + r.c + ' Photo of ' + PLAN.shownAt + '.</p><button class="pb dark" type="button" id="photoBack">Back to the model</button>';
  $('photo').classList.add('on'); $('photoBack').onclick = hidePhoto; $('photoBack').focus();
}
function hidePhoto() { $('photo').classList.remove('on'); }

/* ---------------- picking ---------------- */
const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
let hovered = null, downAt = null, hoverFl = null;
function setPtr(e) { const r = canvas.getBoundingClientRect(); ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ptr, camera); }
function pickRoom() {
  const hit = ray.intersectObjects((state.view === 'both' ? floors : [activeFloor()]).flatMap(f => f.pickers), false)[0];
  if (!hit) return null; const f = floors.find(ff => ff.pickers.includes(hit.object)); return { f, i: f.pickers.indexOf(hit.object) };
}
function pickFloor() { const hit = ray.intersectObjects([...floors.map(f => f.shell), roofs], true)[0]; return hit ? hit.object.userData.floor : null; }
canvas.addEventListener('pointermove', e => {
  if (e.buttons || state.busy) return; if (!state.inside && e.pointerType && e.pointerType !== 'mouse') return; setPtr(e);   // no exterior hover glow from a finger tap (it tinted the roof brown on phones)
  if (!state.inside) { const fl = pickFloor(); if (fl !== hoverFl) { stopIdle(); hoverFloor(fl); } stage.classList.toggle('over-floor', !!fl); return; }
  if (walk.on) return;
  const h = pickRoom(), same = h && hovered && h.f === hovered.f && h.i === hovered.i;
  if (!same) { if (hovered) highlight(hovered.f, hovered.i, false); hovered = h; if (h) highlight(h.f, h.i, true); }
  stage.classList.toggle('hovering', !!h);
});
canvas.addEventListener('pointerleave', () => { if (!state.inside) hoverFloor(null); });
canvas.addEventListener('pointerdown', e => { downAt = [e.clientX, e.clientY]; });
canvas.addEventListener('pointerup', e => {
  if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 6 || state.busy) return; setPtr(e);
  if (!state.inside) { const fl = pickFloor(); if (fl) enter(fl); return; }
  if (walk.on) { walkClick(); return; }
  const h = pickRoom(); if (h) { stopTour(); openRoom(h.f, h.i); }
});
{ const kb = $('keysB'), kp = $('keys'); const show = on => { kp.hidden = !on; kb.setAttribute('aria-expanded', String(on)); kb.setAttribute('aria-pressed', String(on)); };
  kb.onclick = e => { e.stopPropagation(); show(kp.hidden); }; addEventListener('click', e => { if (!kp.hidden && !kp.contains(e.target)) show(false); }); }
/* ---------------- free camera inside (desktop) ----------------
   WASD / arrows glide over the floor, Q / E turn, R / F rise and sink, right-drag slides, double-click jumps the view there */
const held = new Set(), MOVE = { w: [0, 1], s: [0, -1], a: [-1, 0], d: [1, 0], arrowup: [0, 1], arrowdown: [0, -1], arrowleft: [-1, 0], arrowright: [1, 0] };
const lim = new THREE.Box3().setFromObject(floors[0].group).expandByScalar(5);
const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _d = new THREE.Vector3();
function clampTarget() { const t = controls.target, c = t.clone(); t.x = THREE.MathUtils.clamp(t.x, lim.min.x, lim.max.x); t.z = THREE.MathUtils.clamp(t.z, lim.min.z, lim.max.z); t.y = THREE.MathUtils.clamp(t.y, -1, 4.6 * floors.length + 6); camera.position.add(t.clone().sub(c)); }
controls.addEventListener('change', () => { if (state.inside && !state.busy) clampTarget(); });
const keyOK = e => state.inside && !state.busy && !e.metaKey && !e.ctrlKey && !e.altKey && !e.target.closest('input,textarea,select,.dock,.panel,.plans') && !$('photo').classList.contains('on');
addEventListener('keydown', e => {
  const k = e.key.toLowerCase(); if (!keyOK(e)) return;
  if (k.startsWith('arrow') && (k === 'arrowleft' || k === 'arrowright') && state.room !== -1 && !walk.on) return;   // with a room open, left / right step through the rooms
  if (MOVE[k] || 'qerf'.includes(k) && k.length === 1) { held.add(k); stopTour(); coach(null); e.preventDefault(); }
});
addEventListener('keyup', e => held.delete(e.key.toLowerCase())); addEventListener('blur', () => held.clear());
let lastKT = 0;
gs.ticker.add(() => {
  const now = performance.now(), dt = Math.min(.05, (now - (lastKT || now)) / 1000); lastKT = now;
  if (!held.size || !state.inside || state.busy) return;
  const dist = camera.position.distanceTo(controls.target), sp = (walk.on ? 2.6 / ROOMY : THREE.MathUtils.clamp(dist * .9, 3, 26)) * dt;
  camera.getWorldDirection(_f); _f.y = 0; _f.normalize(); _r.crossVectors(_f, camera.up).normalize();
  _d.set(0, 0, 0); for (const k of held) { const m = MOVE[k]; if (m) _d.addScaledVector(_r, m[0] * sp).addScaledVector(_f, m[1] * sp); }
  const turn = (held.has('q') ? 1 : 0) - (held.has('e') ? 1 : 0);
  if (walk.on) { walkStep(_d); if (turn) { const off = controls.target.clone().sub(camera.position).applyAxisAngle(camera.up, turn * 1.6 * dt); controls.target.copy(camera.position).add(off); } wake(300, false); return; }
  if (held.has('r')) _d.y += sp * .6; if (held.has('f')) _d.y -= sp * .6;
  camera.position.add(_d); controls.target.add(_d);
  if (turn) { const off = camera.position.clone().sub(controls.target).applyAxisAngle(camera.up, turn * 1.6 * dt); camera.position.copy(controls.target).add(off); }
  clampTarget(); wake(300, false);
});
// double-click anywhere on the model: the view glides over and centres on that spot
canvas.addEventListener('dblclick', e => {
  if (!state.inside || state.busy || walk.on) return; setPtr(e);
  const hit = ray.intersectObjects(floors.filter(f => f.group.visible && f.opacity > .5).map(f => f.group), true)[0]; if (!hit) return;
  stopTour(); coach(null); const t = hit.point, off = camera.position.clone().sub(controls.target), d = Math.min(off.length(), 14);
  fly(t.clone().add(off.setLength(d)), t, 1.1);
});

/* ---------------- walk-through ----------------
   Stand in the house at eye height with a wide lens. Drag to look around; W A S D / arrows / scroll / click the floor to walk.
   Walls stop you and doorways let you through; a ceiling closes over the floor; the blueprint shows where you stand and which way you face. */
const walk = { on: false, f: null, room: -1, t: 0 };
const EYE = 1.6 / ROOMY, WALK_FOV = TOUCH ? 74 : 68, BASE_FOV = camera.fov, wray = new THREE.Raycaster(), _o = new THREE.Vector3(), _n = new THREE.Vector3(), _dir = new THREE.Vector3();
const toPlan = (X, Z) => [X / PLAN.scale.S + PLAN.scale.ox, Z / PLAN.scale.S + PLAN.scale.oy];
function blocked(d, len, f = walk.f) {   // first wall within len, knee height, along horizontal direction d from the eye
  _o.copy(camera.position); _o.y = f.group.position.y + .4; wray.set(_o, d); wray.far = len; return wray.intersectObject(f.group.userData.wallsG, true)[0]; }
function walkStep(delta) {   // walk, sliding along a wall instead of stopping dead
  let len = delta.length(); if (len < 1e-5) return; _dir.copy(delta).normalize();
  if (blocked(_dir, len + .3)) { const hit = blocked(_dir, len + .3); _n.copy(hit.face.normal).transformDirection(hit.object.matrixWorld); _n.y = 0; _n.normalize();
    delta.addScaledVector(_n, -delta.dot(_n)); len = delta.length(); if (len < 1e-4) return; _dir.copy(delta).normalize(); if (blocked(_dir, len + .3)) return; }
  camera.position.add(delta); controls.target.add(delta);
}
function lookDir() { const d = controls.target.clone().sub(camera.position); d.y = 0; return d.lengthSq() < 1e-8 ? new THREE.Vector3(0, 0, -1) : d.normalize(); }
function placeEye(x, z, dir, dur = 1.2) {
  const y = walk.f.group.position.y + EYE, pos = new THREE.Vector3(x, y, z), tgt = pos.clone().addScaledVector(dir, .1);
  Object.assign(controls, { minDistance: 0, maxDistance: 90 }); controls.enabled = false; fly(pos, tgt, reduce ? 0 : dur, 'power2.inOut');
  clearTimeout(walk.t); walk.t = setTimeout(() => { if (!walk.on) return; Object.assign(controls, { minDistance: .1, maxDistance: .1 }); controls.enabled = true; }, (reduce ? 0 : dur * 1000) + 30);
}
// where to stand in a room: the clear spot nearest its middle (not inside the island, a bed or the dining table), facing the middle
const boxCache = new Map();
function furnBoxes(f) { if (boxCache.has(f)) return boxCache.get(f); f.furn.updateMatrixWorld(true); const out = [];
  for (const o of f.furn.children) { if (!o.visible || o.userData.fixture) continue; /* ceiling lights and the pool of light under them are not in the way */ const b = new THREE.Box3().setFromObject(o); if (!b.isEmpty() && b.max.y - b.min.y > .3) out.push(b); }
  boxCache.set(f, out); return out; }
function standIn(f, i) {
  const r = f.def.rooms[i], [x1, y1, x2, y2] = r.rect, X0 = Math.min(wx(x1), wx(x2)) + .45, X1 = Math.max(wx(x1), wx(x2)) - .45, Z0 = Math.min(wz(y1), wz(y2)) + .45, Z1 = Math.max(wz(y1), wz(y2)) - .45;
  const c = roomCenter(r), boxes = furnBoxes(f), clear = (x, z) => x >= X0 && x <= X1 && z >= Z0 && z <= Z1 && !boxes.some(b => x > b.min.x - .65 && x < b.max.x + .65 && z > b.min.z - .65 && z < b.max.z + .65);
  if (clear(c.x, c.z)) return [c.x, c.z, null];
  for (let rad = .4; rad < 5; rad += .3) for (let a = 0; a < 16; a++) { const x = c.x + Math.cos(a / 16 * Math.PI * 2) * rad, z = c.z + Math.sin(a / 16 * Math.PI * 2) * rad;
    if (clear(x, z)) return [x, z, new THREE.Vector3(c.x - x, 0, c.z - z).normalize()]; }
  return [c.x, c.z, null];
}
// dropping in from above: land at the end of the room nearest the camera and look down its length, so the whole room is in front of you
function standLooking(f, i) {
  const r = f.def.rooms[i], [x1, y1, x2, y2] = r.rect, X0 = Math.min(wx(x1), wx(x2)) + .45, X1 = Math.max(wx(x1), wx(x2)) - .45, Z0 = Math.min(wz(y1), wz(y2)) + .45, Z1 = Math.max(wz(y1), wz(y2)) - .45;
  const c = roomCenter(r), hx = (X1 - X0) / 2, hz = (Z1 - Z0) / 2, dx = c.x - camera.position.x, dz = c.z - camera.position.z;
  const alongX = hx > hz * 1.2 ? true : hz > hx * 1.2 ? false : Math.abs(dx) >= Math.abs(dz);
  const face = alongX ? new THREE.Vector3(dx < 0 ? -1 : 1, 0, 0) : new THREE.Vector3(0, 0, dz < 0 ? -1 : 1), half = alongX ? hx : hz;
  const boxes = furnBoxes(f), clear = (x, z) => !boxes.some(b => x > b.min.x - .65 && x < b.max.x + .65 && z > b.min.z - .65 && z < b.max.z + .65);
  for (let t = half; t > .5; t -= .25) { const x = c.x - face.x * t, z = c.z - face.z * t; if (!clear(x, z)) continue;
    _o.set(x, f.group.position.y + .4, z); wray.set(_o, face); wray.far = t; if (wray.intersectObject(f.group.userData.wallsG, true)[0]) continue;   // a wall between here and the middle: not this room's floor
    return [x, z, face]; }
  const [x, z, to] = standIn(f, i); return [x, z, to || face];
}
/* The tour's view of a room, framed the way a listing photographer would: tucked back in a corner (or centred on a wall), camera level at eye height,
   looking across the room at its main piece from as far back as the room allows, windows in the frame, nothing looming in the foreground. */
function photoPose(f, i) {
  const r = f.def.rooms[i], [x1, y1, x2, y2] = r.rect, fy = f.group.position.y;
  const X0 = Math.min(wx(x1), wx(x2)), X1 = Math.max(wx(x1), wx(x2)), Z0 = Math.min(wz(y1), wz(y2)), Z1 = Math.max(wz(y1), wz(y2)), W = X1 - X0, D = Z1 - Z0, diag = Math.hypot(W, D), c = roomCenter(r);
  const inset = Math.min(.6, Math.min(W, D) * .22), half = THREE.MathUtils.clamp(Math.atan(Math.tan(THREE.MathUtils.degToRad(WALK_FOV / 2)) * camera.aspect), .42, .87);
  const boxes = furnBoxes(f).filter(b => b.min.y - fy < 1), mid = b => [(b.min.x + b.max.x) / 2, (b.min.z + b.max.z) / 2];
  const mine = boxes.filter(b => { const [x, z] = mid(b); return x > X0 && x < X1 && z > Z0 && z < Z1; });
  const hero = mine.reduce((a, b) => !a || (b.max.x - b.min.x) * (b.max.z - b.min.z) > (a.max.x - a.min.x) * (a.max.z - a.min.z) ? b : a, null), hc = hero && mid(hero);
  const wins = []; for (const w of f.def.walls) for (const o of w.open || []) { if (!/window|slider|glass/i.test(o[2])) continue; const m = (o[0] + o[1]) / 2;
    const px = w.a[1] === w.b[1] ? m : w.a[0] === w.b[0] ? w.a[0] : null, py = w.a[1] === w.b[1] ? w.a[1] : m; if (px === null) continue;
    if (px >= Math.min(x1, x2) - 6 && px <= Math.max(x1, x2) + 6 && py >= Math.min(y1, y2) - 6 && py <= Math.max(y1, y2) + 6) wins.push([wx(px), wz(py)]); }
  const roomAt = (x, z) => { const [px, py] = toPlan(x, z); let best = -1, ba = Infinity; f.def.rooms.forEach((q, j) => { const [a, b, c2, d] = q.rect; if (px >= Math.min(a, c2) && px <= Math.max(a, c2) && py >= Math.min(b, d) && py <= Math.max(b, d)) { const ar = Math.abs((c2 - a) * (d - b)); if (ar < ba) { ba = ar; best = j; } } }); return best; };
  let gap = .45; const clear = (x, z) => !boxes.some(b => x > b.min.x - gap && x < b.max.x + gap && z > b.min.z - gap && z < b.max.z + gap);
  const wallAhead = (x, z, dx, dz, len) => { _o.set(x, fy + .4, z); _n.set(dx, 0, dz).normalize(); wray.set(_o, _n); wray.far = len; const h = wray.intersectObject(f.group.userData.wallsG, true)[0]; return h ? h.distance : null; };
  const turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
  let best = null;
  for (gap of [.45, .25, .08]) { if (best) break;   // a tight room: squeeze in closer to the furniture, as a photographer would
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, -1], [1, 0], [0, 1], [-1, 0]]) {
    const corner = sx && sz, x0 = c.x + sx * (W / 2 - inset), z0 = c.z + sz * (D / 2 - inset); let x = x0, z = z0, ok = false;
    for (let k = 0; k < 9 && !ok; k++) { x = x0 + (c.x - x0) * k * .07; z = z0 + (c.z - z0) * k * .07; ok = clear(x, z) && roomAt(x, z) === i && wallAhead(x, z, c.x - x, c.z - z, Math.hypot(c.x - x, c.z - z)) === null; }
    if (!ok) continue;
    const base = Math.atan2(-sz * D, -sx * W), tx = hc ? (c.x + hc[0]) / 2 : c.x, tz = hc ? (c.z + hc[1]) / 2 : c.z;   // towards the far corner (or straight across), eased towards the main piece
    const a = base + THREE.MathUtils.clamp(turn(base, Math.atan2(tz - z, tx - x)), corner ? -.35 : -.2, corner ? .35 : .2), dx = Math.cos(a), dz = Math.sin(a);
    const sees = (px, pz, h = half) => Math.abs(turn(a, Math.atan2(pz - z, px - x))) < h;
    let s = corner ? .15 : 0;
    if (hc) s += Math.min(1, Math.hypot(hc[0] - x, hc[1] - z) / diag) - (sees(hc[0], hc[1], half * .8) ? 0 : 1);
    s += .3 * Math.min(3, wins.filter(w => sees(w[0], w[1])).length);
    if (mine.length) s += .6 * mine.filter(b => sees(...mid(b))).length / mine.length;
    for (const b of boxes) { const nx = THREE.MathUtils.clamp(x, b.min.x, b.max.x) - x, nz = THREE.MathUtils.clamp(z, b.min.z, b.max.z) - z, d = Math.hypot(nx, nz); if (d < 1 && nx * dx + nz * dz > 0) s -= .8 * (1 - d); }
    s += .35 * Math.min(1, (wallAhead(x, z, dx, dz, 14) ?? 14) / diag);
    for (const k of [-.5, .5]) { const d = wallAhead(x, z, Math.cos(a + k), Math.sin(a + k), 1.6); if (d !== null) s -= .5 * (1 - d / 1.6); }   // a wall close on one side would fill half the picture
    if (!best || s > best.s) best = { s, x, z, face: new THREE.Vector3(dx, 0, dz) };
  } }
  if (!best) { const [x, z, face] = standLooking(f, i); return [x, z, face]; }
  return [best.x, best.z, best.face];
}
// between rooms the tour fades out, lands on the next framed view and fades back in; while it holds a room the camera drifts slowly across it
const PAN = .06; let driftTw = null, fadeT = 0, fadeAn = null;
function aimAt(a) { controls.target.set(camera.position.x + Math.cos(a) * .1, camera.position.y, camera.position.z + Math.sin(a) * .1); }
function drift(a0, delay = 0) { driftTw?.kill(); driftTw = null; if (reduce) return; const o = { a: a0 - PAN };
  driftTw = gs.to(o, { a: a0 + PAN, delay, duration: TOUR_MS / 1000, ease: 'sine.inOut', onUpdate: () => { aimAt(o.a); wake(200, false); } }); }
function tourRelease() { driftTw?.kill(); driftTw = null; clearTimeout(fadeT); fadeAn?.cancel(); fadeAn = null; }
function tourShot(f, i) {
  const [x, z, face] = photoPose(f, i), a0 = Math.atan2(face.z, face.x);
  const land = () => { gs.killTweensOf(camera.position); gs.killTweensOf(controls.target); clearTimeout(walk.t); Object.assign(controls, { minDistance: .1, maxDistance: .1 }); controls.enabled = true;
    camera.position.set(x, f.group.position.y + EYE, z); aimAt(a0 - (reduce ? 0 : PAN)); showRoomHere(f, i); wake(900); drift(a0); };
  if (reduce) { land(); return; }
  driftTw?.kill(); fadeAn?.cancel();   // one animation out and back in, so a busy device can never be left on a blank screen
  fadeAn = canvas.animate([{ opacity: 1 }, { opacity: 0, offset: .34 }, { opacity: 0, offset: .46 }, { opacity: 1 }], { duration: 820, easing: 'ease' });
  clearTimeout(fadeT); fadeT = setTimeout(() => { if (state.tour && walk.on) land(); }, 320);
}
const START = /great|living|family|lounge|loft|bonus|kitchen|foyer|entry|landing|hall/i;
function startRoom(f) { let best = 0, ba = -1; f.def.rooms.forEach((r, i) => { const [x1, y1, x2, y2] = r.rect, a = Math.abs((x2 - x1) * (y2 - y1)) * (START.test(r.id + ' ' + r.n) ? 3 : 1) * (/garage|porch|patio|deck|closet/i.test(r.id + ' ' + r.n) ? 0 : 1); if (a > ba) { ba = a; best = i; } }); return best; }
function startWalk(f, at, drop) {   // drop: true when a room was picked from above, 'tour' when the tour starts
  if (state.busy) return; const tour = drop === 'tour'; if (!tour) stopTour(); f = f || activeFloor() || floors[0];
  if (state.view !== f.def.id) setView(f.def.id);
  walk.on = true; walk.f = f; walk.room = -1; stage.classList.add('walking'); hidePhoto();
  $('walkB').innerHTML = ICON.exit + '<span>Exit walk</span>'; $('walkB').setAttribute('aria-pressed', 'true');
  floors.forEach(ff => { ff.ceil.visible = ff === f; ff.fixtures.forEach(m => { m.visible = ff === f; }); }); camera.near = .05;
  gs.to(camera, { fov: WALK_FOV, duration: reduce ? 0 : 1.2, ease: 'power2.inOut', onUpdate: () => camera.updateProjectionMatrix() });
  Object.assign(controls, { enableZoom: false, enablePan: false, zoomToCursor: false, rotateSpeed: -.42, minPolarAngle: .45, maxPolarAngle: 2.4 });
  const i = typeof at === 'number' ? at : startRoom(f), [x, z, face] = tour ? photoPose(f, i) : drop ? standLooking(f, i) : standIn(f, i);
  if (tour) { const a = Math.atan2(face.z, face.x) - (reduce ? 0 : PAN); placeEye(x, z, new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), 1.6); drift(a + (reduce ? 0 : PAN), 1.65); }
  else placeEye(x, z, face || lookDir(), drop ? 1.6 : 1.2);
  showRoomHere(f, i); wake(drop ? 2000 : 1600);
  coach(tour ? 'Touring room to room. Drag to look around yourself' : TOUCH ? 'Drag to look around, tap the floor to walk. Pinch to pull back out' : 'Drag to look around, click the floor to walk. Scroll out to pull back above the room', tour ? 5000 : 8000);
}
function endWalk(quiet) {
  if (!walk.on) return; stopTour(); walk.on = false; clearTimeout(walk.t); stage.classList.remove('walking'); coach(null);
  $('walkB').innerHTML = ICON.walk + '<span>Walk</span>'; $('walkB').setAttribute('aria-pressed', 'false');
  floors.forEach(ff => { ff.ceil.visible = false; ff.fixtures.forEach(m => { m.visible = false; }); }); plan.marker(null); controls.enabled = true;
  exteriorControls(false); Object.assign(controls, { enableZoom: true, zoomToCursor: true, rotateSpeed: 1 });
  gs.to(camera, { fov: BASE_FOV, duration: reduce ? 0 : 1.1, ease: 'power2.inOut', onUpdate: () => camera.updateProjectionMatrix(), onComplete: () => { camera.near = .25; camera.updateProjectionMatrix(); } });
  if (!quiet) setView(state.view);
}
function walkToRoom(f, i) {   // jump to a room (from the blueprint or the room card), still facing the same way
  const [x, z, face] = standIn(f, i); placeEye(x, z, face || lookDir(), 1.0); showRoomHere(f, i);
}
function walkClick() {   // click the floor: walk to that spot, stopping short of any wall in the way
  const hit = ray.intersectObject(walk.f.group, true)[0]; if (!hit || hit.object === walk.f.ceil) return;
  const p = hit.point, d = new THREE.Vector3(p.x - camera.position.x, 0, p.z - camera.position.z); let len = d.length(); if (len < .3) return; d.normalize();
  const wall = blocked(d, len); if (wall) len = Math.max(0, wall.distance - .45);
  const dir = lookDir(); placeEye(camera.position.x + d.x * len, camera.position.z + d.z * len, dir, Math.min(1.6, .35 + len / 3.2)); coach(null);
}
function showRoomHere(f, i) { if (walk.room === i) return; walk.room = i; state.room = f.def.id + ':' + i; plan.setActive(f.def.id, i); roomCard(f, i); }
/* Zooming out leaves the walk-through: scrolling back (or pinching) pulls the lens wider, and far enough lifts you back above the room you were in,
   in the ordinary free view, to look around from there or pick another room. Stop short and the view settles back. Scrolling in still steps forward. */
let pull = 0, pullT = 0;
const pullLens = k => { gs.killTweensOf(camera, 'fov'); camera.fov = WALK_FOV + k * 16; camera.updateProjectionMatrix(); wake(300, false); };
const pullSettle = () => { pull = 0; if (walk.on) gs.to(camera, { fov: WALK_FOV, duration: .35, ease: 'power2.out', onUpdate: () => { camera.updateProjectionMatrix(); wake(100, false); } }); };
function pullBack(amt) { pull += amt; clearTimeout(pullT); if (pull >= 1) { riseOut(); return; } pullLens(pull); pullT = setTimeout(pullSettle, 900); }
function riseOut() {
  const f = walk.f, r = f.def.rooms[Math.max(0, walk.room)], az = currentAz(), c = roomCenter(r); c.y = f.group.position.y + .4; pull = 0; clearTimeout(pullT);
  endWalk(true); closeRoomQuiet(); floorCard();
  controls.enableZoom = false; setTimeout(() => { if (!walk.on) controls.enableZoom = true; }, reduce ? 0 : 1350);   // the rest of the same scroll must not carry on zooming
  fly(sph(c, Math.max(9, roomSize(r) * 1.9 + 5) * (narrow() ? 1.35 : 1), .64, az), c, 1.3); wake(1800);
  coach(TOUCH ? 'Back above the room. Tap any room to step inside' : 'Back above the room. Drag to look around, click any room to step inside', 5000);
}
canvas.addEventListener('wheel', e => { if (!walk.on || state.busy) return; e.preventDefault(); stopTour(); const dy = e.deltaY * (e.deltaMode === 1 ? 33 : 1) * (e.ctrlKey ? 6 : 1);
  if (dy > 0) { pullBack(Math.min(dy, 100) / 260); return; }
  const d = lookDir().multiplyScalar(Math.min(.8, -dy / 160) / ROOMY); walkStep(d); wake(300, false); }, { passive: false });
{ const pts = new Map(); let d0 = 0, done = false;   // phones: pinch to pull back out
  const span = () => { const [a, b] = [...pts.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
  canvas.addEventListener('pointerdown', e => { if (e.pointerType !== 'touch') return; pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 2) { d0 = span(); done = false; downAt = null; } });
  canvas.addEventListener('pointermove', e => { if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size !== 2 || done || !walk.on || state.busy || d0 < 30) return; const k = span() / d0;
    if (k < .68) { done = true; stopTour(); riseOut(); } else if (k < 1) pullLens((1 - k) / .32); });
  const up = e => { if (pts.delete(e.pointerId) && walk.on && !done) pullSettle(); }; canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); }
$('walkB').onclick = () => { if (state.busy) return; if (walk.on) { endWalk(); return; } const f = activeFloor() || floors[0]; startWalk(f, state.room !== -1 && state.room.startsWith(f.def.id + ':') ? +state.room.split(':')[1] : null); };
// while walking: the blueprint marks where you stand and which way you face, and the card follows you from room to room
gs.ticker.add(() => {
  if (!walk.on) return; const f = walk.f, [px, py] = toPlan(camera.position.x, camera.position.z), d = lookDir();
  plan.marker(f.def.id, px, py, Math.atan2(d.z, d.x) * 180 / Math.PI);
  let best = -1, ba = Infinity; f.def.rooms.forEach((r, i) => { const [x1, y1, x2, y2] = r.rect; if (px >= Math.min(x1, x2) && px <= Math.max(x1, x2) && py >= Math.min(y1, y2) && py <= Math.max(y1, y2)) { const a = Math.abs((x2 - x1) * (y2 - y1)); if (a < ba) { ba = a; best = i; } } });
  if (best >= 0) showRoomHere(f, best);
});

addEventListener('keydown', e => {
  if (!state.inside || e.target.closest('input,textarea,select')) return;
  if (e.key === 'Escape') { if ($('photo').classList.contains('on')) hidePhoto(); else if (walk.on) endWalk(); else if (state.room !== -1) { stopTour(); closeRoom(); } return; }
  if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && state.room !== -1 && !walk.on && !$('photo').classList.contains('on') && !e.target.closest('.dock,input')) {
    const [fid, i] = state.room.split(':'), f = byId(fid), n = f.def.rooms.length; stopTour(); openRoom(f, (+i + (e.key === 'ArrowRight' ? 1 : n - 1)) % n); e.preventDefault(); }
});

/* ---------------- exterior floor picker ---------------- */
const tip = $('tip'), lead = $('lead');
{ const CH = '<svg class="i" viewBox="0 0 20 20"><path d="m8 5 5 5-5 5"/></svg>';
  $('floorBtns').innerHTML = multi ? [...floors].reverse().map(f => '<button class="fbtn" type="button" data-f="' + f.def.id + '"><b>' + f.def.label + '</b><span>' + f.def.rooms.length + ' rooms</span>' + CH + '</button>').join('') +
      '<button class="fbtn" type="button" data-f="both"><b>Both floors</b><span>Lifted apart</span>' + CH + '</button>'
    : '<button class="fbtn primary" type="button" data-f="' + floors[0].def.id + '"><b>Walk through</b><span>' + floors[0].def.rooms.length + ' rooms, one level</span>' + CH + '</button>'; }
$('floorBtns').querySelectorAll('button').forEach(b => { const fl = b.dataset.f === 'both' ? null : b.dataset.f; b.onmouseenter = () => { stopIdle(); hoverFloor(fl); }; b.onmouseleave = () => hoverFloor(null); b.onfocus = () => hoverFloor(fl); b.onblur = () => hoverFloor(null); b.onclick = () => enter(b.dataset.f); });
function hoverFloor(fl) {
  hoverFl = fl; glowFloor(0);
  $('floorBtns').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.f === fl));
  if (!fl) { tip.classList.remove('show'); lead.classList.remove('show'); return; }
  const f = byId(fl), i = idx(fl);
  tip.innerHTML = '<small>' + (multi ? 'Floor ' + (i + 1) + ' of ' + floors.length : 'Single level') + ', ' + f.def.rooms.length + ' rooms</small><div class="big">' + (multi ? f.def.label : PLAN.name) + '</div><div class="sub">' + f.def.facade.sub + '</div><div class="go">' + TAP + ' to step inside</div>';
  tip.classList.add('show'); lead.classList.add('show'); placeLead();
}
const pv = new THREE.Vector3();
function placeLead() {
  if (!hoverFl || narrow()) { lead.style.display = 'none'; return; }
  const f = byId(hoverFl), a = f.def.facade.anchor, st = stage.getBoundingClientRect(), tr = tip.getBoundingClientRect();
  pv.set(wx(a[0]), f.def.elev + a[1], wz(a[2])).project(camera);
  const px = (pv.x + 1) / 2 * st.width, py = (1 - pv.y) / 2 * st.height, ex = tr.right - st.left, ey = tr.top - st.top + 40, dx = px - ex, dy = py - ey;
  lead.style.display = dx > 8 ? 'block' : 'none';
  lead.style.left = ex + 'px'; lead.style.top = ey + 'px'; lead.style.width = Math.hypot(dx, dy) + 'px'; lead.style.transform = 'rotate(' + Math.atan2(dy, dx) + 'rad)';
}
/* hovered floor glows warm and breathes so it reads as clickable */
const GLOW = new THREE.Color(0xffc56b);
['brick', 'siding', 'siding2', 'stone', 'shingle'].forEach(k => X[k].emissive.copy(GLOW));
function glowFloor(ms) {
  const k = hoverFl ? .16 + .08 * Math.sin(ms / 260) : 0, f = hoverFl && byId(hoverFl);
  if (outline) outline.selectedObjects = f ? [f.shell, ...roofs.children.filter(r => r.children[0]?.userData.floor === hoverFl)] : [];
  const clad = f?.clad;
  for (const c of ['brick', 'siding', 'siding2', 'stone']) X[c].emissiveIntensity = clad === c ? k * (c === 'brick' ? .4 : .18) : 0;   // siding kept low: at .55 the demo glow turned charcoal siding brown
  X.shingle.emissiveIntensity = f && idx(hoverFl) === floors.length - 1 ? k * .22 : 0;   // kept low: at .6 the idle demo glow turned charcoal shingles brown
}
let idle = null;
function startIdle() { stopIdle(); if (reduce || TOUCH) return;   /* phones: no endless demo glow, so the 3D only redraws when touched */ let k = 0; idle = setTimeout(function cyc() { if (state.inside) return; hoverFloor([...floors].reverse()[k % floors.length].def.id); k++; idle = setTimeout(() => { hoverFloor(null); idle = setTimeout(cyc, 1000); }, 2600); }, 1800); }
function stopIdle() { clearTimeout(idle); idle = null; }

function showSide(v) {
  if (state.inside || state.busy || side.v === v) return; side.v = v;
  document.querySelectorAll('#sides button').forEach(b => b.setAttribute('aria-pressed', b.dataset.s === v));
  controls.minAzimuthAngle = -Infinity; controls.maxAzimuthAngle = Infinity; controls.enabled = false;
  const [p, t] = exteriorPose(), a0 = currentAz(), a1 = v === 'back' ? Math.PI : 0, o = { a: a0 }, r = camera.position.distanceTo(controls.target), pol = Math.acos((camera.position.y - controls.target.y) / r);
  gs.to(controls.target, { x: t.x, y: t.y, z: t.z, duration: 2 });
  gs.to(o, { a: a0 + ((a1 - a0 + Math.PI * 3) % (Math.PI * 2) - Math.PI), duration: 2, ease: 'power2.inOut', onUpdate: () => camera.position.copy(sph(controls.target, lerp(r, p.distanceTo(t), .5), pol, o.a)),
    onComplete: () => { camera.position.copy(p); exteriorControls(true); controls.enabled = true; } });
}
document.querySelectorAll('#sides button').forEach(b => b.onclick = () => showSide(b.dataset.s));
$('navCta').onclick = () => $('closer').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
if ($('edCta')) $('edCta').onclick = () => { location.href = 'tel:' + PLAN.editorial.phone.replace(/[^0-9]/g, ''); };

/* ---------------- loop ---------------- */
const v = new THREE.Vector3();
function placeDots() {
  const w = stage.clientWidth, h = stage.clientHeight;
  for (const d of dotEls) {
    v.copy(d.p); v.y = d.f.group.position.y + 1.1; v.project(camera);
    d.b.classList.toggle('off', !(v.z < 1 && d.f.opacity > .5 && d.f.group.visible) || state.busy);
    d.b.style.transform = 'translate(' + ((v.x + 1) / 2 * w).toFixed(1) + 'px,' + ((1 - v.y) / 2 * h).toFixed(1) + 'px)';
  }
}
let first = true;
// render only when something changes (camera, tweens, hover glow, resize), and step quality down on slow devices
// the sun's shadow map is only redrawn when something in the scene moves (tweens, loading, furniture); orbiting the camera reuses it
renderer.shadowMap.autoUpdate = false;
let dirtyUntil = 0, shadowUntil = 0; const wake = (ms = 400, sh = true) => { const t = performance.now() + ms; dirtyUntil = Math.max(dirtyUntil, t); if (sh) shadowUntil = Math.max(shadowUntil, t); };
THREE.DefaultLoadingManager.onProgress = () => wake(); THREE.DefaultLoadingManager.onLoad = () => wake(800);   // scanned textures stream in after the first frame
controls.addEventListener('change', () => wake(400, false)); addEventListener('resize', () => wake(800, false));
['pointermove', 'pointerdown', 'wheel'].forEach(ev => stage.addEventListener(ev, () => wake(400, false), { passive: true })); addEventListener('keydown', () => wake(400, false));
// nothing renders while the 3D is scrolled out of view or the tab is in the background
let onScreen = true; new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; if (onScreen) wake(600, false); }).observe(stage);
let level = 0, acc = 0, nF = 0, lastT = 0, glowT = 0, shN = 0, wasTw = false, stillAt = 0; const lastCam = new THREE.Vector3(), lastTgt = new THREE.Vector3();
function degrade() {
  level++;
  if (level === 1) { if (aoPass && composer) { composer.insertPass(new RenderPass(scene, camera), 0); composer.removePass(aoPass); aoPass = null; } else { hiDpr = 1; renderer.setPixelRatio(1); resize(); } }
  else if (level === 2) { hiDpr = 1; renderer.setPixelRatio(1); resize(); if (site.userData.grass) { site.userData.grass.visible = false; site.userData.grass.userData.off = 1; } }
  else if (level === 3) { key.shadow.mapSize.set(1024, 1024); key.shadow.map?.dispose(); key.shadow.map = null; composer = null; }
  wake(1000);
}
let ready = false;   // nothing is drawn until every shader is compiled (see prewarm), so no frame ever stalls on one
renderer.setAnimationLoop(t => {
  if (!ready) return;
  const tw = gs && gs.globalTimeline.getChildren(true, true, false).some(x => x.isActive()), now = performance.now();
  const busy = first || now < dirtyUntil || tw;
  controls.update();
  if ((!busy && !hoverFl) || !onScreen || document.hidden) { lastT = 0; return; }
  if (!busy && t - glowT < (TOUCH ? 50 : 32)) return; glowT = t;   // the idle hover glow only needs ~30 fps
  // during transitions the sun's shadows refresh every 2nd frame (3rd on phones), plus once when the motion ends
  if (TOUCH) {   // adaptive sharpness on phones
    const moved = tw || lastCam.distanceToSquared(camera.position) > 1e-6 || lastTgt.distanceToSquared(controls.target) > 1e-6; /* ignore damping's tiny tail */ lastCam.copy(camera.position); lastTgt.copy(controls.target);
    if (moved) { stillAt = now; wake(450, false); if (renderer.getPixelRatio() !== Math.min(LO_DPR, hiDpr)) renderer.setPixelRatio(Math.min(LO_DPR, hiDpr)); }
    else if (renderer.getPixelRatio() !== hiDpr && now - stillAt > 200) { renderer.setPixelRatio(hiDpr); wake(150, false); }
  }
  renderer.shadowMap.needsUpdate = first || now < shadowUntil || (tw ? shN++ % (TOUCH ? 3 : 2) === 0 : wasTw); wasTw = tw; syncLights();
  if (state.inside) placeDots(); else if (hoverFl) { placeLead(); glowFloor(performance.now()); }
  (composer && !narrow()) ? composer.render() : renderer.render(scene, camera);
  if (first) { first = false; $('loading').classList.add('done'); wake(1500); setTimeout(precompile, 400); afterLoad(); }
  if (busy && lastT && !document.hidden && level < 3) { acc += t - lastT; nF++; if (nF === 45) { if (acc / nF > 24) degrade(); acc = 0; nF = 0; } }
  lastT = busy ? t : 0;   // the throttled glow frames don't count as slow frames
});
/* ---------------- shader warm-up ----------------
   Every shader the visit can need is compiled before the model appears, a few at a time and in the background
   (KHR_parallel_shader_compile), with real progress on the loading screen. That includes the interior, and the see-through
   variants used while floors, lawn and grass fade during the step inside. Before this, they compiled on the main thread the
   moment they were first drawn: the long freeze on a first visit and the stalls during the first transitions. */
async function prewarm() {
  const msg = $('loadMsg'), target = composer && !narrow() ? composer.readBuffer : null, seen = new Set(), jobs = [];
  const sig = o => (o.isInstancedMesh ? 'i' : o.isPoints ? 'p' : o.isLine ? 'l' : 'm') + Object.keys(o.geometry?.attributes || {}).sort().join();
  scene.traverse(o => { const m = o.material; if (!m || !(o.isMesh || o.isPoints || o.isLine || o.isSprite)) return; const k = [].concat(m).map(x => x.uuid).join() + sig(o); if (!seen.has(k)) { seen.add(k); jobs.push(o); } });
  const floorMats = new Set(floors.flatMap(f => f.mats)), fades = [...fadeMats, site.userData.grass?.material].filter(Boolean);
  const fading = jobs.filter(o => [].concat(o.material).some(m => floorMats.has(m) || fades.includes(m)));
  const total = jobs.length + fading.length; let done = 0;
  const run = async list => { for (let i = 0; i < list.length; i += 6) {
    const part = list.slice(i, i + 6), prev = renderer.getRenderTarget(); let p;
    renderer.setRenderTarget(target); try { p = renderer.compileAsync({ traverse: f => part.forEach(f), traverseVisible() {} }, camera, scene); } finally { renderer.setRenderTarget(prev); }
    await p.catch(() => {}); done += part.length; msg.textContent = 'Preparing the 3D model, ' + Math.min(99, Math.round(done / total * 100)) + '%';
    await new Promise(r => setTimeout(r, 0)); } };
  try {
    await run(jobs);
    floors.forEach(f => setFloorOpacity(f, .98)); const was = fades.map(m => m.transparent); fades.forEach(m => { m.transparent = true; });
    await run(fading);
    floors.forEach(f => setFloorOpacity(f, 1)); fades.forEach((m, i) => { m.transparent = was[i]; });
    // the effects chain (ambient occlusion, dusk glow) and the sun's shadow shaders: one real frame, still behind the loading screen
    const be = bloom?.enabled; if (bloom) bloom.enabled = true; renderer.shadowMap.needsUpdate = true; syncLights();
    (composer && !narrow()) ? composer.render() : renderer.render(scene, camera); if (bloom) bloom.enabled = be;
  } catch (e) { console.warn('warm-up skipped', e); }
  applyMood();
}
// after the reveal: upload the textures that arrived while loading, a few milliseconds at a time, so the first look inside doesn't hitch
function precompile() {
  const tex = new Set(); scene.traverse(o => [].concat(o.material || []).forEach(m => { for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'bumpMap', 'alphaMap', 'emissiveMap']) { const t = m[k]; if (t && t.image && !renderer.properties.get(t).__webglInit) tex.add(t); } }));
  const list = [...tex]; const step = () => { const t0 = performance.now(); while (list.length && performance.now() - t0 < 6) renderer.initTexture(list.shift());
    if (list.length) setTimeout(step, 20); else { window.__app.warmed = true; renderer.shadowMap.needsUpdate = true; wake(300); } };
  setTimeout(step, 50);
}
THREE.DefaultLoadingManager.onLoad = () => { wake(800); if (ready) precompile(); };   // late textures get the same gentle upload
/* ---------------- coach marks and deep links ---------------- */
let coachT = 0; const coachEl = $('coach');
function coach(text, ms = 6000) { clearTimeout(coachT); if (!text) { coachEl.classList.remove('on'); return; } $('coachTxt').textContent = text; coachEl.classList.add('on'); coachT = setTimeout(() => coachEl.classList.remove('on'), ms); }
['pointerdown', 'wheel'].forEach(ev => canvas.addEventListener(ev, () => coach(null), { passive: true }));
let seenInside = false;
function onInside() { if (seenInside) return; seenInside = true; if (!deepRoom) coach(TOUCH ? 'Drag to turn it, pinch to zoom, tap a room to step inside' : 'Drag to turn, scroll to zoom. Click a room to step inside it', 8000); }
const qs = new URLSearchParams(location.search), deepRoom = qs.get('room');
function afterLoad() {
  if (deepRoom) { for (const f of floors) { const i = f.def.rooms.findIndex(r => r.id === deepRoom); if (i < 0) continue;
      const go = () => state.busy ? setTimeout(go, 200) : openRoom(f, i);   // wait out the step-inside animation, then drop into the room
      setTimeout(() => { enter(f.def.id); setTimeout(go, reduce ? 50 : 2700); }, 500); return; } }
  setTimeout(() => { if (!state.inside) coach(TOUCH ? 'Drag to look around, then step inside' : 'Drag to look around. Point at the house to pick a floor', 6000); }, 1400);
}
const [p0, t0] = exteriorPose(); camera.position.copy(p0); controls.target.copy(t0); exteriorControls(true);
glowFloor(0);   // glow starts off (the emissive tint otherwise sits at full strength until the first hover)
window.__app = { setDusk: on => setDusk(on), setElevation: id => setElevation(id), get composer() { return composer; }, renderer, scene, wake, enter, leave, setView, openRoom: (fid, i) => openRoom(byId(fid), i), closeRoom, floors, camera, controls, mood, applyMood };
prewarm().then(() => { ready = true; wake(1500); startIdle(); });
