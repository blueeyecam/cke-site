/* Bear Pit: small progressive enhancements. The site works without this file. */
(function () {
  document.documentElement.classList.add('js');

  // Phone menu
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('site-nav');
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = toggle.getAttribute('aria-expanded') === 'true';
      toggle.setAttribute('aria-expanded', String(!open));
      nav.classList.toggle('open', !open);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('open')) {
        toggle.setAttribute('aria-expanded', 'false');
        nav.classList.remove('open');
        toggle.focus();
      }
    });
  }

  // Half-ring navigator (templates/macros.html halo_nav). Hovering or focusing a ring tab in the top menu lights
  // that ring; moving away returns to the pinned ring (the page's own section, or the band last tapped).
  // Tapping or clicking a band selects it; tapping the lit band again opens that ring's page.
  // On the home page no ring is current: the rings show their topics on hover and clear back to the plain home state;
  // a click on a band always opens that ring's page.
  var halo = document.querySelector('.halo');
  if (halo) {
    var pinned = halo.getAttribute('data-current');
    var home = halo.classList.contains('halo-home');
    var timer = null;
    var swap = null;
    var inside = false;
    var show = function (key) { halo.setAttribute('data-ring', key); };
    var later = function () {
      clearTimeout(timer);
      timer = setTimeout(function () { if (!inside) show(pinned); }, 450);
    };
    var tabs = document.querySelectorAll('.site-nav a[data-ring]');
    Array.prototype.forEach.call(tabs, function (tab) {
      var key = tab.getAttribute('data-ring');
      tab.addEventListener('mouseenter', function () { clearTimeout(timer); show(key); });
      tab.addEventListener('focus', function () { clearTimeout(timer); show(key); });
      tab.addEventListener('mouseleave', later);
      tab.addEventListener('blur', later);
      // Arrow down from a ring tab moves into that ring's labels.
      tab.addEventListener('keydown', function (e) {
        if (e.key !== 'ArrowDown') return;
        var first = halo.querySelector('.halo-labels-' + key + ' a');
        if (!first) return;
        e.preventDefault();
        clearTimeout(timer);
        pinned = key;
        show(key);
        first.focus();
      });
    });
    halo.addEventListener('mouseenter', function () { inside = true; clearTimeout(timer); });
    halo.addEventListener('mouseleave', function () { inside = false; later(); });
    halo.addEventListener('focusin', function () { inside = true; clearTimeout(timer); });
    halo.addEventListener('focusout', function (e) {
      if (!halo.contains(e.relatedTarget)) { inside = false; later(); }
    });
    Array.prototype.forEach.call(halo.querySelectorAll('.band'), function (band) {
      if (home) {
        // Home page: a band lights its ring on hover. From the plain state it lights at once. From another lit ring it
        // swaps only when the mouse comes to rest on the band (about 200 ms after the last move, 700 ms for a band outside the lit ring), so a mouse travelling
        // out across the outer bands to a label never swaps. Keyboard users use the top menu tabs and ArrowDown.
        var bandKey = band.getAttribute('data-ring');
        // A band further out than the lit ring waits longer (about 700 ms): the mouse often pauses on an outer band on its
        // way to a topic, and a swap there would move the topics under it.
        var order = ['lifestyle', 'lab', 'baseline', 'proof'];
        var rest = function () {
          clearTimeout(swap);
          var outer = order.indexOf(bandKey) < order.indexOf(halo.getAttribute('data-ring'));
          swap = setTimeout(function () { show(bandKey); }, outer ? 700 : 200);
        };
        band.addEventListener('mouseenter', function () {
          clearTimeout(timer);
          clearTimeout(swap);
          if (halo.getAttribute('data-ring') === 'none') show(bandKey);
          else if (halo.getAttribute('data-ring') !== bandKey) rest();
        });
        band.addEventListener('mousemove', function () {
          if (halo.getAttribute('data-ring') !== bandKey) rest();
        });
        band.addEventListener('mouseleave', function () { clearTimeout(swap); });
      }
      band.addEventListener('click', function () {
        var key = band.getAttribute('data-ring');
        if (home || (halo.getAttribute('data-ring') === key && key !== halo.getAttribute('data-page'))) {
          window.location.href = band.getAttribute('data-href');
          return;
        }
        pinned = key;
        show(key);
      });
    });
    // A label lights its own dot and line.
    var hot = function (a, on) {
      var spoke = halo.querySelector('.spoke[data-dot="' + a.getAttribute('data-dot') + '"]');
      if (spoke) spoke.classList.toggle('is-hot', on);
      a.classList.toggle('is-hot', on);
    };
    Array.prototype.forEach.call(halo.querySelectorAll('.halo-labels a'), function (a) {
      a.addEventListener('mouseenter', function () { clearTimeout(swap); });
      a.addEventListener('mouseenter', function () { hot(a, true); });
      a.addEventListener('mouseleave', function () { hot(a, false); });
      a.addEventListener('focus', function () { hot(a, true); });
      a.addEventListener('blur', function () { hot(a, false); });
    });
  }

  // Print button on the checklist
  var p = document.querySelector('[data-print]');
  if (p) p.addEventListener('click', function () { window.print(); });
})();
