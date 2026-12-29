/* Look 1, First light. A real hill, built in the page: one lamp for each day, the newest nearest you. Our own terrain and shader. */
(() => {
const { S, gl, loop, ten, $, free, onDays } = QF;
const N = 512, X0 = -12, Z0 = -2, SZ = 24;                   // map cells, and where the map sits in the world
const cl = (v, a, b) => Math.min(b, Math.max(a, v)), ss = (a, b, v) => { v = cl((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }, mix = (a, b, t) => a + (b - a) * t;
const h2 = (x, y) => { let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263); n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967295; };
const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * f * (f * (f * 6 - 15) + 10); g = g * g * g * (g * (g * 6 - 15) + 10); return mix(mix(h2(i, j), h2(i + 1, j), f), mix(h2(i, j + 1), h2(i + 1, j + 1), f), g); };
const ridge = (x, y, o) => { let s = 0, a = .5, w = 1; for (let i = 0; i < o; i++) { let v = 1 - Math.abs(vn(x, y) * 2 - 1); v *= v; s += v * a * w; w = cl(v * 1.6, 0, 1); [x, y] = [x * 1.62 + y * 1.21 + 9.2, -x * 1.21 + y * 1.62 + 3.7]; a *= .5; } return s; };
const TOPZ = 17;
function rock(x, z) {
  const up = ss(1, TOPZ, z), side = Math.abs(x + .4 * Math.sin(z * .5)), notch = ss(1.2, 7.5, side);
  let h = 6.6 * Math.pow(up, 1.15) + notch * (1.0 + 4.3 * up) + ss(3, 11, side) * 1.6 * up;
  h += (ridge(x * .19 + 4.1, z * .19 + 1.3, 8) - .42) * (1.1 + 3.9 * notch) * (.35 + .65 * up);
  h += (vn(x * .9, z * .9) - .5) * .5 * (1 - notch);
  if (z > TOPZ) h -= (z - TOPZ) * (z - TOPZ) * .22 * (1 - notch * .75);
  return h;
}
/* The path: switchbacks that tighten as they climb. at(f) with f from 0 to 1. */
const at = f => { const z = mix(3.4, TOPZ - .2, Math.pow(f, .92)), A = mix(2.05, .95, Math.pow(f, .8)), p = f * Math.PI * 6.4 + .5; return [A * Math.asin(.965 * Math.sin(p)) / 1.3 - .15 * Math.sin(z * .5), z]; };
const PN = 420, path = Array.from({ length: PN + 1 }, (_, i) => at(i / PN));
let ph = path.map(p => rock(p[0], p[1])); for (let k = 0; k < 26; k++) ph = ph.map((v, i) => (ph[Math.max(0, i - 1)] + v * 2 + ph[Math.min(PN, i + 1)]) / 4);
/* The last 28 days stand one by one, today nearest you. Days before that are one soft line further off. */
const LAST = 28, P = k => { k = cl(k, 0, 1) * PN; const j = Math.min(PN - 1, Math.floor(k)), q = k - j, p = path[j], r = path[j + 1]; return { x: mix(p[0], r[0], q), z: mix(p[1], r[1], q), y: mix(ph[j], ph[j + 1], q) }; };
const slot = i => .066 + .634 * Math.pow(i / (LAST - 1), .9);      // i = 0 is today
let lamps = [], line = [], ver = 0;
const hr = new Float32Array(N * N), wr = new Float32Array(N * N), map = new Float32Array(N * N * 4);
for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
  const x = X0 + i / (N - 1) * SZ, z = Z0 + j / (N - 1) * SZ; let h = rock(x, z), best = 9, bh = 0;
  if (Math.abs(x) < 3.2 && z > 2.6 && z < TOPZ + 1) for (let k = 0; k <= PN; k++) { const dx = x - path[k][0], dz = z - path[k][1], d = dx * dx + dz * dz; if (d < best) { best = d; bh = ph[k]; } }
  best = Math.sqrt(best); hr[j * N + i] = mix(h, bh, ss(.52, .13, best)); wr[j * N + i] = ss(.24, .10, best);
}
function light() {
  lamps = []; line = []; const n = S.total, old = Math.max(0, n - LAST);
  for (let i = 0; i < Math.min(n, LAST); i++) lamps.push({ ...P(slot(i)), ok: S.days[n - 1 - i], today: !i });
  if (old) { const end = .73 + .27 * cl(Math.pow(old / 337, .6), .05, 1), c = Math.max(6, Math.round((end - .73) * 170)); for (let i = 0; i <= c; i++) line.push(P(mix(.73, end, i / c))); }
  const src = [...lamps.filter(l => l.ok).map(l => [l, l.today ? 1.7 : 1]), ...line.filter((_, i) => i % 3 === 0).map(l => [l, .45])];
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const o = j * N + i, h = hr[o], x = X0 + i / (N - 1) * SZ, z = Z0 + j / (N - 1) * SZ; let L = 0;
    if (Math.abs(x) < 5) for (const [l, p] of src) { const dx = x - l.x, dz = z - l.z, dy = h - l.y - .42, d = dx * dx + dy * dy + dz * dz; if (d < 5) L += p * .085 / (.05 + d) * Math.exp(-d * .8); }
    map.set([h, wr[o], 1.5 * L / (1 + .75 * L), 0], o * 4);
  }
  ver++;
}
light();
const HS = `uniform sampler2D H; const vec3 O0=vec3(${X0}.,0.,${Z0}.); const float SZ=${SZ}.;
vec4 hm(vec2 p){return texture(H,(p-O0.xz)/SZ);}
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<6;i++){s+=a*ns(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return s;}`;
/* First picture, drawn once per screen: the hill without its lamps on the left half, lamp light on the right half. */
const BASE = HS + `
uniform vec3 C; uniform vec3 V; uniform float DAWN,MAP;   // camera, lens shift and length, how near first light is
const vec3 NIGHT=vec3(.012,.022,.042),SLATE=vec3(.060,.105,.160),ROSE=vec3(.62,.26,.23),APR=vec3(1.,.60,.32);
vec3 sky(vec2 q){ // q is the direction on the screen, 0 at eye level
  float y=q.y-.115; vec3 c=mix(SLATE*(.9+DAWN*.5),NIGHT*(1.+DAWN*1.6),smoothstep(-.05,.85,y));
  float g=exp(-pow(max(y,0.)*(5.6-3.*DAWN),1.15))*exp(-q.x*q.x*(3.6-2.*DAWN));
  c+=mix(ROSE,APR,smoothstep(.16,-.02,y))*g*(.10+.95*DAWN);
  c+=ROSE*.30*exp(-max(y,0.)*3.)*DAWN;
  float cl=smoothstep(.50,.78,fb(q*vec2(1.6,7.)+3.)); c+=(ROSE*.55+APR*.3)*cl*(.02+.30*DAWN)*exp(-max(y,0.)*3.4)*smoothstep(0.,.08,y);
  vec2 s=q*230.,id=floor(s); float st=h1(id); if(st>.9935){ vec2 o=fract(s)-.5-.6*(vec2(h1(id+3.),h1(id+9.))-.5); c+=vec3(.85,.93,1.)*exp(-dot(o,o)*30.)*(.25+.75*h1(id+1.))*smoothstep(.08,.45,y)*(1.-.75*DAWN);} 
  return c; }
float far(float x,float k){return fb(vec2(x*k+k*3.1,k))-.5;}
void main(){
  bool lampPass=gl_FragCoord.x>R.x*.5; vec2 R2=vec2(R.x*.5,R.y), fc=vec2(gl_FragCoord.x-(lampPass?R2.x:0.),gl_FragCoord.y);
  vec2 u=(fc-.5*R2)/R2.x; vec3 col;
  if(MAP>.5){ // the same hill from above, as a contour map
    vec2 p=vec2(u.x*V.x,V.y+u.y*V.x); vec4 m=hm(p); float e=V.x/R2.x; 
    float hx=hm(p+vec2(.05,0)).x-hm(p-vec2(.05,0)).x, hz=hm(p+vec2(0,.05)).x-hm(p-vec2(0,.05)).x; float sl=length(vec2(hx,hz))*10.;
    float v=m.x*4.; float lw=sl*4.*e+.0001; float l=smoothstep(1.3,.4,abs(fract(v+.5)-.5)/lw)*smoothstep(.42,.1,lw); float v5=v/5.; float lm=smoothstep(1.9,.8,abs(fract(v5+.5)-.5)*5./lw);
    vec3 n=normalize(vec3(-hx,.1,-hz)); float sh=dot(n,normalize(vec3(-.6,.6,.5)));
    col=mix(vec3(.020,.036,.058),vec3(.050,.082,.118),clamp(m.x/13.,0.,1.))*(.55+.75*sh); col+=vec3(.26,.40,.50)*(l*.22+lm*.38);
    col=mix(col,vec3(.42,.40,.38),m.y*.42);
    if(lampPass) col=vec3(1.,.55,.20)*m.z*.55;
    O=vec4(pow(col,vec3(1./2.1)),1.); return; }
  vec3 rd=vec3(u.x-V.x,u.y-V.y,V.z); vec3 r=normalize(rd); vec2 q=rd.xy/V.z*1.6;
  col=sky(q);
  // two far ranges
  float a=.045+far(q.x,3.)*.22, b=.005+far(q.x+5.,4.5)*.20;
  col=mix(col,mix(sky(vec2(q.x,.13)),SLATE,.55)*.80,smoothstep(.003,-.003,q.y-a)); col=mix(col,mix(sky(vec2(q.x,.13)),SLATE*.8,.72)*.62,smoothstep(.003,-.003,q.y-b));
  float t=.3; bool hit=false; vec3 p; float dt=0.;
  for(int i=0;i<260;i++){ p=C+r*t; if(p.z>SZ+O0.z-.1||p.y>16.)break; float d=p.y-(p.z<O0.z?hm(vec2(p.x,O0.z)).x:hm(p.xz).x); if(d<.0015*t){hit=true;break;} dt=max(d*.34,.012); t+=dt; }
  if(hit){
    vec4 m=hm(p.xz); float e=max(.024,t*.0016);
    vec3 n=normalize(vec3(hm(p.xz-vec2(e,0)).x-hm(p.xz+vec2(e,0)).x,2.*e,hm(p.xz-vec2(0,e)).x-hm(p.xz+vec2(0,e)).x));
    vec2 bp=p.xz*9.; float bw=(1.-m.y*.65)*clamp(6./t,.12,1.); vec3 nb=normalize(n+vec3(ns(bp)-ns(bp+vec2(.35,0)),0.,ns(bp)-ns(bp+vec2(0,.35)))*.55*bw+vec3(fb(p.xz*2.7)-.5,0.,fb(p.xz*2.7+9.)-.5)*.35*bw);
    float rk=fb(p.xz*3.+p.y*1.7); vec3 alb=mix(vec3(.10,.115,.13),vec3(.19,.20,.21),rk);
    alb=mix(alb,vec3(.105,.120,.098),smoothstep(5.2,1.5,p.y)*smoothstep(.72,.92,n.y)*.75); // low grass
    float snow=smoothstep(.60,.80,nb.y+(rk-.5)*.35)*smoothstep(3.4,7.2,p.y+(rk-.5)*3.); alb=mix(alb,vec3(.74,.82,.92),snow*.92);
    alb=mix(alb,vec3(.34,.31,.28)*(.8+.4*ns(p.xz*30.)),m.y*.85);
    if(lampPass){ vec3 w=vec3(1.,.52,.17); col=alb*w*m.z*2.9*(.55+.45*nb.y)+w*m.z*.010; }
    else {
      vec3 moon=normalize(vec3(-.70,.52,-.30)); float s=1.,st=.06; for(int i=0;i<34;i++){ vec3 q2=p+moon*st; if(q2.z<O0.z+.1)break; float d=q2.y-hm(q2.xz).x; s=min(s,9.*d/st); if(s<.01)break; st+=clamp(d*.6,.05,.5);} s=clamp(s,0.,1.); s=s*s*(3.-2.*s);
      float dif=max(dot(nb,moon),0.)*s; vec3 back=normalize(vec3(0.,.16,1.)); float bl=max(dot(nb,back),0.);
      col=alb*((vec3(.60,.76,.95)*dif*1.25+vec3(.060,.100,.160)*(.45+.55*nb.y))*(.30+.70*smoothstep(1.5,7.5,p.y))*(1.+DAWN*.9)+APR*bl*(.12+1.5*DAWN)*smoothstep(3.,8.,p.y)+ROSE*DAWN*.42*(.4+.6*nb.y));
      col+=alb*mix(ROSE,APR,.6)*pow(1.-max(dot(nb,-r),0.),3.)*(.10+.8*DAWN)*smoothstep(4.,8.,p.y);
    }
    float fog=1.-exp(-max(t-7.,0.)*.030); fog*=.85; vec3 fc2=mix(SLATE*.60,sky(vec2(q.x,.125)),.35);
    col=lampPass?col*(1.-fog*.6):mix(col,fc2,fog);
  } else if(lampPass) col=vec3(0.);
  if(!lampPass){ col*=1.-.24*dot(u*vec2(1.,.6),u*vec2(1.,.6)); }
  col=col*(2.51*col+.03)/(col*(2.43*col+.59)+.14); O=vec4(pow(col,vec3(1./2.1)),1.);
}`;
/* Second picture, every frame: puts the two together, moves the mist and lets the lamplight breathe.
   Up close, the lantern is two pictures of our own model (art/lantern.py): one by moonlight, one by its flame. */
