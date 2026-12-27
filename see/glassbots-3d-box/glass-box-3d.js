// GlassBots: the glass box you can turn and open. Plain script, no other site is contacted, nothing is stored or sent.
// This file holds the words, the buttons and the rules. scene.js (the 3D drawing) is only fetched when the box is near the screen.
// Without scene.js, or on a device that can't draw 3D, the same buttons work over still pictures, one for each step of the story.
(function () {
  'use strict';
  var here = (document.currentScript && document.currentScript.src || '').replace(/[^/]*$/, '');
  var MAIL = "Hi, how much for a wash for my cocker spaniel? She's medium size. Could you do a Thursday?";
  function reply(p) { return '&ldquo;Hi Jess, a wash and dry for a medium dog is ' + money(p) + '. We work Tuesday to Saturday, so yes, we work Thursdays. Which week suits you? Sam&rdquo;'; }
  function money(p) { return p === '65' ? '<mark>$65</mark>' : '<b>$' + p + '</b>'; }
  // The story: 'fault' (it opens here: the waiting reply says $65), 'asked' (put right, waiting for the yes), 'fixed' (sent).
  // 'ok' is the second choice: the same job on a good day, walked through part by part.
  // p: the price in the facts file. s: the story. In 'ok' the owner is called Sam, in the others the visitor is Sam.
  var PARTS = [
    { short: 'Enquiry', title: 'An enquiry comes in', at: function () { return ['An email from Jess, a new customer.', 'Saved it as a file you can open.', '&ldquo;' + MAIL + '&rdquo;']; } },
    { short: 'Sort', title: 'Sort it', at: function () { return ["Jess's email.", 'Read it and noted what she wants to know.', 'The price of a wash and dry for a medium dog. Can it be a Thursday?']; } },
    { short: 'Facts', title: 'Look up the facts file', at: function (p, s) { return ['The two things Jess wants to know.', 'Found the answers in ' + (s === 'ok' ? "Sam's facts file. Sam owns the business." : 'your facts file.'), 'Medium dog, wash and dry: ' + money(p) + '<br>Working days: Tuesday to Saturday']; } },
    { short: 'Write', title: 'Write the reply', at: function (p) { return ["Jess's questions, and two lines from the facts file.", 'Wrote a short reply using only those facts.', reply(p)]; } },
    { short: 'Check', title: 'Check it', at: function (p) { return ['The reply, and the facts file.', 'Compared the price and the days in both.', 'Passed. Both say ' + money(p) + ', and the days match.']; } },
    { short: 'Owner', title: 'The owner says yes or no', at: function (p, s) { return ['The checked reply: ' + reply(p), s === 'ok' ? 'Stopped, and waited for Sam to read it.' : s === 'fixed' ? 'Stopped, and waited for you to read it.' : 'Stopped. It is waiting for you to read it.', s === 'ok' ? 'Sam said yes.' : s === 'fixed' ? 'You said yes.' : s === 'asked' ? 'Nothing yet. It is waiting for your yes.' : 'Nothing yet. It is waiting for your yes or no.']; } },
    { short: 'Reply', title: 'The reply goes out', at: function (p, s) { return s === 'fault' || s === 'asked' ? ['Nothing yet.', 'Nothing yet. It is told to wait for your yes.', 'Nothing has gone out.'] : ['The reply ' + (s === 'ok' ? 'Sam' : 'you') + ' said yes to.', 'Sent it to Jess.', reply(p)]; } }
  ];
  var HINT = {
    1: 'No price in here yet. Try the next part.',
    2: 'Still no price. Try the next part.',
    3: 'Found it. You put your price up to $75, but your facts file still says $65.',
    4: 'Close. This part copied $65 from the facts file. Go back one part.',
    5: 'This check only compares the two. Both say $65, so it passed. $65 came from an earlier part.',
    6: 'The reply is waiting here for you. $65 came from an earlier part.',
    7: 'Nothing has gone out. $65 came from an earlier part.'
  };
  // where the parts are in the still pictures: across, down, size (per cent of the picture)
  var SPOTS = /*SPOTS*/[[10.5,29,19],[38,32.5,19.3],[62.1,44.7,19.5],[38.2,55.8,19],[61.9,68.3,19.2],[38.3,78.7,18.7],[89.5,81.8,19.6]]/*END*/;

  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function btn(cls, html, fn) { var b = el('button', cls, html); b.type = 'button'; b.addEventListener('click', fn); return b; }

  function start(root) {
    var reduced = matchMedia('(prefers-reduced-motion: reduce)').matches, force = root.getAttribute('data-quality'), noauto = root.hasAttribute('data-no-auto'), wantStill = root.hasAttribute('data-still') || (navigator.connection && navigator.connection.saveData);
    var app = root.querySelector('.gb3-app'), scene = null, still = false, glass = false, open = 0, story = 'fault', price = '65', running = false, touched = false, found = false;
    app.innerHTML = '';
    // the switch
    var sw = el('div', 'gb3-switch'); sw.setAttribute('role', 'group'); sw.setAttribute('aria-label', 'See the job as a closed box or a glass box');
    var bClosed = btn('', 'Closed box', function () { setGlass(false); }), bGlass = btn('', 'Glass box', function () { setGlass(true); }); sw.append(bClosed, bGlass);
    var line = el('p', 'gb3-line'); line.setAttribute('role', 'status');
    // the stage
    var stage = el('div', 'gb3-stage'); stage.setAttribute('role', 'group');
    var pics = [el('img', 'gb3-still on'), el('img', 'gb3-still')], shown = 0, wanted = 'still-closed.webp';
    pics.forEach(function (p) { p.alt = ''; p.width = 1000; p.height = 960; p.draggable = false; }); pics[0].src = pics[1].src = here + wanted;
    var canvas = el('canvas'); canvas.setAttribute('aria-hidden', 'true');
    stage.append(pics[0], pics[1], canvas);
    // the dark middle can be pressed too. The keyboard has the same button in the panel, so this one is left out of the tab order.
    var dark = btn('gb3-dark', '<span>Turn it to glass</span>', function () { setGlass(true, true); }); dark.tabIndex = -1; dark.setAttribute('aria-hidden', 'true'); stage.append(dark);
    var spots = PARTS.map(function (p, i) { var b = btn('gb3-spot', '<span><i>' + (i + 1) + '</i><em>' + p.short + '</em></span>', function () { show(i + 1); }); if (i > 0 && i < 6) { b.classList.add('mid'); b.style.setProperty('--i', i); } stage.append(b); return b; });
    var whole = btn('gb3-whole', 'See the whole box', function () { show(0); }); stage.append(whole);
    var arrow = function (d) { return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + (d < 0 ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7') + '"/></svg>'; };
    var turn = el('div', 'gb3-turn'), tl = btn('', arrow(-1), function () { touch(); scene && scene.turn(-1); }), tr = btn('', arrow(1), function () { touch(); scene && scene.turn(1); }); tl.setAttribute('aria-label', 'Turn the box left'); tr.setAttribute('aria-label', 'Turn the box right');
    turn.append(tl, el('p', '', 'Drag to turn it'), tr);
    var panel = el('div', 'gb3-panel'), view = el('div', 'gb3-view'), left = el('div', 'gb3-left');
    view.append(stage, turn); left.append(sw, line, view); app.append(left, panel); root.classList.add('ready');
    app.addEventListener('focusin', touch); app.addEventListener('keydown', touch);

    function touch() { touched = true; }
    function sent() { return story === 'ok' || (story === 'fixed' && !running); }
    // the drawing always shows what the story says: the price in the file and in the reply, and whether the reply has gone
    function sync() { if (scene) { scene.price({ facts: price, reply: price }); scene.held(!sent()); } }
    function lineNow() {
      if (running) return story === 'asked' ? 'It is running again, starting from the facts file.' + (scene && !reduced ? ' Follow the light.' : '') : 'You said yes. The reply is on its way.';
      if (!glass) return story === 'fault' ? 'You charge $75. The reply waiting for your yes says $65.' : story === 'asked' ? 'A closed box. The $75 reply is waiting for your yes.' : story === 'fixed' ? 'A closed box. The $75 reply has gone out.' : 'A closed box. Email in, reply out, and the middle is dark.';
      if (story === 'fault') return open === 3 ? 'Found it. This is where the old price came from.' : open ? 'Find the part where $65 came from.' : 'A glass box. Open the parts to find where $65 came from.';
      if (story === 'asked') return 'The $75 reply is waiting for your yes in part 6.';
      if (open) return 'This is part ' + open + ' of the job, opened up.';
      return story === 'fixed' ? 'Fixed. The $75 reply has gone out.' : "A glass box. It's the same job, and every part can be opened.";
    }

    // ---- buttons used in more than one place
    function main(t, fn) { return btn('gb3-btn main', t, fn); }
    function other(t, fn) { return btn('gb3-btn', t, fn); }
    function toGlass() { return main('Turn it to glass', function () { setGlass(true, true); }); }
    function toWalk(big) { return (big ? main : other)('See all seven parts', walk); }
    function toFault(big) { return (big ? main : other)('Find the wrong price', hunt); }
    function toPart(n, t) { return main(t || 'Open part ' + n, function () { show(n); }); }
    // after the last step: on to the next section of the page if it names one that is really there
    function ending() {
      var to = (root.getAttribute('data-next') || '').replace('#', ''), go = null;
      if (to && document.getElementById(to)) { go = el('a', 'gb3-btn main', root.getAttribute('data-next-text') || 'Keep reading'); go.href = '#' + to; }
      return acts(go || (story === 'ok' ? null : toWalk(true)), other('Start again', reset));
    }
    function acts() { var a = el('div', 'gb3-acts'); for (var i = 0; i < arguments.length; i++) if (arguments[i]) a.append(arguments[i]); return a; }
    function row() {
      var nav = el('div', 'gb3-dots'); nav.setAttribute('role', 'group'); nav.setAttribute('aria-label', 'Go to a part');
      PARTS.forEach(function (q, i) { var n = i + 1, b = btn(n === open ? 'on' : n === 6 && story === 'asked' ? 'wait' : '', String(n), function () { show(n); }); b.setAttribute('aria-label', 'Part ' + n + ': ' + q.title); if (n === open) b.setAttribute('aria-current', 'true'); nav.append(b); });
      return nav;
    }
    function tip(t, hit) { return el('p', 'gb3-tip' + (hit ? ' hit' : ''), t); }

    function draw(focus) {
      var at = document.activeElement, had = at && (panel.contains(at) || at === dark), label = had && at.textContent, h, add = function () { for (var i = 0; i < arguments.length; i++) if (arguments[i]) panel.append(arguments[i]); };
      panel.innerHTML = '';
      if (running) {
        add(h = el('h3', '', story === 'asked' ? 'You changed one line' : 'You said yes'), el('p', '', story === 'asked' ? 'The facts file now says <b>$75</b>. The parts after it do their work again: write, check, then stop for you.' : 'The last part was told to wait for this yes. Now it sends the reply.'));
      } else if (!open && !glass) {
        if (story === 'fault') add(h = el('h3', '', 'The reply says $65. It should say $75.'), el('p', '', "You put your price up, but the reply waiting for your yes has the old one. The box is closed, so you can't see why."), acts(toGlass(), toWalk()));
        else if (story === 'asked') add(h = el('h3', '', 'Nothing has gone out yet'), el('p', '', 'The $75 reply is waiting for your yes. Turn the box back to glass, then open part 6 to say yes.'), acts(toGlass()));
        else if (story === 'fixed') add(h = el('h3', '', 'The $75 reply has gone out'), el('p', '', "With the box closed, you can't see which part you changed."), acts(toGlass(), other('Start again', reset)));
        else add(h = el('h3', '', "It went right. You can't see how."), el('p', '', "Example: Jess emails a dog groomer to ask a price, and a reply goes back. If the reply were wrong, you'd have nowhere to look."), acts(toGlass(), toFault()));
      } else if (!open) {
        if (story === 'fault') add(h = el('h3', '', 'Now you can look inside'), el('p', '', 'The reply says $65 and your price is $75. Open the parts and find where $65 came from.'), acts(toPart(1, 'Look at the parts')), row(), acts(toWalk()));
        else if (story === 'asked') add(h = el('h3', '', 'The $75 reply is waiting for your yes'), el('p', '', 'It stopped in part 6, where it is told to wait for your yes.'), acts(toPart(6)), row());
        else if (story === 'fixed') add(h = el('h3', '', 'Fixed in one place'), el('p', '', 'You changed one line in one part, and said yes. The $75 reply has gone out.'), ending(), row());
        else add(h = el('h3', '', 'Seven parts, one job'), el('p', '', 'Example: Jess emails a dog groomer to ask a price. Press any part to see what went in, what it did and what came out.'), acts(toPart(1), toFault()), row());
      } else {
        var p = PARTS[open - 1], t = p.at(price, story), calm = story === 'ok' || story === 'fixed', head = el('div', 'gb3-head'), dl = el('dl');
        [['in', 'What went in'], ['did', 'What it did'], ['out', 'What came out']].forEach(function (k, i) { var d = el('div', k[0]); d.append(el('dt', '', k[1]), el('dd', '', t[i])); dl.append(d); });
        head.append(el('p', 'gb3-count', 'Part ' + open + ' of 7'), h = el('h3', '', p.title)); add(head);
        if (!glass) add(open === 7 && !sent() ? tip('Nothing has gone out. Turn the box to glass to ' + (story === 'asked' ? 'find part 6 and say yes.' : 'see where $65 came from.')) : null, acts(toGlass()), dl);
        else if (story === 'fault') add(tip(HINT[open], open === 3), acts(open < 3 ? toPart(open + 1, 'Next part') : open === 3 ? main('Change $65 to $75', fix) : toPart(open - 1, 'Back to part ' + (open - 1))), row(), dl);
        else if (story === 'asked') add(open === 6 ? tip('The reply says $75 now. Send it?', true) : tip('The $75 reply is waiting for your yes in part 6.'), acts(open === 6 ? main('Yes, send it', yes) : toPart(6)), row(), dl);
        else {
          if (open < 7) head.append(toPart(open + 1, 'Next part'));
          if (story === 'ok' && open === 1) add(tip('This is the same job going right: the price is $75, and the reply went out.', true));
          if (open === 7) { add(tip(story === 'fixed' ? 'Done. The $75 reply has gone out. You changed one line, in one part.' : 'That is the whole job. Every part can be opened and read.', true)); if (story === 'fixed' || found) add(ending()); else add(acts(toFault(true), other('Start again', reset))); }
          add(dl, row());
        }
      }
      h.tabIndex = -1;
      // the keyboard never loses its place: a button that is still there keeps it, otherwise the new heading takes it
      if (focus) h.focus({ preventScroll: true });
      else if (had) { var same = [].filter.call(panel.querySelectorAll('button,a'), function (b) { return b.textContent === label; })[0]; (same || h).focus({ preventScroll: true }); }
      var words = lineNow(); if (line.textContent !== words) line.textContent = words;
      root.classList.toggle('is-glass', glass); root.classList.toggle('is-open', !!open); root.classList.toggle('is-busy', running);
      bClosed.setAttribute('aria-pressed', String(!glass)); bGlass.setAttribute('aria-pressed', String(glass)); bClosed.disabled = bGlass.disabled = running;
      spots.forEach(function (b, i) {
        var mid = i > 0 && i < 6, name = i === 6 && !glass && !sent() ? '$' + price + ' reply, not sent' : PARTS[i].short, em = b.querySelector('em');
        if (em.textContent !== name) { em.textContent = name; half[i] = 0; }
        b.setAttribute('aria-label', 'Part ' + (i + 1) + ': ' + PARTS[i].title + (i === 6 && !sent() ? '. Nothing sent yet' : '') + '. Open it.');
        b.hidden = !glass && mid; b.disabled = running; b.classList.toggle('on', open === i + 1); b.classList.toggle('wait', !sent() && i === (glass ? 5 : 6));
      });
      dark.hidden = glass; whole.hidden = !open; tl.disabled = tr.disabled = !scene; turn.hidden = still;
      stage.tabIndex = still ? -1 : 0; stage.setAttribute('aria-label', still ? 'The box. Tab moves through its parts.' : 'The box. Left and right arrow keys turn it. Tab moves through its parts.');
      picture(); if (focus) lookAt();
    }

    // Bring what matters on to the screen, and move the page no further than that. On a phone the words sit under the box:
    // the note and its button must be on the screen, then as much of the box as fits, then the rest of the words.
    function lookAt() {
      requestAnimationFrame(function () {
        var vh = window.innerHeight, P = panel.getBoundingClientRect(), S = stage.getBoundingClientRect(), beside = P.left > S.right - 8, dl = panel.querySelector('dl'), acts = panel.querySelector('.gb3-acts'), last = dl ? dl.previousElementSibling : acts;
        var need = last ? last.getBoundingClientRect().bottom - vh + 12 : -1e6, top = open ? (beside ? P.top - 8 : S.top + 90) : line.getBoundingClientRect().top - 8;
        var by = Math.min(Math.max(0, P.bottom - vh + 12, need), Math.max(need, top));
        if (Math.abs(by) > 1) window.scrollBy({ top: by, behavior: reduced ? 'auto' : 'smooth' });
      });
    }

    // ---- what the buttons do
    function setGlass(on, focus, itself) {
      if (running) return; if (!itself) touch(); var was = glass; glass = on; open = 0;
      if (scene) { scene.fault(0); scene.setGlass(on); scene.open(null); if (on && !was) scene.run(sent() ? [1, 2, 3, 4, 5, 6, 7] : [1, 2, 3, 4, 5, 6]); if (!on) scene.stop(); }
      draw(focus); if (!focus && !itself) lookAt();
    }
    function show(n) {
      if (running) return; touch(); var had = open; open = n; if (scene) { if (n) scene.stop(); scene.open(n || null); scene.fault(story === 'fault' && glass && n === 3 ? 3 : 0); }
      draw(!!n); if (!n && had) { spots[had - 1].focus({ preventScroll: true }); lookAt(); }
    }
    function tell(s, p, on) { story = s; price = p; if (glass !== on) { glass = on; if (scene) scene.setGlass(on); } if (scene) scene.stop(); sync(); }
    function walk() { if (running) return; tell('ok', '75', true); show(1); }
    function hunt() { if (running) return; tell('fault', '65', true); open = 0; if (scene) { scene.fault(0); scene.open(null); } draw(true); }
    function reset() { if (running) return; tell('fault', '65', false); open = 0; if (scene) { scene.fault(0); scene.open(null); } draw(true); }

    // A step that takes a moment. If the 3D drawing stops half way, the step still finishes, once, over the still picture.
    var step = 0, after = null;
    function begin(then) { touch(); running = true; after = then; open = 0; if (scene) { scene.fault(0); scene.open(null); } return ++step; }
    function finish(k) { if (!running || k !== step) return; running = false; var f = after; after = null; sync(); f(); }
    function fix() {
      if (running) return; story = 'asked'; price = '75'; found = true; var k = begin(function () { show(6); });
      if (scene && !reduced) { scene.price({ facts: '75', reply: '65' }); draw(true); scene.run([3, 4, 5, 6], function (n) { if (n === 4 && scene && k === step) sync(); }, function () { finish(k); }, true); }
      else { sync(); draw(true); setTimeout(function () { finish(k); }, 2600); }
    }
    function yes() {
      if (running) return; story = 'fixed'; var k = begin(function () { show(7); }), on = function () { return scene && running && k === step; }; if (scene) scene.press(); draw(true);
      if (scene && !reduced) later(function () { if (!on()) return; scene.held(false, true); scene.run([6, 7], function (n) { if (n === 7 && on()) scene.fly(); }, function () { later(function () { finish(k); }, 1300); }, true); }, 500);
      else setTimeout(function () { finish(k); }, 1600);
    }
    function later(f, ms) { (root.gb3.wait || setTimeout)(f, ms); }

    // turning: sideways drags turn the box; up and down drags are left to the page on a phone
    var down = null, moved = false;
    stage.addEventListener('pointerdown', function (e) { if (e.button || !scene || e.target.closest('.gb3-whole')) return; down = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now(), id: e.pointerId, mouse: e.pointerType === 'mouse' }; moved = false; });
    window.addEventListener('pointermove', function (e) {
      if (!down || !scene || e.pointerId !== down.id) return; if (!moved) { if (Math.hypot(e.clientX - down.x0, e.clientY - down.y0) < 7) return; moved = true; touch(); root.classList.add('is-drag'); scene.dragStart(); }
      var now = performance.now(); scene.drag(e.clientX - down.x, down.mouse ? e.clientY - down.y : 0, (now - down.t) / 1000); down.x = e.clientX; down.y = e.clientY; down.t = now;
    });
    function up(e) { if (!down || e.pointerId !== down.id) return; if (moved) { if (scene) scene.dragEnd(); root.classList.remove('is-drag'); setTimeout(function () { moved = false; }, 0); } down = null; }
    window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
    stage.addEventListener('click', function (e) { if (moved) { e.stopPropagation(); e.preventDefault(); } }, true);
    stage.addEventListener('keydown', function (e) { if (!scene) return; if (e.key === 'ArrowLeft') { scene.turn(-1); e.preventDefault(); } if (e.key === 'ArrowRight') { scene.turn(1); e.preventDefault(); } });
    app.addEventListener('keydown', function (e) { if (e.key === 'Escape' && open) { show(0); e.preventDefault(); } });

    var half = [];
    function place(q) {
      var SW = stage.clientWidth;
      q.parts.forEach(function (p, i) {
        var b = spots[i], W = Math.max(56, p.s * .95), top = p.s * .8, H = top + Math.max(p.s * .36, p.s * .1 + 28), hw = half[i];
        if (!hw && !b.hidden) hw = half[i] = b.firstChild.offsetWidth / 2;
        // a name near the side of a phone slides in, so it is never cut off
        var nudge = hw ? Math.max(0, hw + 4 - p.x) - Math.max(0, p.x + hw + 4 - SW) : 0;
        b.style.width = W + 'px'; b.style.height = H + 'px'; b.style.transform = 'translate(' + (p.x - W / 2).toFixed(1) + 'px,' + (p.y - top).toFixed(1) + 'px)'; b.style.zIndex = 20 + Math.round(p.z * 5);
        b.firstChild.style.marginLeft = nudge.toFixed(1) + 'px';
      });
      var s = q.box.s; dark.style.width = 2.2 * s + 'px'; dark.style.height = 2.9 * s + 'px'; dark.style.transform = 'translate(' + (q.box.x - 1.1 * s).toFixed(1) + 'px,' + (q.box.y - 1.35 * s).toFixed(1) + 'px)';
    }
    // ---- the still pictures: one for every step, so the picture never disagrees with the words
    function picture() {
      if (scene && root.classList.contains('live')) return;
      var name = 'still-' + (glass ? story === 'fault' ? 'glass-old' : sent() ? 'glass' : 'glass-fixed' : sent() ? 'closed-sent' : 'closed') + '.webp'; if (name === wanted) return; wanted = name;
      var next = pics[1 - shown], go = function () { if (wanted !== name) return; shown = 1 - shown; pics[shown].classList.add('on'); pics[1 - shown].classList.remove('on'); };
      if (pics[shown].getAttribute('src') === here + name) return;
      next.onload = go; next.src = here + name;
    }
    function placeStill() { var W = stage.clientWidth, H = stage.clientHeight, k = Math.min(W / 1000, H / 960), w = 1000 * k, h = 960 * k, x = (W - w) / 2, y = (H - h) / 2; place({ parts: SPOTS.map(function (s) { return { x: x + s[0] / 100 * w, y: y + s[1] / 100 * h, s: s[2] / 100 * w, z: 0 }; }), box: { x: W / 2, y: H / 2, s: w / 5.2 } }); }
    function goStill() {
      if (still) return; var s = scene; scene = root.gb3.scene = null; still = true; if (s) { try { s.dispose(); } catch (e) { } } down = null; moved = false;
      root.classList.remove('live', 'is-drag'); root.classList.add('still'); draw(); placeStill();
      if (running) { var k = step; setTimeout(function () { finish(k); }, 900); }
    }
    root.gb3 = { scene: null, boot: boot };
    draw(); placeStill();
    if ('ResizeObserver' in window) new ResizeObserver(function () { if (scene) scene.resize(); else placeStill(); }).observe(stage);

    function boot() {
      // ask first whether the device can draw 3D, at a fair speed, so one that can't never downloads the drawing
      try { var g = !wantStill && el('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: !force }); if (!g) return goStill(); g = g.getExtension('WEBGL_lose_context'); if (g) g.loseContext(); } catch (e) { return goStill(); }
      var s = el('script'); s.src = here + 'scene.js'; s.onerror = goStill;
      s.onload = function () {
        try { scene = window.GB3Scene.create({ canvas: canvas, stage: stage, force: force, quality: force || 'auto', reduced: reduced, onFrame: place, onLost: goStill }); } catch (e) { scene = null; return goStill(); }
        root.gb3.scene = scene; scene.setGlass(glass, true); sync(); if (open) { scene.open(open); if (story === 'fault' && open === 3) scene.fault(3); }
        scene.show(true); requestAnimationFrame(function () { requestAnimationFrame(function () { if (!scene) return; root.classList.add('live'); root.dispatchEvent(new CustomEvent('gb3ready')); }); }); draw();
        if ('IntersectionObserver' in window) new IntersectionObserver(function (l) { scene && scene.show(l[l.length - 1].isIntersecting && !document.hidden); }).observe(stage);
        document.addEventListener('visibilitychange', function () { scene && scene.show(!document.hidden); });
      };
      document.head.append(s);
    }
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (l) { if (l.some(function (x) { return x.isIntersecting; })) { io.disconnect(); boot(); } }, { rootMargin: '500px' }); io.observe(stage);
      // if nobody touches it, the box clears by itself after ten seconds in view
      if (!reduced && !noauto) { var timer = 0, seen = new IntersectionObserver(function (l) { var x = l[l.length - 1]; clearTimeout(timer); if ((x.intersectionRatio > .7 || x.intersectionRect.height > window.innerHeight * .6) && !touched && !glass) timer = setTimeout(function () { if (!touched && !glass && (scene || still)) { seen.disconnect(); setGlass(true, false, true); } }, 10000); }, { threshold: [0, .3, .5, .7, .9] }); seen.observe(stage); }
    } else boot();
  }
  function all() { document.querySelectorAll('[data-gb3]').forEach(start); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', all); else all();
})();
