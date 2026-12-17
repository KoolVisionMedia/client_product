import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import SEO from '../components/SEO';
import { floorPlans } from '../data/floorPlans';
import { planPhoto } from '../data/floorPlanMedia';
import PlanBook, { BOOKLET, type SpreadId } from '../components/floorplans/PlanBook';
import BookletOffer from '../components/floorplans/BookletOffer';
import PlanRooms from '../components/floorplans/PlanRooms';
import PlanGallery from '../components/floorplans/PlanGallery';
import PlanIndex from '../components/floorplans/PlanIndex';
import BuildSteps from '../components/floorplans/BuildSteps';
import Plan3DModal, { warm3D, type Request3D } from '../components/floorplans/Plan3DModal';
import Lightbox, { type LightboxState } from '../components/floorplans/Lightbox';
import { markLive } from '../components/floorplans/FadeImg';
import { EXPLORER_BASE, PLANS, TAG_3D, planById } from '../components/floorplans/content';
import '../components/floorplans/floorplans.css';

/**
 * The Floor Plans page.
 *
 *  1. The title, with the booklet offered beside it (BookletOffer), and the plan book
 *     (PlanBook): one spread per published plan, opened by a cover that swings back on load,
 *     plus the pages that are only in the booklet, where the request form is.
 *  2. Room by room (PlanRooms): the plan as a clickable drawing, each room with a photo.
 *  3. A finished home (PlanGallery): photos and the video tour.
 *  4. The contents of the whole book (PlanIndex) and the ten build phases (BuildSteps).
 *
 * "Step inside in 3D" opens the 3D explorer full screen (Plan3DModal). Only the five plans
 * published here have 3D models on the site; the other four are named, nothing more, and are
 * sent in the booklet on request. See scripts/sync-3d-plans.mjs.
 *
 * /floorplans?plan=harmony opens the book at that plan (the home page shelf links this way);
 * ?plan=booklet opens it at the request form.
 */
const SITE = 'https://www.homefrontbuilderstn.com';

// Only the plans published on this page are described here: the full booklet
// stays gated behind the request form.
// Typed as schema.org FloorPlan, not Product: these are build-on-your-lot designs,
// not shippable retail goods, so Product made Google demand reviews/ratings/offers.
const floorPlansSchema = [
  {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Homefront Builders Custom Home Floor Plans',
    description: 'Custom home floor plans available from Homefront Builders in Clarksville and Middle Tennessee.',
    numberOfItems: floorPlans.length,
    itemListElement: floorPlans.map((p, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      item: {
        '@type': 'FloorPlan',
        name: p.title,
        description: p.description,
        image: `${SITE}${p.exterior}`,
        layoutImage: `${SITE}${p.blueprints[0]}`,
        numberOfBedrooms: p.beds,
        numberOfBathroomsTotal: p.baths,
        floorSize: {
          '@type': 'QuantitativeValue',
          value: Number(p.sqft.replace(/,/g, '')),
          unitCode: 'FTK',
          unitText: 'sq ft',
        },
      },
    })),
  },
];

const FIRST = PLANS[0].id;

// Runs before the page's scripts: when the address asks for another plan, keep the first
// plan's words out of sight until the book has turned to the right one (floorplans.css).
const WAIT_SCRIPT = `try{var q=new URLSearchParams(location.search).get('plan'),d=document.documentElement;if(q&&q!=='${FIRST}'){d.setAttribute('data-fp-wait','');setTimeout(function(){d.removeAttribute('data-fp-wait')},6000)}}catch(e){}`;

