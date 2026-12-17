// Copies the 3D plan explorer into public/plans-3d so the Floor Plans page can open it.
//
// The explorer is built in its own repository (KoolVisionMedia/homefront-3d-plans). This script
// brings a copy of it into the site, limited to the plans published on the site: the other plans
// stay in the booklet people request, so their files are never copied here.
//
//   node scripts/sync-3d-plans.mjs <path to a checkout of homefront-3d-plans>
//
// What stays in this repository and is never overwritten: public/plans-3d/site.css (the site's
// colours and fonts), public/plans-3d/embed.js (talks to the Floor Plans page) and
// public/plans-3d/vendor (three.js, GSAP and N8AO, served from the site instead of a CDN).
// Every change made to the explorer's own files is listed below as a patch; if the explorer
// changes so that a patch no longer applies, the script stops and names it.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const PUBLIC_PLANS = ['cypress', 'dogwood', 'harmony', 'magnolia', 'myrtle'];

const here = path.dirname(fileURLToPath(import.meta.url));
const src = process.argv[2] && path.resolve(process.argv[2]);
const dest = path.resolve(here, '../public/plans-3d');
if (!src || !fs.existsSync(path.join(src, 'explorer.html'))) {
  console.error('Usage: node scripts/sync-3d-plans.mjs <path to homefront-3d-plans>');
  process.exit(1);
}

const read = (f) => fs.readFileSync(path.join(src, f), 'utf8');
const write = (f, text) => {
  fs.mkdirSync(path.dirname(path.join(dest, f)), { recursive: true });
  fs.writeFileSync(path.join(dest, f), text);
};
const copy = (f) => {
  fs.mkdirSync(path.dirname(path.join(dest, f)), { recursive: true });
  fs.copyFileSync(path.join(src, f), path.join(dest, f));
};
/** Replace `find` (which must be there exactly `count` times) with `to`. */
function patch(text, label, find, to, count = 1) {
  const n = text.split(find).length - 1;
  if (n !== count) throw new Error(`Patch "${label}" expected ${count} match(es), found ${n}. The explorer changed: update scripts/sync-3d-plans.mjs.`);
  return text.split(find).join(to);
}

const html0 = read('explorer.html');
const tag = html0.match(/app\.js\?v=([\w-]+)/)?.[1];
if (!tag) throw new Error('No cache tag (app.js?v=...) found in explorer.html');

/* ---------- the explorer's code ---------- */
let app = read('app.js');
app = patch(app, 'published plans only',
  "const PLAN_IDS = ['cypress', 'dogwood', 'harmony', 'magnolia', 'myrtle', 'acacia', 'sycamore', 'sycamore2', 'hickory'];",
  `const PLAN_IDS = ${JSON.stringify(PUBLIC_PLANS).replace(/"/g, "'").replace(/,/g, ', ')};`);
app = patch(app, 'seal links back to the Floor Plans page',
  "$('sealLink').href = 'index.html' + (PLAN_ID ? '?plan=' + PLAN_ID : '');",
  "$('sealLink').href = '/floorplans' + (PLAN_ID ? '?plan=' + PLAN_ID : '');");
app = patch(app, 'plan menu links back to the Floor Plans page',
  `'<a class="all" href="index.html?plan=' + PLAN_ID + '">Compare all floor plans</a>'`,
  `'<a class="all" href="/floorplans?plan=' + PLAN_ID + '">Back to all floor plans</a>'`);
write('app.js', app);
for (const f of ['engine.js', 'exterior.js', 'plansvg.js']) copy(f);

/* ---------- plans, and only the photos those plans use ---------- */
fs.rmSync(path.join(dest, 'plans'), { recursive: true, force: true });
fs.rmSync(path.join(dest, 'img'), { recursive: true, force: true });
let refs = html0 + app + read('engine.js') + read('exterior.js') + read('plansvg.js');
for (const id of PUBLIC_PLANS) { copy(`plans/${id}.js`); refs += read(`plans/${id}.js`); }
const images = [...new Set(refs.match(/img\/[\w./-]+\.(?:jpe?g|png|webp|svg)/g) || [])].sort();
for (const f of images) {
  if (fs.existsSync(path.join(src, f))) copy(f);
  else console.warn('  missing image, skipped:', f);
}

/* ---------- furniture models and textures ---------- */
for (const dir of ['models', 'tex']) {
  fs.rmSync(path.join(dest, dir), { recursive: true, force: true });
  for (const f of fs.readdirSync(path.join(src, dir))) {
    // a brick scan belongs to one plan: skip those of plans that are not published here
    const brick = f.match(/^brick-(\w+)\.webp$/)?.[1];
    if (brick && !PUBLIC_PLANS.includes(brick) && !new RegExp(`brickId: '${brick}'`).test(refs)) continue;
    copy(`${dir}/${f}`);
  }
}

/* ---------- the page ---------- */
let html = html0;
html = patch(html, 'title', '<title>Homefront Floor Plans in 3D</title>',
  '<title>Homefront Builders floor plans in 3D</title>\n<meta name="robots" content="noindex">\n<link rel="canonical" href="https://www.homefrontbuilderstn.com/floorplans">');
