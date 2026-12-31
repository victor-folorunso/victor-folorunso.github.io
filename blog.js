/* On a post: marks the section you are reading in the contents list, and stops
   tall or small pictures from being blown up in the wide column. */
(function () {
  var links = [].slice.call(document.querySelectorAll('.toc a'));
  var box = document.querySelector('.toc nav');
  var heads = links.map(function (a) { return document.getElementById(decodeURIComponent(a.hash.slice(1))); });
  var now = -1, waiting = false;
  function mark() {
    waiting = false;
    var line = innerHeight * 0.28, n = 0;
    heads.forEach(function (h, i) { if (h && h.getBoundingClientRect().top <= line) n = i; });
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) n = links.length - 1;
    if (n === now) return;
    if (now >= 0) links[now].removeAttribute('aria-current');
    now = n;
    links[n].setAttribute('aria-current', 'true');
    // Keep it in view inside a long list, without moving the page.
    var a = links[n].getBoundingClientRect(), b = box.getBoundingClientRect();
    if (a.top < b.top + 40 || a.bottom > b.bottom - 40) box.scrollTop += a.top - b.top - b.height / 2;
  }
  function soon() { if (!waiting) { waiting = true; requestAnimationFrame(mark); } }
  if (links.length) {
    addEventListener('scroll', soon, { passive: true });
    addEventListener('resize', soon);
    mark();
  }
  document.querySelectorAll('.photo img').forEach(function (img) {
    function size() {
      if (!img.naturalWidth || img.style.length) return;
      img.style.setProperty('--shape', img.naturalWidth / img.naturalHeight);
      img.style.setProperty('--own', img.naturalWidth + 'px');
    }
    if (img.complete) size(); else img.addEventListener('load', size);
  });
})();