export default function Floorplans() {
  const [spread, setSpread] = useState<SpreadId>(FIRST);
  const [planId, setPlanId] = useState(FIRST);
  const [request, setRequest] = useState<Request3D | null>(null);
  const [lightbox, setLightbox] = useState<LightboxState | null>(null);
  const [focusForm, setFocusForm] = useState(0);
  const bookRef = useRef<HTMLDivElement>(null);
  const opens = useRef(0);
  const plan = planById(planId) ?? PLANS[0];

  /** Turn the book. The plan-specific sections below follow whichever plan was shown last. */
  const turnTo = useCallback((to: SpreadId) => {
    if (to !== BOOKLET && !planById(to)) return;
    setSpread(to);
    if (to !== BOOKLET) setPlanId(to);
    const url = new URL(window.location.href);
    if (to === FIRST) url.searchParams.delete('plan');
    else url.searchParams.set('plan', to);
    window.history.replaceState(window.history.state, '', url);
  }, []);

  // Open at the plan the address asks for, before the first paint.
  useLayoutEffect(() => {
    const asked = new URLSearchParams(window.location.search).get('plan');
    if (asked && asked !== FIRST) turnTo(asked);
    document.documentElement.removeAttribute('data-fp-wait');
  }, [turnTo]);

  useEffect(() => {
    markLive();
    // On a computer, fetch the 3D explorer's code for the first plan while the page is idle.
    if (!window.matchMedia('(pointer: fine)').matches) return;
    const t = window.setTimeout(() => {
      const asked = new URLSearchParams(window.location.search).get('plan');
      warm3D(asked && planById(asked) ? asked : FIRST, TAG_3D);
    }, 3500);
    return () => window.clearTimeout(t);
  }, []);

  /** Bring the book into view, unless all of it already is (the offer beside the title sits right above it). */
  const toBook = () => {
    const el = bookRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    if (r.top >= 72 && r.bottom <= window.innerHeight) return;
    const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' });
  };
  const showPlan = (id: string) => {
    turnTo(id);
    toBook();
  };
  const showBooklet = () => {
    turnTo(BOOKLET);
    setFocusForm((n) => n + 1);
    toBook();
  };

  const open3D = (id: string, room?: string) => setRequest({ planId: id, room, n: ++opens.current });
  const warm = useCallback((id: string) => warm3D(id, TAG_3D), []);

  const openPhoto = (id: string, index: number) => {
    const p = planById(id);
    if (!p) return;
    setLightbox({
      label: `${p.name}: photos of a finished home`,
      index,
      items: p.photos.map((ph) => ({
        kind: 'image',
        src: planPhoto(id, ph.n, 1600),
        srcSet: `${planPhoto(id, ph.n, 800)} 800w, ${planPhoto(id, ph.n, 1600)} 1600w`,
        alt: ph.caption,
        caption: ph.caption,
      })),
    });
  };
  const openFilm = (id: string) => {
    const p = planById(id);
    if (!p?.film) return;
    setLightbox({ label: `${p.name}: video tour`, index: 0, items: [{ kind: 'video', src: p.film.src, poster: p.film.poster, caption: p.film.caption }] });
  };
  const openSheet = (id: string, index: number) => {
    const p = planById(id);
    if (!p) return;
    setLightbox({
      label: `${p.name}: printed plan sheets`,
      index,
      items: p.sheets.map((s) => ({ kind: 'image', src: s.src, alt: `${p.name}: ${s.label}`, caption: `${p.name}: ${s.label}`, paper: true })),
    });
  };
  const openHandout = () =>
    setLightbox({
      label: 'Steps to building',
      index: 0,
      items: [{ kind: 'image', src: '/assets/floorplans/steps-to-building-image.webp', alt: 'The Homefront steps to building handout', paper: true }],
    });

  return (
    <div className="fp">
      <SEO
        title="Custom Home Floor Plans"
        description="Explore Homefront Builders' custom floor plans — the Cypress, Dogwood, Harmony, Magnolia, and Myrtle. Stunning exteriors, highly functional layouts."
        path="/floorplans"
        schema={floorPlansSchema}
      />

      <section className="fp-stage" aria-labelledby="fp-h1">
        <div className="fp-wrap">
          <header className="fp-intro">
            <div className="fp-intro-text">
              <h1 id="fp-h1">Floor plans you can step inside</h1>
              <p>Turn the pages, walk through each home in 3D, then see it built.</p>
            </div>
            <BookletOffer onRequest={showBooklet} />
          </header>
          <script dangerouslySetInnerHTML={{ __html: WAIT_SCRIPT }} />
          <div ref={bookRef} className="fp-book-anchor">
            <PlanBook
              spread={spread}
              still={!!request || !!lightbox}
              onTurn={turnTo}
              onOpen3D={open3D}
              onWarm3D={warm}
              onOpenPhoto={openPhoto}
              onSeeRooms={() => document.getElementById('rooms')?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' })}
              focusForm={focusForm}
            />
          </div>
        </div>
      </section>

      <PlanRooms plan={plan} onPlan={turnTo} onOpenRoom={open3D} onOpenSheet={openSheet} />
      <PlanGallery plan={plan} onOpenPhoto={openPhoto} onOpenFilm={openFilm} />
      <PlanIndex onPlan={showPlan} onBooklet={showBooklet} />
      <BuildSteps onOpenHandout={openHandout} />

      <footer className="fp-fine">
        <div className="fp-wrap">
          <p>
            The 3D models, and the pictures and room drawings made from them, are illustrations to help you picture each home.
            They are approximate, not exact: room sizes, layouts, finishes and furnishings may differ from the finished home. The
            official floor plan is the final word.
          </p>
          <a href="https://koolvisiondesign.com" target="_blank" rel="noopener" className="fp-credit">
            <img src={`${EXPLORER_BASE}img/kvd-logo.png`} alt="" height={19} loading="lazy" decoding="async" />
            3D plan experience designed by Kool Vision Design
          </a>
        </div>
      </footer>

      <Plan3DModal
        request={request}
        onClose={() => setRequest(null)}
        onRequestBooklet={() => {
          setRequest(null);
          showBooklet();
        }}
        onPlanChange={turnTo}
      />
      <Lightbox state={lightbox} onIndex={(index) => setLightbox((s) => (s ? { ...s, index } : s))} onClose={() => setLightbox(null)} />
    </div>
  );
}
