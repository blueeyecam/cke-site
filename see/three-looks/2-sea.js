/* Look 2, Swell. A moonlit sea drawn live. Our own shader. */
(() => {
const { S, gl, loop, ten, $, free, onDays } = QF;
const F = `
uniform float A,HZ,PH,LIFT,FULL,MY,MR,DK; uniform sampler2D W;            // swell size, horizon height, moon phase 0..1, camera lift, how lit
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*ns(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return s;}
// long swell first, then wind chop riding on it
float sea(vec2 p,int n){
  float s=0.;
  s+=A*1.00*sin(p.y*.36+p.x*.07-T*.62+sin(p.x*.13)*.9);
  s+=A*.55*sin(p.y*.61-p.x*.23-T*.78+1.7);
  float cr=smoothstep(-.4,1.2,s/max(A,.01));
  float a=.115*(.55+.45*A/.5),f=1.15,g=.7;vec2 w=vec2(0);
  for(int i=0;i<n;i++){
    vec2 d=vec2(sin(g),cos(g));
    float x=dot(d,p+w)*f-T*sqrt(f*2.2);
    float c=.5+.5*sin(x);c*=c;
    w-=d*cos(x)*a*.55; s+=a*(c-.38)*(.6+.6*cr);
    a*=.79;f*=1.23;g+=2.399;
  }
  return s;
}
const vec3 INK=vec3(.006,.024,.040),HOR=vec3(.085,.205,.235),PEARL=vec3(1.,.985,.90);
vec3 M;
vec3 sky(vec3 r,float detail){
  float y=max(r.y,0.);
  vec3 c=mix(HOR*.62,INK,pow(smoothstep(0.,.62,y),.55));
  float m=max(dot(r,M),0.);
  c+=(vec3(.42,.72,.78)*.17*pow(m,9.)+vec3(.86,.95,.88)*.26*pow(m,60.)+PEARL*.30*pow(m,340.))*FULL;
  if(detail>.5){
    vec2 q=r.xz/(y+.13);
    float cl=smoothstep(.42,.86,fb(q*vec2(.8,1.7)+vec2(T*.008,0.)));
    cl*=smoothstep(.02,.16,y)*smoothstep(.95,.3,y);
    c=mix(c,INK*1.5+HOR*.35+PEARL*(.42*pow(m,26.)+.10*pow(m,5.))*FULL,cl*.72);
    vec2 g=r.xy*vec2(190.),id=floor(g);float st=h1(id);
    if(st>.9925){vec2 o=fract(g)-.5-.5*(vec2(h1(id+3.),h1(id+9.))-.5);c+=PEARL*exp(-dot(o,o)*46.)*(.35+.65*h1(id+1.))*(.75+.25*sin(T*1.3+st*900.))*smoothstep(.1,.34,y)*(1.-cl)*(1.-smoothstep(.6,1.,pow(m,30.)*3.));}
  }
  return c;
}
void main(){
  vec2 u=(gl_FragCoord.xy-.5*R)/R.x; float asp=R.y/R.x;
  float hy=(.5-HZ)*asp;                       // horizon in screen units
  vec3 ro=vec3(0.,1.55+LIFT,0.), rd=normalize(vec3(u.x,u.y-hy,1.18));
  M=normalize(vec3(.0,MY,1.18));
  vec3 col;
  if(rd.y>-.0015){ col=sky(rd,1.);
    // the moon: a real disc with seas on it and the right phase
    vec2 mp=(vec2(u.x,u.y-hy)-vec2(0.,MY))/MR; float d=length(mp);
    if(d<1.02){
      vec3 n=vec3(mp,sqrt(max(0.,1.-d*d)));
      float a=(1.-PH)*3.14159; vec3 L=normalize(vec3(sin(a),.12*sin(a),cos(a)));
      float lit=smoothstep(-.06,.42,dot(n,L));
      float se=smoothstep(.40,.68,fb(n.xy*1.55+vec2(3.1,8.4)))*.30+.13*fb(n.xy*6.)+.08*fb(n.xy*17.);
      vec3 mc=mix(col*.66+vec3(.010,.017,.018)*(1.-se)*1.2,PEARL*vec3(1.,.965,.91)*1.92*(1.-se*1.12)*(.62+.38*n.z),lit);
      col=mix(col,mc,smoothstep(1.015,.985,d));
    }
  } else {
    float t=(ro.y-.0)/-rd.y,top=A*1.6+.14,t0=max((ro.y-top)/-rd.y,.05),t1=(ro.y+top)/-rd.y; t1=min(t1,320.);
    float tt=t0,pt=t0,ph=0.,dh=0.; bool hit=false;
    for(int i=0;i<34;i++){ float k=float(i)/33.; tt=mix(t0,t1,k*k*.35+k*.65); vec3 p=ro+rd*tt; dh=p.y-sea(p.xz,4); if(dh<0.){hit=true;break;} pt=tt;ph=dh; }
    if(hit) for(int i=0;i<4;i++){ float mt=.5*(pt+tt); vec3 p=ro+rd*mt; if(p.y-sea(p.xz,6)<0.)tt=mt; else pt=mt; }
    vec3 p=ro+rd*tt; float dist=tt;
    float e=.012+dist*.0035; int N=dist<30.?17:12;
    float hh=sea(p.xz,N);
    vec3 n=normalize(vec3(hh-sea(p.xz+vec2(e,0),N),e,hh-sea(p.xz+vec2(0,e),N)));
    // fine wind ripples
    float rp=1./(1.+dist*.05); vec2 rq=p.xz*7.+T*vec2(.7,-1.1);
    n=normalize(n+vec3(ns(rq)-.5,0.,ns(rq+31.)-.5)*.34*rp);
    n=normalize(mix(n,vec3(0,1,0),smoothstep(20.,230.,dist)*.72));
    float fr=.022+.978*pow(1.-max(dot(n,-rd),0.),5.);
    vec3 r=reflect(rd,n); r.y=abs(r.y);
    vec3 deep=vec3(.006,.022,.028);
    float crest=smoothstep(-.1,1.1,hh/max(A,.12));
    deep+=vec3(.035,.115,.115)*crest*crest*(.35+.65*FULL)*smoothstep(1.,0.,dist/70.);
    col=deep+sky(r,0.)*fr*1.25;
    // the number on the horizon is mirrored in the water
    if(r.z>.05){ vec2 q=vec2(r.x,r.y)/r.z*1.18; vec2 w=(vec2(q.x,q.y+hy)*R.x+.5*R)/R;
      if(w.x>0.&&w.x<1.&&w.y<1.){ float bl=.0035+.010*smoothstep(0.,.35,hy-u.y); float a=0.; for(int i=-2;i<=2;i++) a+=texture(W,vec2(w.x+float(i)*bl*.35,w.y+float(i)*bl)).r*.2;
        col+=PEARL*a*(.16+fr*1.5)*smoothstep(.62,.05,hy-u.y); } }
    float sp=max(dot(r,M),0.);
    float lane=exp(-pow(u.x/(.10+.16*smoothstep(hy,-1.,u.y)),2.));
    col+=PEARL*FULL*(pow(sp,260.)*2.4+pow(sp,30.)*.30)*(.25+.75*lane)*min(1.,.35+fr*3.);
    col=mix(col,HOR*.55+PEARL*.10*FULL*exp(-u.x*u.x*16.),smoothstep(60.,300.,dist)*.55);
  }
  col*=1.-DK*smoothstep(hy-.12,hy-.40,u.y);
  col*=1.-.30*dot(u*vec2(1.,.62),u*vec2(1.,.62));
  col=col/(1.+col*.42); col=pow(col,vec3(.82));
  col+=(h1(gl_FragCoord.xy+fract(T))-.5)/160.;
  O=vec4(col,1.);
}`;
const c = $('.scene'), R = gl(c, F, { scale: QF.still ? 1 : .6 });
/* The moon fills over 28 clear days and stays full; the sea grows calmer. A slip never empties it. */
const st = { A: .3, HZ: 0, LIFT: 0, PH: .2, FULL: .6, MY: .5, MR: .15, DK: .5 }, D = document.documentElement.style;
/* Draw the words that stand on the horizon into a small picture the water can mirror */
let W = null, seen = '';
function mirror(hz) { if (QF.q.has('noword')) return;
  const e = $('[data-screen]:not([hidden]) [data-stand]'), app = $('.app'), box = app.getBoundingClientRect(); if (!e || !box.width) return;
  const b = e.getBoundingClientRect(), key = [e.textContent, Math.round(b.width), Math.round(box.width), Math.round(box.height), Math.round(hz), document.fonts.status].join(); if (key === seen) return; seen = key;
  const cs = getComputedStyle(e), c2 = W || (W = document.createElement('canvas')), g2 = c2.getContext('2d', { willReadFrequently: true });
  c2.width = Math.round(box.width); c2.height = Math.round(box.height); g2.fillStyle = '#000'; g2.fillRect(0, 0, c2.width, c2.height); g2.fillStyle = '#fff';
  g2.font = `${cs.fontWeight} ${cs.fontSize} Archivo`; if ('fontStretch' in g2) g2.fontStretch = 'expanded'; if ('letterSpacing' in g2) g2.letterSpacing = cs.letterSpacing;
  g2.textAlign = 'left'; g2.textBaseline = 'alphabetic'; const m = g2.measureText(e.textContent);
  g2.translate(b.left - box.left, 0); g2.scale(b.width / m.width, 1); g2.fillText(e.textContent, 0, hz - 6);
  const g = R.g; if (!R.wt) { R.wt = g.createTexture(); }
  g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, R.wt); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, true); g.texImage2D(g.TEXTURE_2D, 0, g.R8, g.RED, g.UNSIGNED_BYTE, c2);
  for (const [a, v] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, a, v);
}
/* The horizon sits where the number stands on this phone; the moon takes the sky that is left */
loop((t, dt) => {
  const at = document.body.dataset.at, g = (600 - ten.left) / 600, b = ten.now(), n = $('[data-screen]:not([hidden]) .big'); if (!n) return;
  const r = free(), foot = n.offsetTop + n.offsetHeight + 6, share = { home: .15, urge: .10, price: .125 }[at] || .15, rad = Math.min(share * r.W, .37 * r.h), my = r.top + r.h * (at === 'home' ? .50 : .52);
  const full = Math.min(1, S.clear / 28), ph = Math.min(1, .16 + full * .84), calm = Math.min(1, S.clear / 60);
  const to = { HZ: foot / r.H, MY: (foot - my) / r.W, MR: rad / r.W, PH: at === 'price' ? 1 : ph, FULL: at === 'price' ? 1 : .5 + .5 * ph, ...(at === 'urge' ? { A: .66 * (1 - .82 * g), LIFT: .25 + b * 1.4, DK: .5 } : at === 'price' ? { A: .10, LIFT: .2, DK: .5 } : { A: .34 - .2 * calm, LIFT: 0, DK: .66 }) };
  const k = dt && st.HZ ? 1 - Math.exp(-dt * 2.6) : 1; for (const i in to) st[i] = k === 1 ? to[i] : st[i] + (to[i] - st[i]) * k;
  const hz = st.HZ * r.H; D.setProperty('--ride', (hz - foot).toFixed(2) + 'px'); D.setProperty('--hz', foot); D.setProperty('--fb', r.bottom + 'px'); c.style.transform = r.scroll ? `translateY(${-r.scroll}px)` : '';
  if (R) { mirror(hz); R.draw(t, st); }
});
/* Progress: each week is a line of sea, each urge that passed is a swell on it. Eight weeks at a time. */
let all = false; const more = $('[data-all]');
function chart() {
  const el = $('#sea'), W = 390, rowH = 70, wks = Math.max(1, Math.ceil(S.total / 7)), from = all ? 0 : Math.max(0, wks - 8), H = (wks - from) * rowH + 26, sw = W / 7; let o = '', lab = '';
  $('[data-lead]').textContent = !S.total ? 'Your first week starts today.' : `Every swell is an urge that passed.${S.slips.length ? ' A ring is a slip, and the water carries on after it.' : ''}`;
  more.hidden = wks < 9; more.textContent = all ? 'Show the last 8 weeks' : `Show all ${wks} weeks`;
  const lift = d => QF.passed(d) ? 18 + d * 37 % 24 : 0;
  for (let w = from; w < wks; w++) {
    const y = 58 + (w - from) * rowH; let pts = [], n = Math.min(7, S.total - w * 7), end = n === 7 ? W : Math.max(n * sw, 14);
    for (let x = 0; x <= end; x += 3) { let v = 1.6 * Math.sin(x * .09 + w * 2) + 1.1 * Math.sin(x * .21 + w); for (let i = 0; i < 7; i++) { const q = (x - (i + .5) * sw) / 15; v -= lift(w * 7 + i + 1) * Math.exp(-q * q); } pts.push([x, y + v]); }
    const sl = S.slips.filter(d => d > w * 7 && d <= w * 7 + 7).map(d => ((d - 1) % 7 + .5) * sw);
    const line = pts.map((p, i) => { const gap = sl.some(x => Math.abs(x - p[0]) < 11); return gap ? '' : (i && !sl.some(x => Math.abs(x - pts[i - 1][0]) < 11) ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join('');
    const k = .5 + .5 * (w - from + 1) / (wks - from);
    o += `<path d="M0 ${y + 60}${pts.map(p => 'L' + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('')}L${end} ${y + 60}Z" fill="url(#sg)"/><path d="${line}" fill="none" stroke="#e9f1ee" stroke-opacity="${k}" stroke-width="1.8" stroke-linecap="round"/>`;
    sl.forEach(x => o += `<circle cx="${x}" cy="${y}" r="5" fill="none" stroke="#e9f1ee" stroke-width="1.8"/>`);
    if (w === wks - 1 && end < W) o += `<circle cx="${end}" cy="${pts.at(-1)[1]}" r="4" fill="#fff"/><path d="M${end + 12} ${y}H${W}" stroke="#e9f1ee" stroke-opacity=".3" stroke-width="1.5" stroke-dasharray="1 7" stroke-linecap="round"/><text x="${Math.min(end + 14, W - 60)}" y="${y - 12}" fill="#eef5f3" font-size="14">Today</text>`;
    lab += `<span class="wk" style="top:${((y + 24) / H * 100).toFixed(1)}%">Week ${w + 1}</span>`;
  }
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Your days, one line of sea for each week."><defs><linearGradient id="sg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#17343a"/><stop offset=".8" stop-color="#081216" stop-opacity=".96"/><stop offset="1" stop-color="#081216" stop-opacity=".0"/></linearGradient></defs>${o}</svg>${lab}`;
}
more.addEventListener('click', () => { all = !all; chart(); });
onDays(chart); chart(); QF.start();
})();
