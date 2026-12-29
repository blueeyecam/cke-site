/* Look 3, Stack. Heavy rough stones, one for each day, lit from inside. Our own shader. */
(() => {
const { S, gl, loop, ten, $, free, onDays } = QF;
const F = `
uniform float N,TH,J,E,CY,DZ,FL,CUT; uniform vec2 OF; uniform vec4 SL; uniform sampler2D W;
float h1(float p){return fract(sin(p*127.1)*43758.5453);}
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*ns(p);p=p*2.03+5.1;a*=.5;}return s;}
float lit(float i){ if(i<0.||i>N-.5)return 0.; vec4 d=abs(SL-i-1.); return min(min(d.x,d.y),min(d.z,d.w))<.5?0.:1.; }
const float GAP=.13;
mat2 rot(float i){float a=(h1(i+2.)-.5)*(CUT>.5?0.:1.05)+(CUT>.5?0.:.50);return mat2(cos(a),-sin(a),sin(a),cos(a));}
float slab(vec3 p,float i){
  p.y-=(i+.5+GAP*.5)*TH; p.x-=(h1(i+5.)-.5)*(CUT>.5?.10:.24); p.z-=(h1(i+8.)-.5)*(CUT>.5?.08:.16); p.xz=rot(i)*p.xz;
  vec3 b=vec3(1.+.13*(h1(i+1.)-.5),(1.-GAP)*.5*TH,.80+.12*(h1(i+4.)-.5));
  if(CUT>.5){ float r=min(.016,TH*.08); vec3 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r; }
  // a rough stone: a slab with its corners knocked off at odd angles, no two alike
  float r=.045; b.x*=.94+.16*h1(i+13.); b.z*=1.02+.18*h1(i+17.); b.y*=.86+.14*h1(i+23.);
  vec2 f=abs(p.xz)-b.xz; float o=length(max(f,0.))+min(max(f.x,f.y),0.);
  for(int k=0;k<5;k++){ float g=float(k)*1.2566+h1(i*3.1+float(k))*1.1; o=max(o,dot(p.xz,vec2(cos(g),sin(g)))-(.80+.16*h1(i*5.7+float(k)))); }
  vec2 w=vec2(o,abs(p.y+.05*TH*(h1(i+31.)-.5)*p.x*3.)-b.y)+r; return length(max(w,0.))+min(max(w.x,w.y),0.)-r;
}
float ID; float top(){return N*TH+E;}
float map(vec3 p){
  float d=1e3; 
  float iL=clamp(floor(p.y/TH),0.,J-1.), iU=clamp(floor((p.y-E)/TH),J,N-1.);
  for(float k=-1.;k<1.5;k++){
    float a=iL+k; if(a>=0.&&a<=J-1.){float s=slab(p,a);if(s<d){d=s;ID=a;}}
    a=iU+k; if(a>=J&&a<=N-1.){float s=slab(p-vec3(0,E,0),a);if(s<d){d=s;ID=a;}}
  }
  { vec3 q=p; {float a=CUT>.5?0.:.52; q.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*q.xz;} q=abs(q-vec3(0.,(top())*.5,0.))-(CUT>.5?vec3(.86,top()*.5-TH*.5,.62):vec3(.56,top()*.5-TH*.5,.44)); float c=length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.); if(c<d){ID=-1.;return c;} }
  if(d<.05){ float c=ns(p*vec3(6.,6.,6.)+ID*7.); d+=.030*smoothstep(.62,.95,c)*ns(p*19.)+(ns(p*vec3(26.,26.,26.))-.5)*.0035; }
  return d;
}
const vec3 HOT=vec3(1.,.50,.17),WHT=vec3(1.,.83,.56);
vec3 bg(vec2 v){ // dusk behind the stack
  vec3 c=mix(CUT>.5?vec3(.085,.036,.030):vec3(.040,.034,.050),vec3(.0125,.0125,.0185),smoothstep(-.50,.40,v.y));
  return c*(1.-.35*dot(v*vec2(.7,.3),v*vec2(.7,.3)));
}
float words(vec2 px,float l){return textureLod(W,px/R,l).r;}
void main(){ float hush=1.;
  vec2 u=(gl_FragCoord.xy-.5*R)/R.x;
  vec3 ro=vec3(0.,CY,-DZ), rd=normalize(vec3(u.x-OF.x,u.y-OF.y,FL));
  vec3 col=bg(u-vec2(OF.x*.5,0.)), glow=vec3(0);
  float tg=rd.y<0.?-ro.y/rd.y:1e4;
  // box round the stack
  vec3 inv=1./rd,a=(vec3(-1.45,-.02,-1.35)-ro)*inv,b=(vec3(1.45,top()+.08,1.35)-ro)*inv,mn=min(a,b),mx=max(a,b);
  float t0=max(max(mn.x,mn.y),mn.z),t1=min(min(mx.x,mx.y),mx.z); float t=1e4; bool hit=false;
  if(t1>max(t0,0.)){ float s=max(t0,0.); for(int i=0;i<70;i++){ float d=map(ro+rd*s); if(d<.0016){hit=true;break;} s+=d*.82; if(s>t1)break; } if(hit)t=s; }
  float jn=0.; if(hit){vec3 q=ro+rd*t; map(q); if(ID<0.){ hit=false; jn=1.; float i=q.y>J*TH+E*.5?clamp(floor((q.y-E)/TH+.5),J,N-1.):floor(q.y/TH+.5); float o=i==J?E:0., gc=i*TH+(i>J?E:0.)+(GAP*TH+o)*.5, gy=abs(q.y-gc)/((GAP*TH+o)*.5), gx=abs(q.x)/.9;
      float fl=fb(vec3(q.x*2.2,q.y*3.-T*.35,T*.12)); float w=smoothstep(1.15,.10,gy+.35*gx*gx+(fl-.5)*.9);
      col=mix(vec3(.012,.008,.010),mix(HOT*vec3(1.35,1.0,.8),WHT*(CUT>.5?1.05:1.45),CUT>.5?w*w*.55:.05+.6*w*w),lit(i)); }}
  vec3 key=normalize(vec3(-.62,.62,-.5));
  if(hit){
    vec3 p=ro+rd*t; map(p); float id=ID; vec2 e=vec2(.004,0.);
    float d0=map(p); vec3 n=normalize(vec3(map(p+e.xyy)-d0,map(p+e.yxy)-d0,map(p+e.yyx)-d0));
    float up=id>=J?E:0., fy=clamp((p.y-up)/TH-id,0.,1.);
    float g1=fb(p*vec3(2.2,5.,2.2)+id*11.), g2=ns(p*46.);
    vec3 st=mix(vec3(.020,.022,.028),vec3(.058,.060,.070),smoothstep(.3,.8,g1))*(.88+.24*g2)*(CUT>.5?1.:1.55)*(.62+.8*h1(id+20.)); st+=vec3(.05,.045,.045)*(CUT>.5?1.:.8)*smoothstep(.035,.0,abs(fb(p*vec3(1.4,2.6,1.4)+id*3.)-.5))*.55;
    float li=lit(id), lu=id+1.<N?lit(id+1.):0., br=.92+.08*sin(T*1.1+id*1.7);
    float opB=(abs(id-J)<.5?1.:0.), opT=(abs(id-J+1.)<.5?1.:0.); // the open joint is brighter
    float db=(fy-GAP*.5)*TH, dt=(1.+GAP*.5-fy)*TH; db=max(db,0.);dt=max(dt-GAP*.5*TH,0.);
    float r=.010+.034*TH;
    float jl=li*br*(1.+opB*E*7.)*exp(-db/(r*(1.+opB*E*5.)))+lu*br*(1.+opT*E*7.)*exp(-dt/(r*(1.+opT*E*5.)));
    if(n.y>.5) d0=0.; if(n.y>.5) jl=lu*br*(CUT>.5?.75+opT*E*3.:.62)*(.25+.75*smoothstep(1.08,.72,max(abs(p.x)*(CUT>.5?1.:1.25),abs(p.z)*1.25)));
    float dif=max(dot(n,key),0.), sky=.5+.5*n.y;
    // the shade of the course above
    float ao=mix(1.,smoothstep(0.,.18,dt/TH+.02),step(id,N-1.5))*(.55+.45*smoothstep(0.,.1,db/TH));
    vec3 rf=reflect(rd,n);
    float box=smoothstep(.55,.95,dot(rf,normalize(vec3(-.55,.70,.10))))*.55+smoothstep(.80,.99,dot(rf,key))*.6;
    float fz=.04+.96*pow(1.-max(dot(n,-rd),0.),5.);
    col=st*(dif*vec3(1.,1.05,1.2)*1.7+sky*vec3(.30,.32,.42)*.8)*ao;
    col+=vec3(.62,.70,.86)*box*(.10+fz*.8)*(.55+.45*g2)*ao;
    col+=vec3(.55,.22,.12)*pow(max(1.+dot(n,rd),0.),4.)*.20;
    if(CUT<.5){ col*=1.38*vec3(.90,1.02,1.0); jl=n.y>.5?jl*.30:min(jl,3.)*.62; }
    if(CUT>.5&&n.z<-.5&&n.y<.5&&abs(id-J)<.5) { hush=mix(.30,1.,smoothstep(.12,.0,db)); jl=min(jl,mix(.30,1.6,smoothstep(.12,.0,db))); } // keep the words on a dark face
    col+=(st*9.*vec3(1.,.42,.13)+vec3(1.,.33,.06)*.16)*jl+WHT*.55*smoothstep(.8,2.4,jl);
    if(CUT>.5&&n.z<-.55&&abs(id-J)<.5){
      float k=R.x/390.; vec2 px=gl_FragCoord.xy; float A=words(px,0.),B=words(px,3.2),C=words(px+vec2(0.,3.)*k,1.),D=words(px-vec2(1.,2.)*k,.6);
      float rim=clamp(A-D,0.,1.);
      vec3 inn=mix(WHT*1.35,HOT*1.0,smoothstep(.0,1.,1.-C)*.75);
      col*=1.-.62*smoothstep(.0,.30,words(px,5.)); col+=HOT*B*.13*(1.-A); col*=1.-.55*clamp(words(px-vec2(0.,2.)*k,1.)-A,0.,1.);
      col=mix(col,inn*(.95+.05*br),A);
    }
  } else if(jn<.5&&tg<1e3){
    vec3 p=ro+rd*tg; float r=length(max(abs(p.xz)-vec2(.95,.75),0.));
    vec3 g=mix(vec3(.012,.010,.013),vec3(.020,.016,.019),fb(vec3(p.x*1.5,0.,p.z*1.5)));
    g*=.45+.55*smoothstep(0.,.7,r);
    { vec3 rr=vec3(rd.x,-rd.y,rd.z)+vec3(ns(p*vec3(14.,1.,14.))-.5,0.,0.)*.012; vec3 q=p+rr*((-.80-p.z)/rr.z); if(p.z<-.78){ float i=floor(q.y/TH+.5),dy=abs(q.y-(i+GAP*.5)*TH)/TH; float inb=smoothstep(1.02,.9,abs(q.x))*step(q.y,N*TH);
      g=mix(g,vec3(.012,.012,.016),inb*.8); g+=mix(HOT,WHT,.3)*exp(-dy*9.)*inb*lit(i)*.55*exp(-q.y*.9)*step(i,N-1.); } } g+=HOT*(1.1*exp(-r*4.2)+.16*exp(-r*.9))*lit(0.)*(.8+.3*ns(p*30.));
    col=mix(g,col,smoothstep(6.,34.,tg-DZ+1.));
  }
  // light seen inside the joints, and the haze round them
  { float zf=-ro.z-.80; vec3 q=ro+rd*(zf/rd.z); float ax=abs(q.x); float y=q.y;
    float i=y>J*TH+E*.5?floor((y-E)/TH+.5):floor(y/TH+.5); i=clamp(i,0.,N-1.);
    float jy=i<J-.1?i*TH+GAP*.5*TH:(i>J+.1?i*TH+E+GAP*.5*TH:J*TH+E*.5); float w=i==J?E*.5:0.;
    float dy=max(abs(y-jy)-w,0.), l=lit(i);
    if(!hit&&ax<.9&&y>0.&&y<top()) { }
    float hz=l*exp(-dy*7.)*exp(-max(ax-.8,0.)*2.4); float oj=exp(-max(abs(y-J*TH-E*.5)-E*.5,0.)*2.2)*exp(-max(ax-.8,0.)*2.)*step(.06,E);
    glow+=HOT*(hz*.05+oj*E*.55);
    float hh=clamp(y,0.,top())-y; glow+=vec3(.75,.24,.09)*.11*exp(-(max(ax-.9,0.)*1.0+abs(hh)*1.1));
  }
  col+=glow*(hit?.55:1.)*hush;
  col*=1.-.26*dot(u*vec2(1.,.7),u*vec2(1.,.7));
  col=col*(2.51*col+.03)/(col*(2.43*col+.59)+.14); col=pow(col,vec3(1./2.05));
  col+=(h3(vec3(gl_FragCoord.xy,1.))-.5)/130.;
  O=vec4(col,1.);
}`;
const c = $('.scene'), R = gl(c, F, { scale: QF.still ? 1 : .6 }), cut = R && QF.words(R, '"Hepta Slab"');
if (R) document.body.classList.add('gl');
const mark = $('.mark'), D = document.documentElement.style;
const stick = (e, u, asp, box) => { // hold the cut face still under the words, whatever the joint does
  const b = e.getBoundingClientRect(), k = u.FL / (u.DZ - .8), yc = (.5 - (b.top + b.height / 2 - box.top) / box.height) * asp;
  u.OF[1] = yc - ((u.J + .5 + .065) * u.TH + u.E - u.CY) * k; return u; };
/* The stack stands beside the words. Tall: words hang from the top stone. Low: words sit above it. */
function home(r, N) {
  const TH = .37, DZ = 15, FL = 3.55, k = FL / (DZ - .8), top = N * TH, CY = top + 1.15 + 1.1 * Math.exp(-N / 7), up = v => .5 * r.H / r.W - v / r.W, m = mark.offsetHeight;
  const foot = r.bottom - 26 - Math.min(20, r.h * .06), hi = foot - (top + .05) * k * r.W; let y = Math.max(hi, r.top + Math.min(92, r.h * .10 + Math.max(0, r.h - 300) * .25)); const low = !N || (y + m > r.bottom && y - m >= r.top);
  if (!low && y + m > r.bottom) y = Math.max(r.top + 8, r.bottom - m);
  mark.classList.toggle('low', low); D.setProperty('--mark', ((low ? Math.max(y - mark.offsetHeight + 1, r.top) : Math.max(r.top, Math.min(y, r.top + r.h - mark.offsetHeight))) - r.top).toFixed(1) + 'px');
  return { TH, DZ, FL, CY, J: Math.max(N - 1, N > 1 ? 1 : 0), E: .035, CUT: 0, OF: [.232, up(y) - (top + .05 - CY) * k] };
}
loop(t => {
  const at = document.body.dataset.at, b = ten.now(), r = free(), box = c.getBoundingClientRect(), asp = r.H / r.W; D.setProperty('--ft', r.top + 'px'); D.setProperty('--fb', r.bottom + 'px'); if (!at || !box.width) return;
  const N = S.total, h = at === 'urge' || at === 'price' ? null : home(at === 'home' ? r : { ...r, top: 60, bottom: r.H - 200, h: r.H - 260 }, N); if (!R || at === 'progress' || at === 'more') return;
  const el = $('[data-screen]:not([hidden]) [data-cut]'); cut(QF.q.has('noword') ? null : el, 2);
  const sl = [...S.slips.slice(-4), 999, 999, 999, 999].slice(0, 4); let u = h;
  if (at === 'urge') { const DZ = 5.6; u = { TH: .95, DZ, FL: 2.0, CY: 9 * .95 + .25, J: 9, E: .035 + .25 * b, CUT: 1, OF: [0, 0] }; stick(el, u, asp, box); }
  else if (at === 'price') u = { TH: .66, DZ: 6.6, FL: 2.35, CY: 6 * .66 + .55, J: 5, E: .05, CUT: 1, OF: [0, 0] }, stick(el, u, asp, box);
  R.draw(t, { N: at === 'urge' ? 30 : at === 'price' ? 6 : N, SL: at === 'home' ? sl : [at === 'urge' ? 9 : 5, at === 'urge' ? 12 : 999, 999, 999], ...u });
});
/* Progress: the same stack from the side. One stone a day, weeks marked, eight weeks at a time. */
let all = false; const more = $('[data-all]');
function chart() {
  const N = S.total, wks = Math.ceil(N / 7), from = all || wks < 9 ? 0 : (wks - 8) * 7, H = 14, W = 350, L = 66, w0 = 170, top = 20, h = (N - from) * H + top + 8; let o = '';
  $('[data-lead]').textContent = !N ? 'Your first stone goes down today.' : `One stone for every day. A mark beside a stone is an urge you rode out.`;
  more.hidden = wks < 9; more.textContent = all ? 'Show the last 8 weeks' : `Show all ${wks} weeks`;
  const rnd = i => { const v = Math.sin(i * 127.1) * 43758.5453; return v - Math.floor(v); };
  for (let d = from + 1; d <= N; d++) {
    const y = h - 8 - (d - from) * H, w = w0 - rnd(d + 40) * 52, x = L + (w0 - w) / 2 + (rnd(d) - .5) * 22, ok = S.days[d - 1], e = 2 + rnd(d + 3) * 5, f = 2 + rnd(d + 5) * 5, b = H - 2.6;
    if (ok) o += `<rect x="${x + 16}" y="${y + b - 1}" width="${w - 32}" height="3.4" rx="1.7" fill="#ffb066"/>`;
    o += `<path d="M${x + e} ${y}H${x + w - f}L${x + w} ${y + b * .45}L${x + w - f * .7} ${y + b}H${x + e * .6}L${x} ${y + b * .55}Z" fill="${ok ? 'url(#st)' : '#1d1c20'}" stroke="${ok ? 'none' : '#a39c99'}" stroke-width="1.2" stroke-linejoin="round" opacity="${ok ? .74 + rnd(d + 9) * .26 : 1}"/>`;
    if (QF.passed(d)) o += `<path d="M${L + w0 + 26} ${y + H / 2 - 1}h16" stroke="#ffb066" stroke-width="3" stroke-linecap="round"/>`;
    if (!ok) o += `<text x="${L + w0 + 26}" y="${y + H / 2 + 4}">A slip</text>`;
    if (d % 7 === 0) o += `<path d="M0 ${y - 1.5}H${L - 16}" stroke="#f3dccb" stroke-opacity=".3"/><text x="0" y="${y + 14}">Week ${d / 7}</text>`;
  }
  o += `<path d="M0 ${h - 7}H${W}" stroke="#f3dccb" stroke-opacity=".5"/>`;
  $('#stack').innerHTML = `<svg viewBox="0 0 ${W} ${h}" role="img" aria-label="Your days, drawn as a stack with one stone for each day."><defs><linearGradient id="st" x1="0" x2="1"><stop offset="0" stop-color="#9a9da6"/><stop offset=".35" stop-color="#72757f"/><stop offset="1" stop-color="#3f4149"/></linearGradient></defs>${o}</svg>`;
}
more.addEventListener('click', () => { all = !all; chart(); });
onDays(chart); chart(); QF.start();
})();