// fonts come from the site, not Google
html = patch(html, 'Google Fonts preconnect', '<link rel="preconnect" href="https://fonts.googleapis.com">\n', '');
html = patch(html, 'Google Fonts stylesheet',
  '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Playfair+Display:wght@400;500;600&display=swap">\n', '');
// three.js, GSAP and N8AO are served from the site (public/plans-3d/vendor) instead of a CDN
html = patch(html, 'import map',
  '<script type="importmap">{"imports":{"three":"https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js","three/addons/":"https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/","three/examples/jsm/":"https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/","postprocessing":"https://cdn.jsdelivr.net/npm/postprocessing@6.35.6/build/index.js","n8ao":"https://cdn.jsdelivr.net/npm/n8ao@1.9.4/dist/N8AO.js"}}</script>',
  // an unpublished plan id never reaches the explorer; this runs before anything is fetched
  `<script>(()=>{const p=new URLSearchParams(location.search).get('plan');if(!${JSON.stringify(PUBLIC_PLANS)}.includes(p))location.replace('/floorplans')})()</script>\n` +
  '<script type="importmap">{"imports":{"three":"./vendor/three/three.module.min.js","three/addons/":"./vendor/three/jsm/","three/examples/jsm/":"./vendor/three/jsm/","postprocessing":"./vendor/postprocessing-pass.js","n8ao":"./vendor/n8ao/N8AO.js"}}</script>');
html = patch(html, 'CDN preconnects',
  '<link rel="preconnect" href="https://cdn.jsdelivr.net" crossorigin>\n<link rel="preconnect" href="https://cdnjs.cloudflare.com" crossorigin>\n', '');
html = patch(html, 'three.js preload', 'href="https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js"', 'href="vendor/three/three.module.min.js"');
html = html.split('href="https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/').join('href="vendor/three/jsm/');
html = patch(html, 'GSAP', '<script src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/gsap.min.js"></script>',
  `<script src="embed.js?v=${tag}"></script>\n<script src="vendor/gsap.min.js"></script>`);
html = patch(html, 'site styles', '</style>\n</head>', `</style>\n<link rel="stylesheet" href="site.css?v=${tag}">\n</head>`);
if (/https:\/\/(cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com|fonts\.g)/.test(html)) throw new Error('explorer.html still loads something from a CDN');

/* ---------- what the Floor Plans page needs to know about each plan ----------
   Names, room lists, descriptions and photo captions come straight from the explorer's plan
   files, so the page and the 3D model always say the same thing. */
const SITE_LAYER = 's1';   // bump when site.css or embed.js change without a new explorer version
const stripEm = (s) => String(s || '').replace(/<\/?em>/g, '');
const pagePlans = {};
for (const id of PUBLIC_PLANS) {
  const mod = await import('data:text/javascript;base64,' + Buffer.from(read(`plans/${id}.js`)).toString('base64'));
  const P = mod.PLAN;
  pagePlans[id] = {
    name: P.name,
    short: P.short,
    sqft: P.sqft,
    beds: P.beds,
    baths: P.baths,
    garage: P.garage,
    statement: stripEm(P.hero?.title),
    lede: stripEm(P.editorial?.lede),
    shownAt: P.shownAt || '',
    back: !!P.exterior?.back,
    styles: (P.elevations || []).length,
    floors: P.floors.map((f) => ({
      id: f.id,
      label: f.label,
      desc: stripEm(f.copy?.desc),
      rooms: f.rooms.map((r) => ({ id: r.id, name: r.n, desc: r.d || '', photo: r.p || '', caption: r.c || '' })),
    })),
  };
}
html = html.split(`embed.js?v=${tag}`).join(`embed.js?v=${tag}-${SITE_LAYER}`).split(`site.css?v=${tag}`).join(`site.css?v=${tag}-${SITE_LAYER}`);
write('explorer.html', html);
write('version.json', JSON.stringify({ tag, siteLayer: SITE_LAYER, plans: PUBLIC_PLANS, syncedFrom: 'KoolVisionMedia/homefront-3d-plans' }, null, 2) + '\n');
fs.writeFileSync(path.resolve(here, '../src/data/plans3d.json'), JSON.stringify({ tag, plans: pagePlans }, null, 2) + '\n');

const size = (dir) => fs.readdirSync(path.join(dest, dir)).reduce((n, f) => n + fs.statSync(path.join(dest, dir, f)).size, 0);
console.log(`Synced the 3D explorer (cache tag ${tag}) for: ${PUBLIC_PLANS.join(', ')}`);
console.log(`  ${images.length} photos (${(size('img') / 1e6).toFixed(1)} MB), models ${(size('models') / 1e6).toFixed(1)} MB, textures ${(size('tex') / 1e6).toFixed(1)} MB`);
console.log('  Wrote src/data/plans3d.json (plan facts, rooms and captions for the Floor Plans page).');
