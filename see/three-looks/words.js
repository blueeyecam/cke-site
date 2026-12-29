/* Draws a piece of on-screen text into a small picture, so the art can mirror it or cut it into stone.
   The real text stays in the page for screen readers and for phones without WebGL. */
QF.words = function (R, font, stretch) {
  const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }); let seen = '';
  return function (e, k) {
    const app = document.querySelector('.app').getBoundingClientRect(), g = R.g; k = k || 1;
    if (!app.width) return;
    const r = document.createRange(); if (e) r.selectNodeContents(e); const b = e ? r.getBoundingClientRect() : null;
    const key = e ? e.textContent + Math.round(b.top) + '/' + Math.round(b.left) + '/' + Math.round(b.width) + document.fonts.status : 'none'; if (key === seen) return; seen = key;
    c.width = Math.round(app.width * k); c.height = Math.round(app.height * k); x.setTransform(k, 0, 0, k, 0, 0); x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height);
    if (e) {
      const cs = getComputedStyle(e); x.fillStyle = '#fff'; x.font = `${cs.fontWeight} ${cs.fontSize} ${font}`; if (stretch && 'fontStretch' in x) x.fontStretch = stretch; if ('letterSpacing' in x) x.letterSpacing = cs.letterSpacing;
      const m = x.measureText(e.textContent), base = b.top - app.top + b.height / 2 + (m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2;
      x.save(); x.translate(b.left - app.left, base); x.scale(b.width / m.width, 1); x.fillText(e.textContent, 0, 0); x.restore();
    }
    if (!R.wt) R.wt = g.createTexture(); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, R.wt); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, true);
    g.texImage2D(g.TEXTURE_2D, 0, g.R8, g.RED, g.UNSIGNED_BYTE, c); g.generateMipmap(g.TEXTURE_2D);
    for (const [a, v] of [[g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, a, v);
  };
};
