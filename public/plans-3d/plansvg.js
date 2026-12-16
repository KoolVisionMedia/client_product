// The blueprint: every floor drawn from the same wall and room data the 3D model is built from.
// Shared by the plan picker (index.html) and the 3D explorer (app.js). Rooms are buttons: hover to name them, click to go there.
const NS = 'http://www.w3.org/2000/svg';
const OPEN = new Set(['door', 'opening', 'front', 'double', 'garage', 'slider']);
const el = (n, a = {}) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); return e; };
const bounds = pts => { const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; };
export const shortName = n => n.replace(/ \/.*/, '').replace(/^Covered (\w)/, (m, c) => c.toUpperCase()).replace(/^\d-car garage$/, 'Garage');

function wallSegs(w) {   // solid runs and window runs of one wall; doors and openings stay open
  const [x1, y1] = w.a, [x2, y2] = w.b, hor = y1 === y2;
  if (!hor && x1 !== x2) return [[x1, y1, x2, y2, 'solid']];
  const lo = hor ? Math.min(x1, x2) : Math.min(y1, y2), hi = hor ? Math.max(x1, x2) : Math.max(y1, y2);
  const ops = (w.open || []).map(o => [Math.min(o[0], o[1]), Math.max(o[0], o[1]), o[2]]).sort((a, b) => a[0] - b[0]);
  const out = []; let cur = lo;
  const seg = (s, e, k) => { if (e - s < .5) return; out.push(hor ? [s, y1, e, y1, k] : [x1, s, x1, e, k]); };
  for (const [s, e, k] of ops) { seg(cur, s, 'solid'); seg(s, e, OPEN.has(k) ? 'gap' : 'win'); cur = Math.max(cur, e); }
  seg(cur, hi, 'solid'); return out.filter(s => s[4] !== 'gap');
}

/* planSheet(P, opts) -> { el, show(ids), setActive(fid, i), setHover(fid, i, on), fit() }
   opts: { floors: ['main'] | null (all), interactive, onPick(fid, i), onHover(fid, i, on), label: px, draw: animate lines in } */
