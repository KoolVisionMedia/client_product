import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { useDialog } from '../../hooks/useDialog';
import { EXPLORER_BASE, planById, track } from './content';

/**
 * The 3D plan explorer, opened full screen over the page.
 *
 * The explorer is a self-contained page (public/plans-3d/explorer.html, copied in by
 * scripts/sync-3d-plans.mjs) shown in a frame, so its WebGL code never loads with the Floor
 * Plans page itself: nothing 3D is downloaded until someone asks for it.
 *
 *  - Until the model has drawn its first frame, a still of the same house covers the frame
 *    with real loading progress; then the still fades and the live model is underneath.
 *  - The frame talks back through postMessage (public/plans-3d/embed.js): ready, progress,
 *    close, "request the booklet", and a plan change made inside it.
 *  - On a computer, closing only hides the frame for a couple of minutes, so reopening the
 *    same plan (or picking a room on the plan drawing) is instant. Phones drop it at once to
 *    give the memory back.
 */
export type Request3D = { planId: string; room?: string; n: number };

type Props = {
  request: Request3D | null;
  onClose: () => void;
  onRequestBooklet: () => void;
  onPlanChange: (planId: string) => void;
};

type Frame = { planId: string; src: string; key: number };
const KEEP_ALIVE_MS = 150_000;

