/**
 * Helpers for the site's muted background / preview videos.
 *
 * iPhones (Safari and in-app browsers such as Facebook's and Instagram's) only
 * autoplay a video that is muted as an HTML attribute. React sets `muted` as a
 * DOM property only (it never writes the attribute), so iOS can treat the
 * video as unmuted and refuse to play it: the visitor just sees the poster.
 * Call `prepareAutoplay` on the element before `play()`.
 */
export function prepareAutoplay(v: HTMLVideoElement | null, muted = true) {
  if (!v) return;
  v.defaultMuted = muted;
  v.muted = muted;
  if (muted) v.setAttribute('muted', '');
  else v.removeAttribute('muted');
  v.playsInline = true;
  v.setAttribute('playsinline', '');
  v.setAttribute('webkit-playsinline', '');
}

/** Visitor asked their browser to save data (Chrome "Lite mode", some carriers). */
export function prefersSaveData() {
  return (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;
}

/**
 * Which hero video file fits this screen:
 *  - 'portrait': a phone held upright (tall, narrow screen) gets the light
 *    portrait-cropped files;
 *  - 'small': touch devices and smaller windows (tablets, a Pixel Fold's
 *    inner screen, phones held sideways) get 720p at 30fps;
 *  - 'full': large desktop windows get the full-quality files.
 */
export function heroVideoSize(): 'portrait' | 'small' | 'full' {
  const w = window.innerWidth;
  const h = window.innerHeight;
  if (w < 1024 && h / w > 1.3) return 'portrait';
  if (w < 1280 || window.matchMedia('(pointer: coarse)').matches) return 'small';
  return 'full';
}

/*
 * Some in-app browsers never autoplay, even muted. Facebook's on Android is a
 * WebView, which by default only plays media after a tap. A video whose
 * play() is refused waits here, and the visitor's first tap anywhere on the
 * page starts every waiting video that is still on screen. (After that tap
 * the page counts as interacted with, so later play() calls work too.)
 */
const blocked = new Set<HTMLVideoElement>();
let armed = false;

function onFirstGesture(e: Event) {
  // A tap on a control (e.g. a video's own play/pause button) is handled by
  // that control; starting videos here too would make it toggle them back off.
  const t = e.target as Element | null;
  if (t?.closest?.('button, a, [role="button"], input, select, textarea, video[controls]')) return;
  armed = false;
  for (const ev of GESTURES) window.removeEventListener(ev, onFirstGesture, true);
  blocked.forEach((v) => {
    const r = v.getBoundingClientRect();
    if (v.isConnected && r.bottom > 0 && r.top < window.innerHeight) v.play().catch(() => {});
  });
  blocked.clear();
}
const GESTURES = ['pointerup', 'touchend', 'click', 'keydown'] as const;

/** Muted autoplay that recovers when the browser insists on a tap first. */
export function playMuted(v: HTMLVideoElement | null, muted = true) {
  if (!v) return;
  prepareAutoplay(v, muted);
  v.play().then(
    () => blocked.delete(v),
    (err: unknown) => {
      // AbortError = a pause() or new source interrupted it: not a refusal.
      if ((err as DOMException)?.name !== 'NotAllowedError') return;
      blocked.add(v);
      if (!armed) {
        armed = true;
        for (const ev of GESTURES) window.addEventListener(ev, onFirstGesture, { capture: true, passive: true });
      }
    },
  );
}

/** Pause a video and drop it from the first-tap queue (it no longer should play). */
export function pauseVideo(v: HTMLVideoElement | null) {
  if (!v) return;
  blocked.delete(v);
  v.pause();
}