const LIVE = `uniform sampler2D B,LM,LW; uniform float G,MIST,LAN,BR; uniform vec4 IM; uniform vec2 FL; // IM: left, top, width, height in px from the top left
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*ns(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return s;}
vec3 aces(vec3 c){return clamp(c*(2.51*c+.03)/(c*(2.43*c+.59)+.14),0.,1.);}
void main(){ vec2 w=gl_FragCoord.xy/R; vec3 a=texture(B,vec2(w.x*.5,w.y)).rgb, l=texture(B,vec2(.5+w.x*.5,w.y)).rgb;
  a=pow(a,vec3(2.1)); l=pow(l,vec3(2.1)); vec2 u=(gl_FragCoord.xy-.5*R)/R.x;
  vec3 c=a+l*G; float m=smoothstep(.38,.80,fb(vec2(u.x*1.5+T*.010,u.y*4.6-T*.004)))*exp(-pow((u.y+.12)*3.1,2.)); c=mix(c,vec3(.115,.165,.215)+l*.8,m*MIST);
  if(LAN>.5){
    vec2 px=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y), q=(px-IM.xy)/IM.zw; float fl=.965+.035*ns(vec2(T*2.1,1.))+.02*(ns(vec2(T*7.,4.))-.5);
    float g=mix(.13,1.05,BR)*fl; vec2 d=(px-(IM.xy+FL*IM.zw))/IM.z;
    c*=.80; c+=vec3(1.,.50,.18)*(exp(-dot(d,d)*mix(26.,9.,BR))*.12+exp(-length(d)*mix(5.5,3.0,BR))*.07)*g; // light in the cold air
    if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){
      vec4 mo=texture(LM,q); vec3 cm=pow(mo.rgb,vec3(2.1))/1.6, cw=pow(texture(LW,q).rgb,vec3(2.1))*6.;
      float e=smoothstep(0.,.16,min(q.x,1.-q.x))*smoothstep(1.,.86,q.y);
      vec3 far=cw*exp(-length(d)*mix(3.4,0.,BR));                      // at the end of a breath the light draws in close
      vec3 L=cm*1.15+far*g*.95;
      // the flame: a soft drop, blue at the wick
      vec2 f=d; f.y=-f.y; float h=mix(.052,.082,BR)*(1.+.05*(fl-.96)*10.), y=f.y/h; f.x-=.006*sin(T*1.3)*max(y,0.)*max(y,0.)+.0025*sin(T*3.7+y*2.);
      float wd=.0145*mix(.86,1.08,BR)*pow(clamp(y+.10,0.,1.),.42)*pow(clamp(1.-y,0.,1.),.72)*1.75, r=abs(f.x)/max(wd,1e-4), in1=smoothstep(1.2,.40,r)*smoothstep(-.10,.04,y)*smoothstep(1.,.80,y);
      float core=smoothstep(1.,.1,r)*smoothstep(.02,.30,y)*smoothstep(.98,.45,y);
      vec3 fc=mix(vec3(1.25,.42,.07),vec3(3.6,2.5,1.25),core); fc=mix(vec3(.16,.26,.60),fc,smoothstep(-.06,.17,y));
      L=mix(L,fc*mix(.85,1.15,BR),in1*.94); L+=vec3(1.,.48,.13)*(.35*exp(-dot(d-vec2(0.,-.035),d-vec2(0.,-.035))*900.)+.10*exp(-dot(d,d)*160.))*g;
      vec3 bg=c; c=aces(L)*1.0; c=mix(c,vec3(0.),0.); c=c+bg*(1.-mo.a); c=mix(bg,c,e);
    }
  }
  c+=(h1(gl_FragCoord.xy+fract(T))-.5)/300.; O=vec4(pow(max(c,0.),vec3(1./2.1)),1.); }`;