export function planSheet(P, opts = {}) {
  const wrap = document.createElement('div'); wrap.className = 'bp'; if (opts.interactive) wrap.dataset.i = '';
  const tip = document.createElement('div'); tip.className = 'bp-tip'; tip.setAttribute('aria-hidden', 'true');
  let svg = null, roomEls = new Map(), labels = [], vb = [0, 0, 1, 1], active = null, groups = new Map(), me = null, k1 = 1;
  const px = opts.label || 11;

  function show(ids) {
    const all = [...P.floors].sort((a, b) => a.elev - b.elev);
    const floors = ids ? all.filter(f => ids.includes(f.id)) : all;
    const gap = 46, top = floors.length > 1 ? 26 : 6;
    const bbs = floors.map(f => { const pts = [...f.polygon, ...(f.outdoor || []).flatMap(o => o.poly), ...f.rooms.flatMap(r => [[r.rect[0], r.rect[1]], [r.rect[2], r.rect[3]]])]; return bounds(pts); });
    // side by side, or (opts.stack, for narrow screens) one above the other
    let x = 0, y = 0; const st = opts.stack && floors.length > 1;
    const offs = bbs.map(b => { if (st) { const o = [-b[0], y]; y += (b[3] - b[1]) + top + 18; return o; } const o = [x - b[0], 0]; x += (b[2] - b[0]) + gap; return o; });
    const W = st ? Math.max(...bbs.map(b => b[2] - b[0])) : x - gap, H = st ? y - 18 : Math.max(...bbs.map(b => b[3] - b[1])) + top;
    vb = [-10, -10, W + 20, H + 20];
    const s = el('svg', { viewBox: vb.join(' '), preserveAspectRatio: 'xMidYMid meet', role: opts.interactive ? 'group' : 'img', 'aria-label': P.name + ' floor plan', class: opts.draw ? 'draw' : '' });
    roomEls = new Map(); labels = []; groups = new Map(); me = null;
    floors.forEach((f, k) => {
      const b = bbs[k], g = el('g', { transform: `translate(${offs[k][0]},${offs[k][1] - b[1] + top})` }); s.append(g); groups.set(f.id, g);
      if (floors.length > 1) { const t = el('text', { x: b[0], y: b[1] - 12, class: 'bp-lvl' }); t.textContent = f.label; g.append(t); }
      for (const o of f.outdoor || []) g.append(el('path', { class: 'bp-out', d: 'M' + o.poly.map(p => p.join(',')).join('L') + 'Z' }));
      g.append(el('path', { class: 'bp-slab', d: 'M' + f.polygon.map(p => p.join(',')).join('L') + 'Z' }));
      for (const h of f.holes || []) g.append(el('path', { class: 'bp-hole', d: 'M' + h.map(p => p.join(',')).join('L') + 'Z' }));
      // rooms, largest first so closets and baths sit on top and stay clickable
      const order = f.rooms.map((r, i) => i).sort((a, c) => { const A = f.rooms[a].rect, B = f.rooms[c].rect; return (B[2] - B[0]) * (B[3] - B[1]) - (A[2] - A[0]) * (A[3] - A[1]); });
      const rg = el('g', { class: 'bp-rooms' }); g.append(rg);
      for (const i of order) {
        const r = f.rooms[i], [x1, y1, x2, y2] = r.rect;
        const a = el('rect', { x: x1 + 1.5, y: y1 + 1.5, width: Math.max(1, x2 - x1 - 3), height: Math.max(1, y2 - y1 - 3), class: 'bp-room', 'data-r': f.id + ':' + i });
        if (opts.interactive) { a.setAttribute('tabindex', '0'); a.setAttribute('role', 'button'); a.setAttribute('aria-label', r.n);
          a.addEventListener('click', e => { e.stopPropagation(); opts.onPick?.(f.id, i); });
          a.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); opts.onPick?.(f.id, i); } });
          a.addEventListener('pointerenter', e => { opts.onHover?.(f.id, i, true); hover(f.id, i, true, e); });
          a.addEventListener('pointermove', e => placeTip(e));
          a.addEventListener('pointerleave', () => { opts.onHover?.(f.id, i, false); hover(f.id, i, false); });
          a.addEventListener('focus', () => { opts.onHover?.(f.id, i, true); hover(f.id, i, true); });
          a.addEventListener('blur', () => { opts.onHover?.(f.id, i, false); hover(f.id, i, false); }); }
        rg.append(a); roomEls.set(f.id + ':' + i, { a, r, g });
      }
      const wg = el('g', { class: 'bp-walls' }); g.append(wg);
      for (const w of f.walls) for (const [a, c, d, e, kd] of wallSegs(w)) {
        const ln = el('line', { x1: a, y1: c, x2: d, y2: e, class: w.h ? 'bp-rail' : kd === 'win' ? 'bp-win' : w.ext ? 'bp-ext' : 'bp-int' });
        if (opts.draw) ln.style.setProperty('--len', Math.hypot(d - a, e - c).toFixed(1));
        wg.append(ln);
      }
      const lg = el('g', { class: 'bp-labels' }); g.append(lg);
      for (const i of order.slice().reverse()) {
        const r = f.rooms[i], [x1, y1, x2, y2] = r.rect;
        const t = el('text', { x: (x1 + x2) / 2, y: (y1 + y2) / 2, 'text-anchor': 'middle', 'dominant-baseline': 'central', class: 'bp-name', 'data-r': f.id + ':' + i });
        t.textContent = shortName(r.n); lg.append(t); labels.push({ t, w: x2 - x1, h: y2 - y1, n: t.textContent });
      }
    });
    if (opts.natural) wrap.style.aspectRatio = vb[2] + ' / ' + vb[3];
    if (svg) svg.replaceWith(s); else wrap.prepend(s);
    svg = s; if (!tip.isConnected) wrap.append(tip);
    if (active) setActive(...active.split(':').map((v, j) => j ? +v : v));
    requestAnimationFrame(fit);
  }
  // keep labels a fixed on-screen size whatever the sheet's size, and only name rooms the name fits in
  function fit() {
    if (!svg) return; const r = svg.getBoundingClientRect(); if (!r.width) return;
    const k = Math.min(r.width / vb[2], r.height / vb[3]) || 1, fs = px / k;
    svg.style.fontSize = fs + 'px'; svg.style.setProperty('--k', k); k1 = 1 / k;
    for (const L of labels) { const fits = L.w * k > L.n.length * px * .56 + 8 && L.h * k > px + 6; L.t.classList.toggle('hide', !fits); }
  }
  function hover(fid, i, on, e) {
    const R = roomEls.get(fid + ':' + i); if (!R) return;
    R.a.classList.toggle('hot', on);
    if (on && e) { tip.textContent = R.r.n; tip.classList.add('on'); placeTip(e); } else if (!on) tip.classList.remove('on');
  }
  function placeTip(e) { if (!e || !tip.classList.contains('on')) return; const b = wrap.getBoundingClientRect(); tip.style.transform = `translate(${e.clientX - b.left}px,${e.clientY - b.top - 14}px)`; }
  function setActive(fid, i) {
    roomEls.forEach(R => R.a.classList.remove('on')); svg?.querySelectorAll('.bp-name.on').forEach(t => t.classList.remove('on'));
    active = fid == null ? null : fid + ':' + i; if (!active) return;
    roomEls.get(active)?.a.classList.add('on'); svg?.querySelector('.bp-name[data-r="' + active + '"]')?.classList.add('on');
  }
  function setHover(fid, i, on) { roomEls.get(fid + ':' + i)?.a.classList.toggle('hot', on); }
  // "you are here": a dot and a view cone at plan point (x, y), facing deg (0 = +x on the plan)
  function marker(fid, x, y, deg) {
    if (fid == null) { me?.remove(); me = null; return; }
    const g = groups.get(fid); if (!g) return;
    if (!me || me.parentNode !== g) { me?.remove(); me = el('g', { class: 'bp-me' }); me.append(el('path', { d: 'M0,0 L24,-14 A28,28 0 0 1 24,14 Z' }), el('circle', { r: 6 })); g.append(me); }
    me.setAttribute('transform', `translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${deg.toFixed(1)}) scale(${k1.toFixed(3)})`);
  }
  new ResizeObserver(() => fit()).observe(wrap);
  show(opts.floors || null);
  return { el: wrap, show, setActive, setHover, fit, marker };
}

