/* Look studies. Shared behaviour for the three looks:
   sample days, screen changes, the ten minutes, and one small WebGL helper.
   No requests, no storage, no tracking. */
(function () {
  const q = new URLSearchParams(location.search);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const still = q.has('still');               // one drawn frame, for pictures and tests
  const DPR = Math.min(+q.get('dpr') || devicePixelRatio || 1, 2);

  /* Sample days (Example). 1 = clear, 0 = a slip. The default is 23 days with one slip. */
  const S = { urges: 0, extra: 0 };
  const urge = d => d <= S.total && S.days[d - 1] && (d * 7919 % 100 < 30 || (S.extra && d === S.total));   // days with a sample urge that passed
  function set(total, slips) {
    const days = Array.from({ length: total }, (_, i) => slips.includes(i + 1) ? 0 : 1), clear = days.reduce((a, b) => a + b, 0);
    let run = 0; for (let i = days.length - 1; i >= 0 && days[i]; i--) run++;
    Object.assign(S, { total, slips, days, clear, run, slipped: total > 0 && !days[total - 1] }); S.urges = days.filter((_, i) => urge(i + 1)).length + S.extra;
  }
  { const n = q.has('days') ? Math.max(0, Math.min(3650, +q.get('days') || 0)) : 23; set(n, (q.has('slips') ? q.get('slips').split(',').map(Number) : [10, 41, 77, 160, 288]).filter(d => d > 0 && d <= n && (q.has('slips') || d < n))); }

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  /* Words that follow the days. data-pl="clear|day|days" picks one or many. */
  let kind = '';                                // one kind line after "It passed"
  const say = () => kind || (S.slipped ? (S.clear > 1 ? `A slip today. ${S.clear} clear days still count.` : S.clear ? 'A slip today. 1 clear day still counts.' : 'A slip today. You can start again from here.')
    : !S.total ? 'Today is where you start.' : S.run === S.total ? (S.total === 1 ? 'Day one is done.' : 'No slips so far.') : `Day ${S.run} since the last slip.`);
  function put() {
    $$('[data-v]').forEach(e => { e.textContent = S[e.dataset.v]; });
    $$('[data-pl]').forEach(e => { const [k, one, many] = e.dataset.pl.split('|'); e.textContent = S[k] === 1 ? one : many; });
    $$('[data-outof]').forEach(e => e.textContent = S.total ? 'out of ' + S.total : 'so far');
    $$('[data-runline]').forEach(e => { if (e.textContent !== say()) e.textContent = say(); });
    $$('[data-slip]').forEach(e => e.textContent = S.slipped ? 'Undo that slip' : 'I slipped');
    document.body.dataset.digits = String(S.clear).length;
  }
  function change(total, slips) { set(total, slips); put(); changes.forEach(h => h()); hooks.forEach(h => h(current, current)); }
  function slip() { // today becomes a slip, or stops being one; nothing before it changes
    kind = ''; const n = S.total || 1, off = S.slipped; if (!off) slip.from = S.total;
    if (off) { const back = slip.from === undefined ? n : slip.from; change(back, S.slips.filter(d => d !== n)); sheet(false); } else { change(n, [...S.slips, n]); sheet(true); }
  }
  let opener = null;
  function sheet(on) { const s = $('.sheet'); if (!s || s.hidden === !on) return; s.hidden = !on; document.body.classList.toggle('sheeted', on); $$('.screen [data-slip],.screen .acts .go,.tabs').forEach(e => e.inert = on); if (on) { opener = document.activeElement; $('h2', s).focus({ preventScroll: true }); } else { const b = $('[data-screen=home] [data-slip]'); b && document.body.dataset.at === 'home' && b.focus({ preventScroll: true }); } }
  /* A button that only works in the finished app says so, in a line that is already on the screen */
  const notes = new Map();
  function note(b) {
    const e = b.querySelector('[data-noteline]') || $('[data-noteline]', b.closest('.screen')); if (!e) return;
    const was = notes.get(e); if (was) clearTimeout(was.id); const text = was ? was.text : e.textContent;
    e.setAttribute('aria-live', 'polite'); e.classList.add('noted'); e.textContent = b.dataset.note;
    notes.set(e, { text, id: setTimeout(() => { e.textContent = text; e.classList.remove('noted'); notes.delete(e); }, 7000) });
  }
  /* The room really left for the picture, measured from the page itself */
  function free() {
    const s = $('[data-screen]:not([hidden])'), a = s && $('[data-art]', s), p = $('.app'), W = p.clientWidth, H = p.clientHeight;
    if (!a) return { top: 0, bottom: H, h: H, W, H, scroll: 0 };
    return { top: a.offsetTop, bottom: a.offsetTop + a.offsetHeight, h: a.offsetHeight, W, H, scroll: s.scrollTop };
  }

  /* Screens */
  let current = null, from = 'home'; const hooks = [], changes = [];
  function go(name, push = true) {
    if (!$(`[data-screen="${name}"]`)) name = 'home';
    const was = current; current = name; if (name === 'price' && was && was !== 'price') from = was; sheet(false);
    document.body.dataset.at = name;
    $$('[data-screen]').forEach(s => { const on = s.dataset.screen === name; s.hidden = !on; s.inert = !on; if (on) s.scrollTop = 0; });
    $$('[data-tab]').forEach(t => t.dataset.tab === name ? t.setAttribute('aria-current', 'page') : t.removeAttribute('aria-current'));
    if (push) history.replaceState(null, '', location.pathname + location.search + '#' + name);
    if (name === 'urge') ten.start(); else ten.stop();
    hooks.forEach(h => h(name, was));
    const h = $(`[data-screen="${name}"] [data-focus]`); if (was && h) h.focus({ preventScroll: true });
  }

  /* Ten minutes: breathe in for 4, out for 6 */
  const ten = {
    left: 600, breath: 0, word: '', said: '', t0: 0, id: 0,
    start() {
      this.left = q.has('left') ? +q.get('left') : 600; this.t0 = performance.now(); clearInterval(this.id);
      this.tick(); if (!still) this.id = setInterval(() => this.tick(), 200);
    },
    stop() { clearInterval(this.id); },
    tick() {
      const s = still ? (+q.get('t') || 3.2) : (performance.now() - this.t0) / 1000;
      const left = Math.max(0, Math.ceil((q.has('left') ? +q.get('left') : 600) - (still ? 0 : s)));
      this.left = left; const c = s % 10, inn = c < 4;
      this.breath = inn ? .5 - .5 * Math.cos(Math.PI * c / 4) : .5 + .5 * Math.cos(Math.PI * (c - 4) / 6);
      const w = left ? inn ? 'Slowly in' : 'Longer out' : 'You stayed.';
      if (w !== this.word) { this.word = w; $$('[data-breath]').forEach(e => e.textContent = w); }
      const tx = Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0');
      document.body.classList.toggle('done', !left); $$('[data-ask]').forEach(e => { const m = left ? e.dataset.ask : 'That is the whole ten minutes.'; if (this.said !== m && !notes.has(e)) { e.textContent = this.said = m; } }); $$('[data-pace]').forEach(e => { const m = left ? e.dataset.pace : 'Stay as long as you like.'; if (e.textContent !== m) e.textContent = m; });
      $$('[data-left]').forEach(e => e.textContent = tx);
      document.documentElement.style.setProperty('--gone', (1 - left / 600).toFixed(4));
    },
    now() { // smooth value for the art
      if (still) return this.breath;
      const c = ((performance.now() - this.t0) / 1000) % 10;
      return c < 4 ? .5 - .5 * Math.cos(Math.PI * c / 4) : .5 + .5 * Math.cos(Math.PI * (c - 4) / 6);
    }
  };

  /* One full-size quad with a fragment shader. scale = share of screen pixels drawn. */
  function gl(canvas, frag, opt = {}) {
    const g = q.has('nogl') ? null : canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'low-power', preserveDrawingBuffer: true });
    if (!g) { document.body.classList.add('no-gl'); return null; }
    const mk = (t, s) => { const o = g.createShader(t); g.shaderSource(o, s); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS)) throw Error(g.getShaderInfoLog(o)); return o; };
    const p = g.createProgram();
    g.attachShader(p, mk(g.VERTEX_SHADER, '#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0,1);}'));
    g.attachShader(p, mk(g.FRAGMENT_SHADER, '#version 300 es\nprecision highp float;precision highp int;uniform vec2 R;uniform float T;out vec4 O;\n' + frag));
    g.bindAttribLocation(p, 0, 'a'); g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) throw Error(g.getProgramInfoLog(p));
    g.useProgram(p); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer());
    g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
    const loc = {}, L = n => n in loc ? loc[n] : (loc[n] = g.getUniformLocation(p, n));
    return {
      g, draw(t, u = {}) {
        const r = canvas.getBoundingClientRect(), k = DPR * (opt.scale || 1), w = Math.round(r.width * k), h = Math.round(r.height * k);
        if (!w || !h) return; if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
        g.viewport(0, 0, w, h); g.uniform2f(L('R'), w, h); g.uniform1f(L('T'), t);
        for (const k in u) { const v = u[k]; Array.isArray(v) ? g['uniform' + v.length + 'f'](L(k), ...v) : g.uniform1f(L(k), v); }
        g.drawArrays(g.TRIANGLES, 0, 3);
      },
      tex(n, unit, w, h, data, fmt) {
        const t = g.createTexture(); g.activeTexture(g.TEXTURE0 + unit); g.bindTexture(g.TEXTURE_2D, t);
        g.texImage2D(g.TEXTURE_2D, 0, fmt === 1 ? g.R16F : g.RGBA16F, w, h, 0, fmt === 1 ? g.RED : g.RGBA, g.FLOAT, data);
        for (const [a, b] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, a, b);
        g.uniform1i(L(n), unit);
      }
    };
  }

  /* Draw loop: about 30 a second, only while the page is seen; one frame if motion is reduced. */
  function loop(fn) {
    const t0 = performance.now(); let last = 0;
    const one = () => fn((+q.get('t') || 3.2), 0);
    if (still || reduced) { one(); addEventListener('resize', one); addEventListener('scroll', one, true); hooks.push(() => one()); Promise.all([...document.fonts].map(f => f.load())).then(one, one); if (reduced && !still) setInterval(() => document.body.dataset.at === 'urge' && one(), 1000); return; }
    const f = now => { requestAnimationFrame(f); if (document.hidden || now - last < 31) return; const dt = Math.min(.1, (now - last) / 1000); last = now; fn((now - t0) / 1000 + 3.2, dt); };
    requestAnimationFrame(f);
  }

  let kindId = 0;
  document.addEventListener('click', e => {
    const t = e.target, a = t.closest('[data-go]'), n = t.closest('[data-note]'), f = t.closest('[data-fold]');
    if (t.closest('[data-passed]')) { if (S.total && !S.slipped && S.total * 7919 % 100 >= 30 && !S.extra) S.extra = 1; set(S.total, S.slips); kind = 'You stayed with it, and it passed.'; clearTimeout(kindId); kindId = setTimeout(() => { kind = ''; put(); }, 9000); put(); changes.forEach(h => h()); }
    if (n) return note(n);
    if (f) { const o = f.getAttribute('aria-expanded') !== 'true'; f.setAttribute('aria-expanded', o); $('#' + f.getAttribute('aria-controls')).hidden = !o; return; }
    if (a) { e.preventDefault(); go(a.dataset.go === 'back' ? from : a.dataset.go); }
    if (t.closest('[data-slip]')) slip();
    if (t.closest('[data-shut]')) sheet(false);
    if (t.closest('[data-hide]')) document.body.classList.toggle('covered');
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { document.body.classList.remove('covered'); sheet(false); } });
  if (q.has('bar')) document.body.classList.add('bar');
  window.QF = { S, passed: urge, q, still, reduced, DPR, go, ten, gl, loop, free, on: h => hooks.push(h), onDays: h => changes.push(h), $, $$, start() { put(); go(location.hash.slice(1) || 'home'); document.body.classList.add('ready'); } };
})();