const mk = () => document.createElement('canvas'), c = $('.scene'), LR = gl(c, LIVE, { scale: 1 });
const bc = mk(); const BR = LR && gl(bc, BASE); if (BR) BR.tex('H', 0, N, N, map);
/* Where to stand. Each camera is set from the room left on this phone, so the nearest lamp is never under a button. */
const T0 = P(slot(0)), FAR = P(.74), TOP = P(1);
function cam(name, r) {
  const { W, H } = r, day = cl(S.clear / 120, 0, 1), low = Y => (H / 2 - Y) / W;
  if (name === 'progress') { const k = Math.min(W / 9.4, r.h / 14.9), v = W / k; return { C: [0, 0, 0], V: [v, 10.2 - low(r.top + r.h / 2) * v, 0], DAWN: 0, MAP: 1 }; }
  if (name === 'price') { const C = [0, 6.6, -5.2], z = 1.75, q = z / (TOP.z - C[2]); return { C, V: [0, low(r.top + r.h * .60) - (TOP.y - C[1]) * q, z], DAWN: .85, MAP: 0 }; }
  if (name === 'urge' || name === 'more') return { C: [.3, 6.4, 2.2], V: [0, -.02, 1.5], DAWN: .05, MAP: 0 };
  const C = [0, 5.6, -5.2], a = (T0.y - C[1]) / (T0.z - C[2]), b = (FAR.y - C[1]) / (FAR.z - C[2]), z = cl(r.h * .70 / W / (b - a), .8, 1.9);
  return { C, V: [0, low(r.bottom - 14) - a * z, z], DAWN: .08 + .42 * Math.pow(day, .7), MAP: 0 };
}
let tex = {}, m = null;
function base(name) {
  const b = c.getBoundingClientRect(), r = free(), k = QF.DPR, w = Math.round(b.width * k), h = Math.round(b.height * k); m = cam(name, r); if (!w || !LR) return; const g = LR.g;
  const scene = name === 'more' ? 'urge' : name, key = [w, h, Math.round(r.top), Math.round(r.bottom), ver].join();
  if (!tex[scene] || tex[scene].key !== key) {
    if (tex[scene]) g.deleteTexture(tex[scene].t);
    if (BR.ver !== ver) { const G = BR.g; G.activeTexture(G.TEXTURE0); G.texImage2D(G.TEXTURE_2D, 0, G.RGBA16F, N, N, 0, G.RGBA, G.FLOAT, map); BR.ver = ver; }
    bc.width = w * 2; bc.height = h; bc.getBoundingClientRect = () => ({ width: w * 2 / k, height: h / k }); BR.draw(0, m);
    tex[scene] = { key, t: put(0, bc, true) };
  }
  g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, tex[scene].t);
}
function put(unit, src, flip) { const g = LR.g, t = g.createTexture(); g.activeTexture(g.TEXTURE0 + unit); g.bindTexture(g.TEXTURE_2D, t); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, flip); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL, g.NONE);
  g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, src); for (const [a, v] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, a, v); return t; }