export function footprint(P) {   // the ground-floor outline, for the plan picker
  const f = [...P.floors].sort((a, b) => a.elev - b.elev)[0], b = bounds(f.polygon), pad = 8;
  const s = el('svg', { viewBox: `${b[0] - pad} ${b[1] - pad} ${b[2] - b[0] + 2 * pad} ${b[3] - b[1] + 2 * pad}`, preserveAspectRatio: 'xMidYMid meet', 'aria-hidden': 'true', class: 'fp-svg' });
  s.append(el('path', { d: 'M' + f.polygon.map(p => p.join(',')).join('L') + 'Z' })); return s;
}

/* shared blueprint styles, injected once */
export const BP_CSS = `
.bp{position:relative;width:100%;height:100%}
.bp svg{display:block;width:100%;height:100%;overflow:visible;font-family:var(--sans,Inter,system-ui,sans-serif)}
.bp-slab{fill:var(--bp-slab,rgba(255,255,255,.05));stroke:none}
.bp-out{fill:none;stroke:var(--bp-dim);stroke-width:1;stroke-dasharray:4 4;vector-effect:non-scaling-stroke}
.bp-hole{fill:var(--bp-hole,rgba(0,0,0,.18));stroke:var(--bp-dim);stroke-width:1;stroke-dasharray:2 3;vector-effect:non-scaling-stroke}
.bp-room{fill:transparent;stroke:none;transition:fill .18s}
.bp[data-i] .bp-room{cursor:pointer}
.bp-room.hot{fill:var(--bp-hot)}
.bp-room.on{fill:var(--star)}
.bp-room:focus{outline:none}.bp-room:focus-visible{fill:var(--bp-hot);stroke:var(--bp-line);stroke-width:2;vector-effect:non-scaling-stroke}
.bp-ext{stroke:var(--bp-line);stroke-width:2.6;stroke-linecap:square;vector-effect:non-scaling-stroke}
.bp-int{stroke:var(--bp-line);stroke-width:1.3;stroke-linecap:square;vector-effect:non-scaling-stroke}
.bp-win{stroke:var(--bp-dim);stroke-width:1;vector-effect:non-scaling-stroke}
.bp-rail{stroke:var(--bp-dim);stroke-width:1;stroke-dasharray:3 3;vector-effect:non-scaling-stroke}
.bp-walls,.bp-labels{pointer-events:none}
.bp-name{fill:var(--bp-text);font-weight:500;letter-spacing:.01em;transition:fill .18s}
.bp-name.hide{display:none}.bp-name.on{fill:#fff;font-weight:600}
.bp-lvl{fill:var(--bp-dim);font-size:1.05em;font-weight:500}
.bp-tip{position:absolute;left:0;top:0;pointer-events:none;white-space:nowrap;font:500 12.5px/1 var(--sans,Inter,system-ui,sans-serif);background:#fff;color:#13202d;padding:6px 9px;border-radius:6px;translate:-50% -100%;opacity:0;transition:opacity .15s;box-shadow:0 6px 18px rgba(8,20,34,.25);z-index:3}
.bp-tip.on{opacity:1}
@media (hover:none){.bp-tip{display:none}}
.bp svg.draw line{stroke-dasharray:var(--len);stroke-dashoffset:var(--len);animation:bpdraw 1s cubic-bezier(.4,.1,.2,1) forwards}
@keyframes bpdraw{to{stroke-dashoffset:0}}
@media (prefers-reduced-motion:reduce){.bp svg.draw line{animation:none;stroke-dashoffset:0}}
`;
export function injectCSS() { if (document.getElementById('bp-css')) return; const s = document.createElement('style'); s.id = 'bp-css'; s.textContent = BP_CSS; document.head.append(s); }