export default function Plan3DModal({ request, onClose, onRequestBooklet, onPlanChange }: Props) {
  const [frame, setFrame] = useState<Frame | null>(null);
  const [phase, setPhase] = useState<'loading' | 'ready' | 'live'>('loading');
  const [pct, setPct] = useState<number | null>(null);
  const [slow, setSlow] = useState(false);
  const open = !!request;

  const dialogRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const frameRef = useRef<Frame | null>(null);
  const phaseRef = useRef(phase);
  const dropTimer = useRef<number | undefined>(undefined);
  frameRef.current = frame;
  phaseRef.current = phase;
  const handlers = useRef({ onClose, onRequestBooklet, onPlanChange });
  handlers.current = { onClose, onRequestBooklet, onPlanChange };

  const send = (msg: Record<string, unknown>) => {
    iframeRef.current?.contentWindow?.postMessage({ source: 'hf-site', ...msg }, window.location.origin);
  };

  // Open: reuse the live frame for the same plan, otherwise load the plan fresh.
  useEffect(() => {
    if (!request) return;
    window.clearTimeout(dropTimer.current);
    const alive = frameRef.current;
    if (alive && alive.planId === request.planId && phaseRef.current === 'live') {
      send({ type: 'show' });
      if (request.room) send({ type: 'room', room: request.room });
    } else {
      const room = request.room ? `&room=${encodeURIComponent(request.room)}` : '';
      setPhase('loading');
      setPct(null);
      setSlow(false);
      setFrame({ planId: request.planId, src: `${EXPLORER_BASE}explorer.html?plan=${request.planId}${room}`, key: request.n });
    }
    track('floor_plan_3d_open', { plan: request.planId, room: request.room ?? '' });
  }, [request]);

  // Close: keep a finished model around briefly on computers; drop it at once on phones or mid-load.
  useEffect(() => {
    if (open || !frameRef.current) return;
    const touch = window.matchMedia('(pointer: coarse)').matches;
    if (touch || phaseRef.current !== 'live') {
      setFrame(null);
      return;
    }
    dropTimer.current = window.setTimeout(() => setFrame(null), KEEP_ALIVE_MS);
    return () => window.clearTimeout(dropTimer.current);
  }, [open]);

  // Messages from the explorer.
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.source !== iframeRef.current?.contentWindow) return;
      const m = e.data as { source?: string; type?: string; pct?: number | null; to?: string } | null;
      if (!m || m.source !== 'hf-3d') return;
      if (m.type === 'progress' && typeof m.pct === 'number') setPct(m.pct);
      else if (m.type === 'ready') setPhase((p) => (p === 'loading' ? 'ready' : p));
      else if (m.type === 'close') handlers.current.onClose();
      else if (m.type === 'booklet') handlers.current.onRequestBooklet();
      else if (m.type === 'plan' && m.to && planById(m.to)) {
        // the plan was switched inside the explorer: it shows its own loading screen from here on
        setFrame((f) => (f ? { ...f, planId: m.to! } : f));
        handlers.current.onPlanChange(m.to);
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  // First frame drawn: let the still fade, then hand the keyboard to the model.
  useEffect(() => {
    if (phase !== 'ready') return;
    const t = window.setTimeout(() => {
      setPhase('live');
      iframeRef.current?.focus({ preventScroll: true });
    }, 700);
    return () => window.clearTimeout(t);
  }, [phase]);

  useEffect(() => {
    if (!open || phase !== 'loading') return;
    const t = window.setTimeout(() => setSlow(true), 30_000);
    return () => window.clearTimeout(t);
  }, [open, phase, frame?.key]);

  useDialog(open, onClose, dialogRef);

  if (!frame) return null;
  const plan = planById(frame.planId);
  if (!plan) return null;

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label={`${plan.name} in 3D`}
      className="fp3d"
      hidden={!open}
    >
      <iframe
        key={frame.key}
        ref={iframeRef}
        src={frame.src}
        title={`${plan.name}: interactive 3D model`}
        className="fp3d-frame"
        allow="fullscreen"
        tabIndex={phase === 'live' ? 0 : -1}
      />
      <p className="fp3d-note">
        <span className="fp3d-note-lg">
          Illustrated 3D model. Sizes, layouts and finishes are approximate and may differ from the finished home.
        </span>
        <span className="fp3d-note-sm">Illustration only. Details may differ from the finished home.</span>
      </p>
      {phase !== 'live' && (
        <div className={`fp3d-cover${phase === 'ready' ? ' is-leaving' : ''}`}>
          <img
            src={`${plan.stills.outside}-1600.webp`}
            srcSet={`${plan.stills.outside}-800.webp 800w, ${plan.stills.outside}-1600.webp 1600w`}
            sizes="100vw"
            alt=""
            decoding="async"
          />
          <div className="fp3d-cover-text">
            <p className="fp3d-cover-name">{plan.name}</p>
            <p className="fp3d-cover-msg" role="status">
              {slow
                ? 'Still building. On an older phone or a slow connection the first visit takes a little longer.'
                : 'Building the 3D model'}
            </p>
            <div className="fp3d-bar" aria-hidden="true">
              <i className={pct === null ? 'is-waiting' : ''} style={pct === null ? undefined : { transform: `scaleX(${Math.max(0.04, pct / 100)})` }} />
            </div>
          </div>
          <button type="button" className="fp3d-cancel" onClick={onClose} data-autofocus>
            <X aria-hidden="true" className="h-4 w-4" />
            Close
          </button>
        </div>
      )}
    </div>
  );
}

/**
 * Fetch the explorer's code ahead of the click (idle time, or hovering the button), so the
 * model starts building the moment it is asked for. Skipped for people saving data.
 */
const warmed = new Set<string>();
export function warm3D(planId: string, tag: string) {
  if (typeof document === 'undefined') return;
  const conn = (navigator as unknown as { connection?: { saveData?: boolean } }).connection;
  if (conn?.saveData) return;
  const add = (href: string, rel: string, as?: string) => {
    if (warmed.has(href)) return;
    warmed.add(href);
    const l = document.createElement('link');
    l.rel = rel;
    l.href = href;
    if (as) l.as = as;
    document.head.appendChild(l);
  };
  const v = `?v=${tag}`;
  add(`${EXPLORER_BASE}explorer.html?plan=${planId}`, 'prefetch', 'document');
  for (const f of ['vendor/three/three.module.min.js', `app.js${v}`, `engine.js${v}`, `exterior.js${v}`, `plansvg.js${v}`, `plans/${planId}.js${v}`]) {
    add(EXPLORER_BASE + f, 'modulepreload');
  }
}