/* The lantern pictures */
const pic = s => new Promise((y, n) => { const i = new Image(); i.onload = () => y(i); i.onerror = n; i.src = s; });
let lit = null, dark = null, close = false; const K = LANTERN;
Promise.all([pic(K.lit), pic(K.dark), LR && pic(K.moon), LR && pic(K.warm)]).then(([a, b, mo, wa]) => { lit = a; dark = b; if (LR) { const g = LR.g; put(1, mo, false); put(2, wa, false); LR.draw(0, {}); g.uniform1i(g.getUniformLocation(g.getParameter(g.CURRENT_PROGRAM), 'LM'), 1); g.uniform1i(g.getUniformLocation(g.getParameter(g.CURRENT_PROGRAM), 'LW'), 2); close = true; } dispatchEvent(new Event('resize')); });
/* The lamps on the path, small and exact, on their own layer */
const lc = $('.lamps'), x = lc.getContext('2d');
const glow = (list) => { const p = mk(); p.width = p.height = 128; const s = p.getContext('2d'), g = s.createRadialGradient(64, 64, 0, 64, 64, 64); list.forEach(a => g.addColorStop(...a)); s.fillStyle = g; s.fillRect(0, 0, 128, 128); return p; };
const warm = glow([[0, 'rgba(255,206,136,.85)'], [.08, 'rgba(255,172,88,.60)'], [.22, 'rgba(255,138,52,.24)'], [.5, 'rgba(255,120,40,.07)'], [1, 'rgba(255,110,30,0)']]), cold = glow([[0, 'rgba(196,222,242,.55)'], [.35, 'rgba(170,205,232,.26)'], [1, 'rgba(150,190,220,0)']]);
const RATIO = K.s[0] / K.s[1];
function dots(name, t) {
  const r = free(), k = QF.DPR, W = r.W, H = r.H; if (lc.width !== Math.round(W * k)) lc.width = Math.round(W * k); if (lc.height !== Math.round(H * k)) lc.height = Math.round(H * k);
  x.setTransform(k, 0, 0, k, 0, 0); x.clearRect(0, 0, W, H); const flat = m.MAP, sy = name === 'progress' || name === 'price' ? -r.scroll : 0; c.style.transform = lc.style.transform = sy ? `translateY(${sy}px)` : ''; if (name === 'urge' || name === 'more') return;
  const at = l => { if (flat) return [(l.x / m.V[0] + .5) * W, H / 2 - (l.z - m.V[1]) / m.V[0] * W, 1]; const q = m.V[2] / (l.z - m.C[2]); return [((l.x - m.C[0]) * q + m.V[0] + .5) * W, H / 2 - ((l.y - m.C[1]) * q + m.V[1]) * W, q * W]; };
  const add = (im, X, Y, g, a) => { x.globalCompositeOperation = 'lighter'; x.globalAlpha = a; x.drawImage(im, X - g, Y - g, g * 2, g * 2); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; };
  const edge = name === 'price' ? r.bottom - 8 : 1e4;
  /* older days: a soft line, never more than a glow */
  line.forEach((l, i) => { const [X, Y, u] = at(l); if (Y > edge) return; add(warm, X, Y - (flat ? 0 : u * .16), flat ? 9 : Math.max(5, u * .42), flat ? .30 : .26); });
  if (line.length && flat) { x.strokeStyle = 'rgba(255,190,112,.75)'; x.lineWidth = 2; x.lineCap = 'round'; x.beginPath(); line.forEach((l, i) => { const [X, Y] = at(l); i ? x.lineTo(X, Y) : x.moveTo(X, Y); }); x.stroke(); }
  const one = (l, i) => {
    const [X, Y, u] = at(l); if (Y > edge) return;
    if (flat) { const z = cl(m.V[0] / W * -260 + 15, 7, 9);
      if (l.ok) { add(warm, X, Y, l.today ? 30 : 17, .9); x.fillStyle = '#fff0d2'; x.beginPath(); x.arc(X, Y, l.today ? 5 : 3.2, 0, 7); x.fill(); }
      else { add(cold, X, Y, 20, .9); x.fillStyle = '#0d141d'; x.strokeStyle = '#d9e8f3'; x.lineWidth = 2; x.beginPath(); x.arc(X, Y, 5.5, 0, 7); x.fill(); x.stroke(); }
      if (l.today) { x.strokeStyle = 'rgba(255,240,214,.85)'; x.lineWidth = 1.5; x.beginPath(); x.arc(X, Y, 11, 0, 7); x.stroke(); } return; }
    let s = u * mix(1.02, 1.18, cl(i / 27, 0, 1)); if (!l.ok) s = Math.max(s * 1.06, 34); const lh = s * .66, lw = lh * RATIO, top = Y - s, foot = top + lh, pw = Math.max(1.4, s * .075), br = .93 + .07 * Math.sin(t * 1.3 + i * 2.1);
    // snow at the foot, then the post, lit from its own side
    const p = x.createLinearGradient(X - pw / 2, 0, X + pw / 2, 0); if (l.ok) { p.addColorStop(0, '#2a1a10'); p.addColorStop(.55, '#6d4424'); p.addColorStop(1, '#22150d'); } else { p.addColorStop(0, '#6e8191'); p.addColorStop(.4, '#33414d'); p.addColorStop(1, '#141b23'); }
    x.fillStyle = 'rgba(4,8,13,.45)'; x.beginPath(); x.ellipse(X, Y, pw * 1.5, pw * .5, 0, 0, 7); x.fill(); x.fillStyle = p; x.fillRect(X - pw / 2, foot - 1, pw, Y - foot + 1);
    if (l.ok) { const g = lh * (l.today ? 2.7 : 1.75); add(warm, X, top + lh * .62, g, br * (l.today ? .85 : .62)); }
    else add(cold, X, top + lh * .55, lh * 1.15, .62);
    if (lit) x.drawImage(l.ok ? lit : dark, X - lw / 2, top, lw, lh);
    if (l.ok) add(warm, X, top + lh * .64, lh * .55, br * .75);
    else if (dark) { x.globalCompositeOperation = 'lighter'; x.globalAlpha = .16; x.drawImage(dark, X - lw / 2, top, lw, lh); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; }
  };
  lamps.map((l, i) => [l, i]).reverse().forEach(([l, i]) => l.ok && one(l, i)); lamps.forEach((l, i) => l.ok || one(l, i));   // a slip is drawn last so nothing hides it
  if (!lamps.length && name === 'home') { const [X, Y, u] = at(T0), s = u * 1.02, w = s * .075; x.fillStyle = '#4a5865'; x.fillRect(X - w / 2, Y - s * .4, w, s * .4); x.fillStyle = '#e4edf5'; x.beginPath(); x.ellipse(X, Y - s * .4, w * .85, w * .42, 0, 0, 7); x.fill(); }
}
/* Words that count the lamps honestly */
function words() {
  const n = S.total, old = Math.max(0, n - LAST), bad = S.slips.length, many = (k, a, b) => k === 1 ? a : b.replace('#', k), e = $('[data-lead]');
  e.textContent = !n ? 'Your first lamp stands at the bottom of the path.' : !old ? `One lamp a day, today at the bottom.${bad ? many(bad, ' The dark one is a slip. The others stay lit.', ' The # dark ones are slips. The others stay lit.') : ''}`
    : `The last ${LAST} days stand one by one, today at the bottom. The line above them is the ${old} before${bad ? many(bad, '. One slip in all.', '. # slips in all.') : '.'}`;
  $('[data-older]').hidden = !old;
}
onDays(() => { light(); words(); });
loop((t) => {
  const n = document.body.dataset.at || 'home', b = ten.now(), r = free(), st = document.documentElement.style; st.setProperty('--ft', r.top + 'px'); st.setProperty('--fb', r.bottom + 'px'); base(n); if (!m) return;
  const k = QF.DPR, body = r.h * .65, iw = body / ((K.foot - K.top) * K.h / K.w), ih = iw * K.h / K.w;
  if (LR) LR.draw(t, { G: n === 'urge' ? .25 + .75 * b : 1 + .05 * Math.sin(t * .9), MIST: n === 'progress' ? 0 : n === 'price' ? .45 : .30, LAN: n === 'urge' && close ? 1 : 0, BR: b, IM: [(r.W - iw) / 2 * k, (r.top + r.h * .05 - K.top * ih) * k, iw * k, ih * k], FL: [.5, .462] });
  dots(n, t);
});
words(); QF.start();
})();
