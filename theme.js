/*
  Light and dark, for every page here and under /apps/. Loaded in <head> before
  the styles, so the page never flashes in the wrong colours. Light is the
  default; the choice is remembered in this browser. The 3D world listens for
  "themechange" and turns the day into evening.
*/
(function () {
  var d = document.documentElement, KEY = 'theme';
  function saved() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function label() {
    var light = d.dataset.theme === 'light';
    document.querySelectorAll('.theme-btn').forEach(function (b) {
      b.setAttribute('aria-label', light ? 'Switch to dark theme' : 'Switch to light theme');
      b.title = light ? 'Dark theme' : 'Light theme';
    });
    var m = document.querySelector('meta[name="theme-color"]');
    if (m) {
      if (!m.dataset.dark) m.dataset.dark = m.content;
      m.content = light ? '#dfeaf0' : m.dataset.dark;
    }
  }
  function apply(t) {
    if (t === 'dark') delete d.dataset.theme; else d.dataset.theme = 'light';
    label();
    window.dispatchEvent(new Event('themechange'));
  }
  if (saved() === 'dark') delete d.dataset.theme; else d.dataset.theme = 'light';
  label(); // the browser bar's colour, before the first paint
  document.addEventListener('DOMContentLoaded', label);
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.theme-btn');
    if (!b) return;
    var t = d.dataset.theme === 'light' ? 'dark' : 'light';
    try { localStorage.setItem(KEY, t); } catch (err) { /* private window: just this page */ }
    var calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    // With the 3D world the sun itself does the fading.
    if (document.startViewTransition && !calm && !d.classList.contains('has-world')) document.startViewTransition(function () { apply(t); });
    else apply(t);
  });
  window.addEventListener('storage', function (e) { if (e.key === KEY) apply(e.newValue); });
})();
