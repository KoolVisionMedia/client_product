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

/** Phone-sized screen: gets the lighter, portrait-cropped hero files. */
export function isPhoneScreen() {
  return !window.matchMedia('(min-width: 768px)').matches;
}
