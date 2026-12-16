/* Homefront site bridge for the 3D plan explorer.
   When the explorer runs inside the floor plans page (in a frame), this hands a few controls
   back to the page: a Close button, "Request the booklet", and loading progress.
   Opened by itself, the explorer behaves exactly as it does upstream. */
(function () {
  'use strict';
  var parentWin = window.parent;
  if (parentWin === window) return;
  var ORIGIN = location.origin;
  var root = document.documentElement;
  root.classList.add('embed');

  function post(type, extra) {
    var msg = { source: 'hf-3d', type: type, plan: new URLSearchParams(location.search).get('plan') };
    if (extra) for (var k in extra) msg[k] = extra[k];
    try { parentWin.postMessage(msg, ORIGIN); } catch (e) { /* the page is gone */ }
  }
  var $ = function (id) { return document.getElementById(id); };
  post('boot');

  /* loading progress and the first drawn frame */
  var loading = $('loading'), loadMsg = $('loadMsg'), ready = false;
  function checkReady() {
    if (ready || !loading || !loading.classList.contains('done')) return;
    ready = true; post('ready');
  }
  if (loading) new MutationObserver(checkReady).observe(loading, { attributes: true, attributeFilter: ['class'] });
  if (loadMsg) new MutationObserver(function () {
    var m = /(\d+)%/.exec(loadMsg.textContent || '');
    post('progress', { pct: m ? +m[1] : null });
  }).observe(loadMsg, { childList: true, characterData: true, subtree: true });
  checkReady();

  /* a Close button in the top bar */
  var acts = document.querySelector('.top .acts');
  if (acts) {
    var b = document.createElement('button');
    b.type = 'button'; b.id = 'embClose'; b.className = 'call emb-close';
    b.setAttribute('aria-label', 'Close the 3D model and go back to the floor plans');
    b.innerHTML = '<svg class="i" viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5l10 10M15 5 5 15"/></svg><span>Close</span>';
    b.addEventListener('click', function () { post('close'); });
    acts.appendChild(b);
  }

  /* links and buttons that belong to the page around the frame */
  document.addEventListener('click', function (e) {
    var t = e.target instanceof Element ? e.target : null; if (!t) return;
    if (t.closest('#navCta, #edCta')) { e.preventDefault(); e.stopPropagation(); post('booklet'); return; }
    var a = t.closest('a'); if (!a) return;
    var href = a.getAttribute('href') || '';
    if (a.id === 'sealLink' || a.classList.contains('all') || href.indexOf('/floorplans') === 0) { e.preventDefault(); e.stopPropagation(); post('close'); return; }
    if (href.indexOf('tel:') === 0 || /^https?:/.test(href)) { a.target = href.indexOf('tel:') === 0 ? '_top' : '_blank'; return; }
    var m = /explorer\.html\?plan=([a-z0-9-]+)/.exec(href);
    if (m) post('plan', { to: m[1] });
  }, true);

  /* Escape on the exterior, with nothing open, closes the frame; anywhere else the explorer handles it */
  addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    var stage = $('stage'), plans = $('plans'), photo = $('photo');
    var busy = (plans && plans.classList.contains('open')) || (photo && photo.classList.contains('on')) || (stage && stage.classList.contains('is-in'));
    if (!busy) post('close');
  }, true);

  /* the page can ask for a room while the model is already open */
  function openRoom(id, tries) {
    var app = window.__app; if (!app || !ready) { if ((tries || 0) < 80) setTimeout(function () { openRoom(id, (tries || 0) + 1); }, 250); return; }
    for (var i = 0; i < app.floors.length; i++) {
      var f = app.floors[i], n = -1;
      for (var j = 0; j < f.def.rooms.length; j++) if (f.def.rooms[j].id === id) { n = j; break; }
      if (n < 0) continue;
      var stage = $('stage'), inside = stage && stage.classList.contains('is-in');
      var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (inside) { app.openRoom(f.def.id, n); }
      else { app.enter(f.def.id); setTimeout(function (fid, k) { return function () { app.openRoom(fid, k); }; }(f.def.id, n), reduce ? 80 : 2800); }
      return;
    }
  }
  addEventListener('message', function (e) {
    if (e.origin !== ORIGIN || !e.data || e.data.source !== 'hf-site') return;
    if (e.data.type === 'room' && e.data.room) openRoom(String(e.data.room));
    if (e.data.type === 'show') { var app = window.__app; if (app && app.wake) app.wake(800, true); var gl = $('gl'); if (gl) gl.focus({ preventScroll: true }); }
  });
})();
