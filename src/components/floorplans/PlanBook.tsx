import { useEffect, useLayoutEffect, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from 'react';
import { Box, Check, ChevronLeft, ChevronRight, Images, Lock } from 'lucide-react';
import ButtonGlow from '../ui/ButtonGlow';
import { planPhoto } from '../../data/floorPlanMedia';
import { sendToFrontDesk } from '../../lib/frontDesk';
import { BOOKLET_ONLY_COUNT, PHONE, PLANS, planById, track, type Plan } from './content';

/**
 * The plan book: the top of the Floor Plans page.
 *
 * One open book. Each published plan is a spread (picture on the left page, facts on the
 * right), the index tabs along the top turn to a plan, and the last tab turns to the pages
 * that are only in the printed booklet, where the request form is.
 *
 *  - On load the cover swings open (a CSS animation, so it runs before the scripts arrive).
 *  - Turning to another spread flips one leaf across the spine: the leaf carries the page
 *    being left on its front and the page being arrived at on its back.
 *  - On phones and short screens the book is a single page, and the old page turns away.
 *  - Only transform and opacity animate (no blur, filters or masks: see RusticPines.tsx).
 *    Reduced-motion visitors get the open book and instant page changes.
 */
export type SpreadId = string; // a plan id, or 'booklet'
export const BOOKLET = 'booklet';
const ORDER: SpreadId[] = [...PLANS.map((p) => p.id), BOOKLET];

/** Must match the single-page media query in floorplans.css. */
const SHEET_QUERY = '(max-width: 959px), (max-height: 599px)';

type View = 'inside' | 'outside' | 'photo';
type Turn = { from: SpreadId; to: SpreadId; dir: 'fwd' | 'back'; sheet: boolean; key: number };
type LeadState = { status: 'idle' | 'loading' | 'success' | 'error'; email: string };

type Props = {
  spread: SpreadId;
  /** true while something covers the page (the 3D window, a photo): change pages without the turn */
  still?: boolean;
  onTurn: (to: SpreadId) => void;
  onOpen3D: (planId: string) => void;
  onWarm3D: (planId: string) => void;
  onOpenPhoto: (planId: string, index: number) => void;
  onSeeRooms: () => void;
  /** set when something outside the book asked for the booklet pages: focus the form on arrival */
  focusForm: number;
};

export default function PlanBook({ spread, still = false, onTurn, onOpen3D, onWarm3D, onOpenPhoto, onSeeRooms, focusForm }: Props) {
  const [current, setCurrent] = useState<SpreadId>(spread);
  const [turn, setTurn] = useState<Turn | null>(null);
  const [opened, setOpened] = useState(false);
  // every plan opens on the house from the street (the owner's choice); the pick then carries from plan to plan
  const [view, setView] = useState<View>('outside');
  const [lead, setLead] = useState<LeadState>({ status: 'idle', email: '' });
  const openedRef = useRef(false);
  const turnRef = useRef<Turn | null>(null);
  const currentRef = useRef(current);
  const turnCount = useRef(0);
  const formRef = useRef<HTMLFormElement>(null);
  const tabsRef = useRef<HTMLDivElement>(null);
  const bookRef = useRef<HTMLDivElement>(null);
  const coverRef = useRef<HTMLDivElement>(null);
  const stillRef = useRef(still);
  const refocus = useRef(false);
  turnRef.current = turn;
  currentRef.current = current;
  stillRef.current = still;

  // Reduced motion: no cover to wait for.
  useLayoutEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      openedRef.current = true;
      setOpened(true);
    }
  }, []);

  // The page asked for another spread: turn to it.
  useLayoutEffect(() => {
    const active = turnRef.current;
    const from = active ? active.to : currentRef.current; // mid-turn: land the running turn first
    if (from === spread) return;
    const book = bookRef.current;
    const box = book?.getBoundingClientRect();
    const unseen = !box || box.bottom < 0 || box.top > window.innerHeight;
    // keyboard focus inside a page that is about to change moves to the new page's heading
    refocus.current = !!book && book.contains(document.activeElement);
    if (!openedRef.current || stillRef.current || unseen || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setCurrent(spread);
      setTurn(null);
      return;
    }
    setCurrent(from);
    setTurn({
      from,
      to: spread,
      dir: ORDER.indexOf(spread) > ORDER.indexOf(from) ? 'fwd' : 'back',
      sheet: window.matchMedia(SHEET_QUERY).matches,
      key: ++turnCount.current,
    });
  }, [spread]);

  useEffect(() => {
    if (turn || !refocus.current) return;
    refocus.current = false;
    bookRef.current?.querySelector<HTMLElement>('.fp-page--right [data-focus]')?.focus({ preventScroll: true });
  }, [current, turn]);

  const land = () => {
    const t = turnRef.current;
    if (!t) return;
    setCurrent(t.to);
    setTurn(null);
  };
  // Safety net: if the animation never reports its end (tab in the background), land anyway.
  useEffect(() => {
    if (!turn) return;
    const t = window.setTimeout(land, 1400);
    return () => window.clearTimeout(t);
  }, [turn]);

  // The cover has swung open. Its animation is CSS, so it may already be over by the time the
  // page's scripts arrive.
  const finishOpening = () => {
    openedRef.current = true;
    setOpened(true);
  };
  useEffect(() => {
    if (opened) return;
    const running = coverRef.current?.getAnimations?.() ?? [];
    if (running.length && running.every((a) => a.playState === 'finished')) {
      finishOpening();
      return;
    }
    const t = window.setTimeout(finishOpening, 3200);
    return () => window.clearTimeout(t);
  }, [opened]);

  // Asked for from elsewhere on the page: put the cursor in the form once the pages have landed.
  useEffect(() => {
    if (!focusForm || turn || current !== BOOKLET) return;
    if (!window.matchMedia('(pointer: fine)').matches) return;
    formRef.current?.querySelector<HTMLInputElement>('input[name="name"]')?.focus({ preventScroll: true });
  }, [focusForm, turn, current]);

  // Keep the chosen tab in view on phones, where the tabs scroll sideways.
  useEffect(() => {
    const row = tabsRef.current;
    const tab = row?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (!row || !tab || row.scrollWidth <= row.clientWidth) return;
    row.scrollTo({ left: tab.offsetLeft - (row.clientWidth - tab.offsetWidth) / 2, behavior: 'smooth' });
  }, [spread]);

  const deskSent = useRef('');
  const submitLead = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const email = String(formData.get('email') ?? '');
    setLead({ status: 'loading', email });
    formData.append('access_key', '6734d3d0-0e39-4112-b5b6-3247d6699948');
    formData.append('subject', `Floor Plan Booklet Request - ${formData.get('name')}`);
    formData.append('from_name', 'Homefront Builders Website');
    formData.append('Request Type', 'Floor Plan Booklet Request');
    formData.append('Requested Via', 'Floorplans page');
    if (email) formData.append('replyto', email);
    try {
      // The front desk hears about a request once, even when the visitor has to press send again.
      const who = ['name', 'email', 'phone'].map((k) => String(formData.get(k) ?? '')).join('|');
      if (deskSent.current !== who) {
        deskSent.current = who;
        sendToFrontDesk(formData, 'Floor plan request');
      }
      const response = await fetch('https://api.web3forms.com/submit', { method: 'POST', body: formData });
      const result = await response.json();
      if (result.success) {
        // No PDF download: Homefront sends the booklet by hand after the request.
        setLead({ status: 'success', email });
        track('generate_lead', { form: 'floor_plan_booklet' });
      } else {
        setLead({ status: 'error', email });
      }
    } catch {
      setLead({ status: 'error', email });
    }
  };

  const onTabKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft' && e.key !== 'Home' && e.key !== 'End') return;
    e.preventDefault();
    const i = ORDER.indexOf(spread);
    const n = e.key === 'Home' ? 0 : e.key === 'End' ? ORDER.length - 1 : (i + (e.key === 'ArrowRight' ? 1 : -1) + ORDER.length) % ORDER.length;
    onTurn(ORDER[n]);
    window.requestAnimationFrame(() => tabsRef.current?.querySelector<HTMLElement>(`[data-tab="${ORDER[n]}"]`)?.focus());
  };

  const left = (id: SpreadId, live: boolean): ReactNode =>
    id === BOOKLET ? (
      <BookletLeft key={id} />
    ) : (
      <PlanLeft key={id} plan={planById(id)!} live={live} view={view} onView={setView} onOpen3D={onOpen3D} onWarm3D={onWarm3D} onOpenPhoto={onOpenPhoto} />
    );
  const right = (id: SpreadId, live: boolean): ReactNode =>
    id === BOOKLET ? (
      <BookletRight key={id} lead={lead} onSubmit={submitLead} onReset={() => setLead({ status: 'idle', email: '' })} onBack={() => onTurn(PLANS[0].id)} formRef={live ? formRef : undefined} />
    ) : (
      <PlanRight key={id} plan={planById(id)!} onTurn={onTurn} onOpen3D={onOpen3D} onWarm3D={onWarm3D} onSeeRooms={onSeeRooms} />
    );

  // While a leaf is in the air, each half of the book shows what will be there when it lands.
  const leftId = turn ? (turn.sheet || turn.dir === 'back' ? turn.to : turn.from) : current;
  const rightId = turn ? (turn.sheet || turn.dir === 'fwd' ? turn.to : turn.from) : current;

  return (
    <div className="fp-shell" data-opening={opened ? undefined : ''}>
      <div ref={tabsRef} className="fp-tabs" role="tablist" aria-label="Floor plans" onKeyDown={onTabKey}>
        {PLANS.map((p) => (
          <button
            key={p.id}
            type="button"
            role="tab"
            data-tab={p.id}
            aria-selected={spread === p.id}
            aria-controls="fp-book"
            tabIndex={spread === p.id ? 0 : -1}
            className="fp-tab"
            onClick={() => onTurn(p.id)}
            onPointerEnter={() => onWarm3D(p.id)}
          >
            <span className="fp-tab-name">{p.short}</span>
            <span className="fp-tab-meta">{p.sqft} sq ft</span>
          </button>
        ))}
        <button
          type="button"
          role="tab"
          data-tab={BOOKLET}
          aria-selected={spread === BOOKLET}
          aria-controls="fp-book"
          tabIndex={spread === BOOKLET ? 0 : -1}
          className="fp-tab fp-tab--sealed"
          onClick={() => onTurn(BOOKLET)}
        >
          <span className="fp-tab-name">
            <Lock aria-hidden="true" className="fp-tab-lock" />
            {BOOKLET_ONLY_COUNT} more plans
          </span>
          <span className="fp-tab-meta">in the booklet</span>
        </button>
      </div>

      <div ref={bookRef} id="fp-book" role="tabpanel" className="fp-book" data-turning={turn ? (turn.sheet ? 'sheet' : 'page') : undefined}>
        <div className="fp-page fp-page--left" inert={!!turn}>
          {left(leftId, true)}
        </div>
        <div className="fp-page fp-page--right" inert={!!turn}>
          {right(rightId, true)}
        </div>

        {turn && (
          <div
            key={turn.key}
            className={`fp-leaf fp-leaf--${turn.dir}${turn.sheet ? ' fp-leaf--sheet' : ''}`}
            aria-hidden="true"
            inert
            onAnimationEnd={(e) => e.target === e.currentTarget && land()}
          >
            <div className="fp-face fp-face--front">
              {(turn.sheet || turn.dir === 'back') && <div className="fp-page fp-page--left">{left(turn.from, false)}</div>}
              {(turn.sheet || turn.dir === 'fwd') && <div className="fp-page fp-page--right">{right(turn.from, false)}</div>}
            </div>
            {!turn.sheet && (
              <div className="fp-face fp-face--back">
                {turn.dir === 'fwd' ? (
                  <div className="fp-page fp-page--left">{left(turn.to, false)}</div>
                ) : (
                  <div className="fp-page fp-page--right">{right(turn.to, false)}</div>
                )}
              </div>
            )}
          </div>
        )}

        {!opened && (
          <div ref={coverRef} className="fp-leaf fp-cover" aria-hidden="true" inert onAnimationEnd={(e) => e.target === e.currentTarget && finishOpening()}>
            <div className="fp-face fp-face--front fp-coverart">
              <div className="fp-coverart-inner">
                <img src="/logo-light.webp" alt="" width={381} height={150} decoding="async" />
                <span>Floor Plan Book</span>
              </div>
            </div>
            <div className="fp-face fp-face--back">
              <div className="fp-page fp-page--left">{left(current, false)}</div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------- a plan's spread ---------- */

const VIEWS: { id: View; label: string }[] = [
  { id: 'outside', label: '3D outside' },
  { id: 'inside', label: '3D inside' },
  { id: 'photo', label: 'Finished home' },
];

function PlanLeft({
  plan,
  live,
  view,
  onView,
  onOpen3D,
  onWarm3D,
  onOpenPhoto,
}: {
  plan: Plan;
  live: boolean;
  view: View;
  onView: (v: View) => void;
  onOpen3D: (planId: string) => void;
  onWarm3D: (planId: string) => void;
  onOpenPhoto: (planId: string, index: number) => void;
}) {
  const first = plan.id === PLANS[0].id;
  const caption =
    view === 'inside'
      ? `The ${plan.short} with its roof lifted off. An illustration from the 3D model.`
      : view === 'outside'
        ? `The ${plan.short} from the street. An illustration from the 3D model.`
        : `${plan.photos[0].caption}.`;
  const thumbs = plan.photos.slice(1, 5);
  return (
    <div className="fp-left">
      <div className="fp-visual">
        <img
          hidden={view !== 'inside'}
          src={`${plan.stills.inside}-1600.webp`}
          srcSet={`${plan.stills.inside}-800.webp 800w, ${plan.stills.inside}-1600.webp 1600w`}
          sizes="(min-width: 960px) 50vw, 100vw"
          width={1600}
          height={1000}
          alt={`3D model of ${plan.name} with the roof off, showing every furnished room`}
          loading="lazy"
          decoding="async"
        />
        <img
          hidden={view !== 'outside'}
          src={`${plan.stills.outside}-1600.webp`}
          srcSet={`${plan.stills.outside}-800.webp 800w, ${plan.stills.outside}-1600.webp 1600w`}
          sizes="(min-width: 960px) 50vw, 100vw"
          width={1600}
          height={1000}
          alt={`3D model of ${plan.name} seen from the street`}
          loading={first ? 'eager' : 'lazy'}
          fetchPriority={first && live ? 'high' : undefined}
          decoding="async"
        />
        <img
          hidden={view !== 'photo'}
          src={planPhoto(plan.id, 0, 1600)}
          srcSet={`${planPhoto(plan.id, 0, 800)} 800w, ${planPhoto(plan.id, 0, 1600)} 1600w`}
          sizes="(min-width: 960px) 50vw, 100vw"
          alt={plan.photos[0].caption}
          loading="lazy"
          decoding="async"
        />
        <div className="fp-views" role="group" aria-label="Picture">
          {VIEWS.map((v) => (
            <button key={v.id} type="button" aria-pressed={view === v.id} onClick={() => onView(v.id)}>
              {v.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          className="fp-enter btn-glow"
          onClick={() => onOpen3D(plan.id)}
          onPointerEnter={() => onWarm3D(plan.id)}
          onFocus={() => onWarm3D(plan.id)}
        >
          <ButtonGlow />
          <Box aria-hidden="true" className="fp-enter-icon" />
          <span>
            <b>Step inside in 3D</b>
            <small>Walk all {plan.roomCount} rooms</small>
          </span>
        </button>
      </div>
      <p className="fp-caption">{caption}</p>
      <div className="fp-thumbs">
        {thumbs.map((ph) => (
          <button key={ph.n} type="button" onClick={() => onOpenPhoto(plan.id, ph.n)} aria-label={`Open photo: ${ph.caption}`}>
            <img src={planPhoto(plan.id, ph.n, 240)} alt="" loading="lazy" decoding="async" />
          </button>
        ))}
        <button type="button" className="fp-thumbs-all" onClick={() => onOpenPhoto(plan.id, 0)}>
          <Images aria-hidden="true" />
          <span>All {plan.photos.length} photos</span>
        </button>
      </div>
    </div>
  );
}

function PlanRight({
  plan,
  onTurn,
  onOpen3D,
  onWarm3D,
  onSeeRooms,
}: {
  plan: Plan;
  onTurn: (to: SpreadId) => void;
  onOpen3D: (planId: string) => void;
  onWarm3D: (planId: string) => void;
  onSeeRooms: () => void;
}) {
  const i = PLANS.findIndex((p) => p.id === plan.id);
  const prev = PLANS[i - 1];
  const next = PLANS[i + 1];
  return (
    <div className="fp-right">
      <p className="fp-kicker">
        Plan {i + 1} of {PLANS.length}, {plan.kind.toLowerCase()}
      </p>
      <h2 className="fp-name" tabIndex={-1} data-focus>
        {plan.name}
      </h2>
      <p className="fp-statement">{plan.statement}</p>
      <dl className="fp-dims">
        <div>
          <dt>sq ft</dt>
          <dd>{plan.sqft}</dd>
        </div>
        <div>
          <dt>bedrooms</dt>
          <dd>{plan.beds}</dd>
        </div>
        <div>
          <dt>baths</dt>
          <dd>{plan.baths}</dd>
        </div>
        <div>
          <dt>garage</dt>
          <dd>{plan.garage}</dd>
        </div>
      </dl>
      <p className="fp-lede">{plan.lede}</p>
      <div className="fp-actions">
        <button
          type="button"
          className="fp-btn fp-btn--gold btn-glow"
          onClick={() => onOpen3D(plan.id)}
          onPointerEnter={() => onWarm3D(plan.id)}
          onFocus={() => onWarm3D(plan.id)}
        >
          <ButtonGlow />
          Step inside in 3D
        </button>
        <button type="button" className="fp-btn fp-btn--line btn-glow" onClick={onSeeRooms}>
          <ButtonGlow />
          Rooms and floor plan
        </button>
      </div>
      <div className="fp-pager">
        {prev ? (
          <button type="button" onClick={() => onTurn(prev.id)}>
            <ChevronLeft aria-hidden="true" />
            <span className="sr-only">Turn back to </span>
            {prev.name}
          </button>
        ) : (
          <span />
        )}
        <button type="button" onClick={() => onTurn(next ? next.id : BOOKLET)}>
          <span className="sr-only">Turn to </span>
          {next ? next.name : `${BOOKLET_ONLY_COUNT} more in the booklet`}
          <ChevronRight aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

/* ---------- the pages only the booklet has ---------- */

function BookletLeft() {
  return (
    <div className="fp-bk-left">
      <img
        src="/assets/floorplans/floorplan-booklet-cover.webp"
        width={594}
        height={919}
        alt="Cover of the Homefront Builders floor plan booklet, with four finished homes"
        loading="lazy"
        decoding="async"
      />
    </div>
  );
}

function BookletRight({
  lead,
  onSubmit,
  onReset,
  onBack,
  formRef,
}: {
  lead: LeadState;
  onSubmit: (e: FormEvent<HTMLFormElement>) => void;
  onReset: () => void;
  onBack: () => void;
  formRef?: React.RefObject<HTMLFormElement | null>;
}) {
  if (lead.status === 'success') {
    return (
      <div className="fp-right fp-bk-right">
        <span className="fp-bk-check" aria-hidden="true">
          <Check />
        </span>
        <h2 className="fp-bk-title" role="status" tabIndex={-1} data-focus>
          The booklet is on its way
        </h2>
        <p className="fp-lede">
          Thank you. Our team will send the Homefront Builders floor plan booklet{lead.email ? ` to ${lead.email}` : ''} soon. Until
          then, the five plans in this book are open to walk through.
        </p>
        <div className="fp-actions">
          <button type="button" className="fp-btn fp-btn--gold btn-glow" onClick={onBack}>
            <ButtonGlow />
            Back to the plans
          </button>
        </div>
      </div>
    );
  }
  return (
    <div className="fp-right fp-bk-right">
      <h2 className="fp-bk-title" tabIndex={-1} data-focus>
        {BOOKLET_ONLY_COUNT} more plans are in the booklet
      </h2>
      <p className="fp-lede">
        You will only find them in the full booklet. Tell us where to send it and the Homefront Builders team will email it to you.
      </p>
      {/* One sealed mark per plan and nothing about them: the picture of the title, so it is
          hidden from assistive technology. */}
      <ul className="fp-bk-list" aria-hidden="true">
        {Array.from({ length: BOOKLET_ONLY_COUNT }, (_, i) => (
          <li key={i}>
            <Lock />
            <span className="fp-unknown">???</span>
          </li>
        ))}
      </ul>
      <form ref={formRef} onSubmit={onSubmit} className="fp-form">
        <label className="fp-field">
          <span>Name</span>
          <input type="text" name="name" required autoComplete="name" />
        </label>
        <label className="fp-field">
          <span>Phone (optional)</span>
          <input type="tel" name="phone" autoComplete="tel" inputMode="tel" />
        </label>
        <label className="fp-field fp-field--wide">
          <span>Email</span>
          <input type="email" name="email" required autoComplete="email" />
        </label>
        <input type="checkbox" name="botcheck" className="hidden" tabIndex={-1} autoComplete="off" aria-hidden="true" />
        <button type="submit" disabled={lead.status === 'loading'} className="fp-btn fp-btn--gold fp-field--wide btn-glow">
          <ButtonGlow />
          {lead.status === 'loading' ? 'Sending' : 'Send me the booklet'}
        </button>
        {lead.status === 'error' && (
          <p role="alert" className="fp-form-error fp-field--wide">
            That didn't send. Check your connection and try again, or call us at{' '}
            <a href={PHONE.href} onClick={onReset}>
              {PHONE.label}
            </a>
            .
          </p>
        )}
      </form>
    </div>
  );
}
