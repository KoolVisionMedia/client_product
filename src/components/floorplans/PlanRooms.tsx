import { useEffect, useRef, useState } from 'react';
import ButtonGlow from '../ui/ButtonGlow';
import FadeImg from './FadeImg';
import { EXPLORER_BASE, PLANS, TAG_3D, type Plan } from './content';

/**
 * "Room by room": the plan as a drawing you can click.
 *
 * The drawing is made in the browser by the 3D explorer's own plan module
 * (public/plans-3d/plansvg.js) from the same wall and room data the 3D model is built from,
 * so the sheet, the room list and the model always agree. Both files are fetched only when
 * this section is about to scroll into view, and are the very files the explorer uses, so
 * opening the 3D afterwards finds them already cached.
 *
 * The room list underneath is ordinary HTML: it is in the prerendered page and works on its
 * own if the drawing can't load.
 */
type Sheet = {
  el: HTMLElement;
  setActive: (floorId: string | null, room?: number) => void;
  setHover: (floorId: string, room: number, on: boolean) => void;
};
type PlanSvg = { planSheet: (plan: unknown, opts: Record<string, unknown>) => Sheet; injectCSS: () => void };

const modules = new Map<string, Promise<unknown>>();
function load(file: string) {
  // A full address, so the dev server leaves this as a plain browser import of a public file.
  const url = new URL(`${EXPLORER_BASE}${file}?v=${TAG_3D}`, window.location.href).href;
  let mod = modules.get(url);
  if (!mod) {
    mod = import(/* @vite-ignore */ url);
    mod.catch(() => modules.delete(url));
    modules.set(url, mod);
  }
  return mod;
}

type Props = {
  plan: Plan;
  onPlan: (planId: string) => void;
  onOpenRoom: (planId: string, roomId: string) => void;
  onOpenSheet: (planId: string, index: number) => void;
};

export default function PlanRooms({ plan, onPlan, onOpenRoom, onOpenSheet }: Props) {
  const [picked, setPicked] = useState({ plan: plan.id, f: 0, i: 0 });
  const sel = picked.plan === plan.id ? picked : { plan: plan.id, f: 0, i: 0 };
  const floor = plan.floors[sel.f];
  const room = floor.rooms[sel.i];

  const [near, setNear] = useState(false);
  const [stacked, setStacked] = useState(false);
  const [state, setState] = useState<'idle' | 'drawn' | 'failed'>('idle');
  const [hot, setHot] = useState<string | null>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<{ plan: string; sheet: Sheet } | null>(null);

  // Start fetching the drawing a little before the section scrolls into view.
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || near) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) setNear(true);
      },
      { rootMargin: '700px 0px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [near]);

  // Two-story plans stack their floors on narrow screens.
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 719px)');
    const sync = () => setStacked(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  // Draw the sheet for this plan.
  useEffect(() => {
    if (!near) return;
    let dead = false;
    Promise.all([load('plansvg.js'), load(`plans/${plan.id}.js`)])
      .then(([svg, mod]) => {
        const host = hostRef.current;
        if (dead || !host) return;
        const { planSheet, injectCSS } = svg as PlanSvg;
        injectCSS();
        const floorIndex = (floorId: string) => Math.max(0, plan.floors.findIndex((f) => f.id === floorId));
        const sheet = planSheet((mod as { PLAN: unknown }).PLAN, {
          interactive: true,
          label: 11,
          natural: true,
          stack: stacked,
          draw: !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
          onPick: (floorId: string, i: number) => setPicked({ plan: plan.id, f: floorIndex(floorId), i }),
          onHover: (floorId: string, i: number, on: boolean) => setHot(on ? `${floorIndex(floorId)}:${i}` : null),
        });
        host.replaceChildren(sheet.el);
        sheetRef.current = { plan: plan.id, sheet };
        setState('drawn');
        setHot(null);
      })
      .catch(() => !dead && setState('failed'));
    return () => {
      dead = true;
    };
  }, [near, plan, stacked]);

  // Keep the chosen room lit on the drawing.
  useEffect(() => {
    const s = sheetRef.current;
    if (state === 'drawn' && s?.plan === plan.id) s.sheet.setActive(floor.id, sel.i);
  }, [state, plan.id, floor.id, sel.i, stacked]);

  const hover = (f: number, i: number, on: boolean) => {
    const s = sheetRef.current;
    if (s?.plan === plan.id) s.sheet.setHover(plan.floors[f].id, i, on);
  };

  const photo = EXPLORER_BASE + room.photo;

  return (
    <section ref={sectionRef} id="rooms" className="fp-sec fp-rooms" aria-labelledby="fp-rooms-h">
      <div className="fp-wrap">
        <header className="fp-head">
          <div>
            <h2 id="fp-rooms-h">{plan.name}, room by room</h2>
            <p>Pick a room on the plan to see it in a finished home, then open that room in 3D.</p>
          </div>
          <div className="fp-switch" role="group" aria-label="Plan shown below">
            {PLANS.map((p) => (
              <button key={p.id} type="button" aria-pressed={p.id === plan.id} onClick={() => onPlan(p.id)}>
                {p.short}
              </button>
            ))}
          </div>
        </header>

        <div className="fp-rooms-grid">
          <div className="fp-sheet" data-state={state} data-floors={plan.floors.length}>
            <div ref={hostRef} className="fp-sheet-host" />
            {state !== 'drawn' && (
              <p className="fp-sheet-wait">
                {state === 'failed' ? 'The drawing could not load. The rooms are listed below.' : 'Drawing the plan'}
              </p>
            )}
            <p className="fp-sheet-note">
              {plan.name}: {plan.sqft} sq ft, {plan.beds} bedrooms, {plan.baths} baths. Drawn from the 3D model, so sizes are approximate.
            </p>
          </div>

          <article className="fp-room" aria-live="polite">
            <figure>
              <div className="fp-room-photo">
                <FadeImg key={photo} src={photo} alt={`${room.name} in ${plan.shownAt}`} loading="lazy" decoding="async" />
              </div>
              {room.caption && <figcaption>{room.caption}</figcaption>}
            </figure>
            <p className="fp-room-floor">{floor.label}</p>
            <h3>{room.name}</h3>
            <p className="fp-room-desc">{room.desc}</p>
            <button type="button" className="fp-btn fp-btn--gold btn-glow" onClick={() => onOpenRoom(plan.id, room.id)}>
              <ButtonGlow />
              Open this room in 3D
            </button>
          </article>
        </div>

        <div className="fp-roomlist">
          {plan.floors.map((f, fi) => (
            <div key={f.id}>
              <h3>{f.label}</h3>
              <ul>
                {f.rooms.map((r, i) => (
                  <li key={r.id}>
                    <button
                      type="button"
                      aria-pressed={sel.f === fi && sel.i === i}
                      data-hot={hot === `${fi}:${i}` ? '' : undefined}
                      onClick={() => setPicked({ plan: plan.id, f: fi, i })}
                      onPointerEnter={() => hover(fi, i, true)}
                      onPointerLeave={() => hover(fi, i, false)}
                    >
                      {r.name}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="fp-prints">
          <h3>The printed sheets</h3>
          <ul>
            {plan.sheets.map((s, i) => (
              <li key={s.src}>
                <button type="button" onClick={() => onOpenSheet(plan.id, i)}>
                  <img src={s.thumb} alt="" width={s.thumbW} height={300} loading="lazy" decoding="async" />
                  <span>{s.label}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
