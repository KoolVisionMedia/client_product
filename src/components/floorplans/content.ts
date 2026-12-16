import plans3d from '../../data/plans3d.json';
import { floorPlans } from '../../data/floorPlans';
import { planMedia } from '../../data/floorPlanMedia';

/**
 * Everything the Floor Plans page says about a plan, gathered in one place.
 *
 *  - plans3d.json is written by scripts/sync-3d-plans.mjs from the 3D explorer's own plan
 *    files (names, facts, rooms, room photos and captions), so the page and the 3D model
 *    always agree. Don't edit it by hand: re-run the script.
 *  - floorPlans.ts / floorPlanMedia.ts hold what only this site has: the finished-home
 *    gallery, the video tour and the printed plan sheets.
 */
export type PlanRoom = { id: string; name: string; desc: string; photo: string; caption: string };
export type PlanFloor3D = { id: string; label: string; desc: string; rooms: PlanRoom[] };
export type Plan = {
  id: string;
  name: string;
  short: string;
  sqft: string;
  beds: string;
  baths: string;
  garage: string;
  kind: string;
  statement: string;
  lede: string;
  shownAt: string;
  floors: PlanFloor3D[];
  roomCount: number;
  /** stills rendered from the 3D model: the house from the street, and with the roof off */
  stills: { outside: string; inside: string };
  photos: { caption: string; n: number }[];
  photosNote: string;
  film?: { src: string; poster: string; caption: string; portrait?: boolean };
  sheets: { src: string; thumb: string; thumbW: number; label: string }[];
};

/** The version tag of the vendored 3D explorer (cache-busts its files). */
export const TAG_3D: string = plans3d.tag;
export const EXPLORER_BASE = '/plans-3d/';

const still = (id: string, view: 'outside' | 'inside') => `/assets/floorplans/stills/${id}-${view}`;

/** Widths of the 300px-tall previews of the printed sheets (public/assets/floorplans/sheets). */
const SHEET_W: Record<string, number> = {
  cypress_render: 352, cypress_main_fp: 232,
  dogwood_render_f1: 352, dogwood_render_f2: 330, dogwood_main_fp2: 240, dogwood_upper_fp2: 240,
  harmony_render_f1: 352, harmony_render_f2: 330, harmony_main_fp2: 240, harmony_fp2: 240,
  magnolia_render_f1: 330, magnolia_render_f2: 330, magnolia_main_fp2: 240, magnolia_upper_fp2: 240,
  myrtle_render_f1: 330, myrtle_render_f2: 330, myrtle_main_fp2: 240, myrtle_upper_fp2: 240,
};
/** A sheet with its small preview; a sheet without one shows the full drawing instead. */
const sheet = (src: string, label: string) => {
  const name = src.slice(src.lastIndexOf('/') + 1).replace(/\.[a-z]+$/, '');
  const w = SHEET_W[name];
  return { src, label, thumb: w ? `/assets/floorplans/sheets/${name}-300.webp` : src, thumbW: w ?? 300 };
};

export const PLANS: Plan[] = floorPlans.map((fp) => {
  const p3 = (plans3d.plans as Record<string, (typeof plans3d.plans)['cypress']>)[fp.id];
  const media = planMedia[fp.id];
  const levels = p3.floors.map((f) => f.label);
  return {
    id: fp.id,
    name: p3.name,
    short: p3.short,
    sqft: p3.sqft,
    beds: p3.beds,
    baths: p3.baths,
    garage: p3.garage,
    kind: media.kind,
    statement: p3.statement,
    lede: p3.lede,
    shownAt: p3.shownAt,
    floors: p3.floors,
    roomCount: p3.floors.reduce((n, f) => n + f.rooms.length, 0),
    stills: { outside: still(fp.id, 'outside'), inside: still(fp.id, 'inside') },
    photos: media.photos.map((caption, n) => ({ caption, n })),
    photosNote: media.photosNote,
    film: media.film,
    sheets: [
      ...fp.plans.map((src, i) => sheet(src, `${levels[i] ?? `Level ${i + 1}`}, furnished plan`)),
      ...fp.blueprints.map((src, i) => sheet(src, `${levels[i] ?? `Level ${i + 1}`}, measured drawing`)),
    ],
  };
});

export const PLAN_IDS = PLANS.map((p) => p.id);
export const planById = (id: string | null | undefined) => PLANS.find((p) => p.id === id);

/**
 * The plans that are only in the booklet. Name and size are a teaser; their drawings, photos
 * and 3D models are deliberately not on the site (people request the booklet to see them).
 */
export const BOOKLET_ONLY = [
  { name: 'The Hickory', sqft: '3,018', beds: '3' },
  { name: 'The Sycamore', sqft: '3,050', beds: '4' },
  { name: 'The Sycamore 2', sqft: '3,150', beds: '5' },
  { name: 'The Acacia', sqft: '4,273', beds: '5 to 6' },
];

/** From first meeting to move-in day. */
export const BUILD_PHASES = [
  { title: 'Initial Discovery & Consultation', text: 'We meet to discuss your lifestyle, vision, timeline, and budget. This step establishes the foundation for your custom design goals and target layout.' },
  { title: 'Lot & Site Evaluation', text: "Our team analyzes your home site's topography, orientation, utilities, and soil conditions to optimize the placement of your preferred floorplan." },
  { title: 'Architectural Design & Floorplan Selection', text: 'We customize your selected plan (such as The Cypress or The Magnolia) or draw a fully custom layout, optimizing room flows and sightlines.' },
  { title: 'Detailed Specifications & Estimating', text: 'We map out every finish selection, paint color, appliance tier, and electrical outline to prepare a highly precise build cost estimate.' },
  { title: 'Permits & Groundbreaking', text: 'Once contracts are signed and permits are secured, our excavation crew breaks ground, readying the site for the structural foundation.' },
  { title: 'Framing & Structural Shell', text: 'Watch your walls and roof rise. We frame the home using premium lumber, install structural sheathing, and dry-in the roof deck.' },
  { title: 'Rough-Ins & Core Infrastructure', text: 'We pull all the electrical wiring, run HVAC ductwork, layout PEX plumbing lines, and complete pre-drywall structural/municipal inspections.' },
  { title: 'Insulation & Drywall', text: 'We install high-efficiency thermal insulation and hang and tape drywall, instantly transforming the framed structure into distinct rooms.' },
  { title: 'Interior Trim & Fine Finish Selections', text: 'Craftsmen install your doors, baseboards, custom cabinetry, tiling, countertops, and lay down wood floors. Detail work shines here.' },
  { title: 'The Keys & Final Handover', text: 'After a thorough detailing clean and professional walkthrough with you, we finalize the warranty binder and hand you your new custom keys!' },
];

export const PHONE = { label: '(931) 221-2566', href: 'tel:9312212566' };

/** GA4 event, when analytics is on the page. */
export function track(event: string, params: Record<string, string | number> = {}) {
  try {
    (window as unknown as { gtag?: (...a: unknown[]) => void }).gtag?.('event', event, params);
  } catch {
    /* analytics must never break the page */
  }
}
