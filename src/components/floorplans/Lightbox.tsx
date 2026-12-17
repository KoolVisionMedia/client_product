import { useEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useDialog } from '../../hooks/useDialog';

/**
 * Full-screen viewer for the page's photos, plan sheets and video tours.
 * Arrow keys and swipes step through a set; Escape or the backdrop closes it.
 */
export type LightboxItem =
  | { kind: 'image'; src: string; srcSet?: string; alt: string; caption?: string; paper?: boolean }
  | { kind: 'video'; src: string; poster: string; caption?: string };

export type LightboxState = { label: string; items: LightboxItem[]; index: number };

type Props = {
  state: LightboxState | null;
  onIndex: (index: number) => void;
  onClose: () => void;
};

export default function Lightbox({ state, onIndex, onClose }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const open = !!state;
  const count = state?.items.length ?? 0;
  const index = state?.index ?? 0;

  useDialog(open, onClose, ref);

  const step = (d: number) => {
    if (count > 1) onIndex((index + d + count) % count);
  };

  useEffect(() => {
    if (!open || count < 2) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') step(1);
      else if (e.key === 'ArrowLeft') step(-1);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  });

  // Have the next picture ready before it is asked for.
  useEffect(() => {
    if (!state || count < 2) return;
    const next = state.items[(index + 1) % count];
    if (next.kind === 'image') new Image().src = next.src;
  }, [state, index, count]);

  if (!state) return null;
  const item = state.items[index];

  return (
    <div
      ref={ref}
      role="dialog"
      aria-modal="true"
      aria-label={state.label}
      className="fp-lb"
      onClick={(e) => e.target === e.currentTarget && onClose()}
      onTouchStart={(e) => {
        touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      }}
      onTouchEnd={(e) => {
        const t = touch.current;
        touch.current = null;
        if (!t || item.kind === 'video') return;
        const dx = e.changedTouches[0].clientX - t.x;
        const dy = e.changedTouches[0].clientY - t.y;
        if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5) step(dx < 0 ? 1 : -1);
      }}
    >
      <div className="fp-lb-bar">
        <p className="fp-lb-count" aria-live="polite">
          {count > 1 ? `${index + 1} of ${count}` : state.label}
        </p>
        <button type="button" className="fp-lb-btn" onClick={onClose} aria-label="Close" data-autofocus>
          <X aria-hidden="true" />
        </button>
      </div>

      <figure className="fp-lb-fig" onClick={(e) => e.target === e.currentTarget && onClose()}>
        {item.kind === 'video' ? (
          <video key={item.src} src={item.src} poster={item.poster} controls autoPlay playsInline preload="metadata" />
        ) : (
          <img
            key={item.src}
            src={item.src}
            srcSet={item.srcSet}
            sizes="100vw"
            alt={item.alt}
            className={item.paper ? 'is-paper' : undefined}
            decoding="async"
          />
        )}
        {item.caption && <figcaption>{item.caption}</figcaption>}
      </figure>

      {count > 1 && (
        <>
          <button type="button" className="fp-lb-btn fp-lb-prev" onClick={() => step(-1)} aria-label="Previous">
            <ChevronLeft aria-hidden="true" />
          </button>
          <button type="button" className="fp-lb-btn fp-lb-next" onClick={() => step(1)} aria-label="Next">
            <ChevronRight aria-hidden="true" />
          </button>
        </>
      )}
    </div>
  );
}
