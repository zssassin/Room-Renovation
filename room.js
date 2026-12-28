// The room engine: baked light (seven separate groups, mixed live), local reflections, a real mirror, parts that open, and the original scan.
import * as T from './three.module.min.js';
import { FIN, VIEWS, TOUR } from './data.js';
export const $ = i => document.getElementById(i), V = (x, y, z) => new T.Vector3(x, y, z), mix = (a, b, t) => a + (b - a) * t, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), sst = t => t * t * t * (t * (6 * t - 15) + 10);
export { T };
export const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, stage = $('stage'), canvas = $('view');
export const on = {};   // the page listens here: on.view, on.light, on.tick, on.design, on.tour
const tell = (k, ...a) => on[k]?.(...a);

/* ------------------------------------------------------------ files, with real progress */
const SHARED = { 'wood.jpg': 636, 'detail.jpg': 491, 'plaster.jpg': 307, 'floor_stone.jpg': 476, 'rug.jpg': 685, 'print.jpg': 49, 'screen_a.jpg': 31, 'screen_b.jpg': 69, 'out_day.jpg': 75, 'out_gold.jpg': 73, 'out_night.jpg': 42 };
const got = {}, LM = [0, 1, 2, 3, 4, 5, 6]; let onBytes = null;
const kept = new Map();   // files of designs already fetched, so switching back and forth is quick
async function bytes(name, kb = 560) {
  if (kept.has(name)) { got[name] = 1; onBytes?.(); return kept.get(name); }
  const r = await fetch('a/' + name); if (!r.ok) throw new Error(name + ' ' + r.status);
  if (!r.body) return r.blob(); const rd = r.body.getReader(), out = []; let n = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; out.push(value); n += value.length; got[name] = Math.min(.98, n / 1024 / kb); onBytes?.(); }
  got[name] = 1; onBytes?.(); const b = new Blob(out, { type: r.headers.get('content-type') || '' }); if (/^[dhx]\d/.test(name)) kept.set(name, b); return b;
}
export async function warmUp(list) {   // fetch the other designs quietly while nothing else is loading
  if (small || navigator.connection?.saveData) return; for (const n of list) for (const f of [`d${n}.json`, ...LM.map(i => `d${n}_${i}.jpg`), `h${n}.json`, ...(stand[n] ? [`x${n}_${stand[n]}.json`, `x${n}_${stand[n]}.jpg`, `h${n}_${stand[n]}.jpg`] : [])]) { while (onBytes) await new Promise(r => setTimeout(r, 400)); if (!kept.has(f)) try { const q = await fetch('a/' + f, { priority: 'low' }); if (q.ok) kept.set(f, await q.blob()); } catch { return; } }
}
const small = matchMedia('(pointer:coarse)').matches && Math.min(screen.width, screen.height) < 700;   // phones get half size light maps
async function picture(name, srgb, wrap, scale = 1) {
  const b = await bytes(name, SHARED[name]), o = { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }; let im;
  try { im = await createImageBitmap(b, o); if (scale < 1) { const s = await createImageBitmap(im, { resizeWidth: im.width * scale | 0, resizeHeight: im.height * scale | 0, resizeQuality: 'high' }); im.close?.(); im = s; } } catch { im = await createImageBitmap(b); }
  const t = new T.Texture(im); t.flipY = false; t.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace; t.wrapS = t.wrapT = wrap ? T.RepeatWrapping : T.ClampToEdgeWrapping; t.needsUpdate = true; return t;
}
const pics = new Map();
export function tex(name, srgb = true, wrap = true) {
  if (!pics.has(name)) pics.set(name, picture(name, srgb, wrap).then(t => { t.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy()); t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; return t; }).catch(e => { pics.delete(name); throw e; }));
  return pics.get(name);
}
const lightmap = name => picture(name, false, false, small ? .5 : 1).then(t => { t.generateMipmaps = false; t.minFilter = T.LinearFilter; return t; });
async function unpack(name, kb) {
  const s = atob(JSON.parse(await (await bytes(name, kb)).text()).join('')), z = new Uint8Array(s.length); for (let i = 0; i < z.length; i++) z[i] = s.charCodeAt(i);
  const buf = await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer(), n = new DataView(buf).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))); let o = 4 + n;
  const take = (A, cnt, k) => { const w = A.BYTES_PER_ELEMENT, a = new A(cnt * k), S = k * w, src = new Uint8Array(buf, o, cnt * S), dst = new Uint8Array(a.buffer); for (let j = 0; j < S; j++) for (let i = 0, q = j * cnt; i < cnt; i++) dst[i * S + j] = src[q + i]; for (let i = k; i < a.length; i++) a[i] += a[i - k]; o += cnt * S; return a; };
  h.geo = h.m.map(m => {
    const g = new T.BufferGeometry(), q = take(Uint16Array, m.n, 3), P = new Float32Array(m.n * 3); for (let i = 0; i < P.length; i++) P[i] = h.lo[i % 3] + q[i] / 65535 * (h.hi[i % 3] - h.lo[i % 3]); g.setAttribute('position', new T.BufferAttribute(P, 3));
    if (m.nr) { const a = take(Int8Array, m.n, 3), N = new Int8Array(m.n * 4); for (let i = 0; i < m.n; i++) { N[4 * i] = a[3 * i]; N[4 * i + 1] = a[3 * i + 1]; N[4 * i + 2] = a[3 * i + 2]; } g.setAttribute('normal', new T.BufferAttribute(N, 4, true)); }
    const u = take(Uint16Array, m.n, 2), U = new Float32Array(m.n * 2); for (let i = 0; i < U.length; i++) U[i] = m.u0[i & 1] + u[i] / 65535 * m.us[i & 1]; g.setAttribute('uv', new T.BufferAttribute(U, 2));
    if (m.lm) g.setAttribute('uv1', new T.BufferAttribute(take(Uint16Array, m.n, 2), 2, true)); if (m.id) g.setAttribute('id', new T.BufferAttribute(new Float32Array(take(Uint8Array, m.n, 1)), 1));
    g.setIndex(new T.BufferAttribute(m.i32 ? take(Uint32Array, m.t * 3, 1) : take(Uint16Array, m.t * 3, 1), 1)); return g;
  }); return h;
}

/* ------------------------------------------------------------ renderer and shared shader state */
export const gl = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); gl.autoClear = false; gl.outputColorSpace = T.LinearSRGBColorSpace; gl.debug.checkShaderErrors = false;
export const scene = new T.Scene(), cam = new T.PerspectiveCamera(50, 1, .03, 60), before = new T.Scene();
const PROBE = V(-.20, 1.32, -.10), CS = 256, LW = () => ({ value: LM.map(() => V(0, 0, 0)) });
export const U = {
  lk: { value: LM.map(() => new T.Vector2()) }, lw: LW(), lw1: LW(), lw2: LW(), lw3: LW(), lwc: LW(),       // light weights: the room, inside the almirah, the passage, the closed curtain
  tDet: { value: null }, tEnv: { value: null }, envOn: { value: 0 }, eye: { value: V(0, 0, 0) }, pro: { value: PROBE }, bMin: { value: V(-1.499, 0, -1.16) }, bMax: { value: V(1.22, 2.874, 1.63) }, clipY: { value: 99 }, tRef: { value: null }, refM: { value: new T.Matrix4() }, refOn: { value: 0 }, time: { value: 0 }, wind: { value: 0 }, rain: { value: 0 }, tvC: { value: 0 }, tvK: { value: 0 }
}; LM.forEach(i => U['lm' + i] = { value: null });
const VS = `varying vec3 vP,vN;varying vec2 vU,vL;attribute vec2 uv1;uniform float time,wind;void main(){vec4 w=modelMatrix*vec4(position,1.);
#ifdef CLOTH
float h=clamp((2.29-w.y)/2.2,0.,1.);w.x+=wind*h*(.018*sin(time*1.15+w.z*4.3)+.009*sin(time*2.3+w.z*11.+w.y*2.));w.z+=wind*h*.006*sin(time*1.7+w.z*7.);
#endif
vP=w.xyz;vN=(normalMatrix*normal)*mat3(viewMatrix);vU=uv;vL=uv1;gl_Position=projectionMatrix*viewMatrix*w;}`;
const ENV = `#define ENVMAP_TYPE_CUBE_UV
#define CUBEUV_TEXEL_WIDTH ${1 / (3 * CS)}
#define CUBEUV_TEXEL_HEIGHT ${1 / (4 * CS)}
#define CUBEUV_MAX_MIP ${Math.log2(CS).toFixed(1)}
#include <common>
#include <cube_uv_reflection_fragment>
`;
/* what plays on the TV: four slow scenes, all drawn here */
const TV = `uniform float time,tvC,tvK;float tn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec4 h=fract(sin(vec4(dot(i,vec2(127.1,311.7)),dot(i+vec2(1,0),vec2(127.1,311.7)),dot(i+vec2(0,1),vec2(127.1,311.7)),dot(i+vec2(1,1),vec2(127.1,311.7))))*43758.545);return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);}
float tf(vec2 p){return tn(p)*.5+tn(p*2.03+7.)*.26+tn(p*4.1+3.)*.14+tn(p*8.3)*.10;}
vec3 tvpic(vec2 q){float t=time;q.y=1.-q.y;float a=1.78;vec3 c;
 if(tvC<.5){c=mix(vec3(.95,.50,.26),vec3(.10,.16,.42),smoothstep(.25,1.,q.y));float s=length((q-vec2(.66,.52))*vec2(a,1.));c+=vec3(1.,.62,.30)*.55*exp(-s*5.);c=mix(c,vec3(1.75,1.22,.66),smoothstep(.074,.071,s));c=mix(c,vec3(1.,.72,.56),.35*smoothstep(.52,.75,tf(vec2(q.x*2.6+t*.012,q.y*7.))));for(int i=0;i<5;i++){float k=float(i),h=.50-k*.085+.10*(tf(vec2(q.x*(1.6+k*.5)+t*(.004+.006*k)+k*9.,k))-.5)*(1.6-.1*k);c=mix(c,mix(vec3(.62,.36,.38),vec3(.06,.07,.15),k/4.),smoothstep(h+.004,h-.004,q.y));}}
 else if(tvC<1.5){vec2 p=vec2((q.x-.5)*a,q.y);float wv=tf(vec2(p.x*2.2,p.y*1.5-t*.75))-.5;float n1=tf(vec2(p.x*3.6+wv*1.5,p.y*1.8-t*1.15)),n2=tf(vec2(p.x*8.5+wv*3.,p.y*3.9-t*2.3));float ht=(.66*exp(-pow(abs(p.x)/.50,2.6))+.02)*(.62+.62*tn(vec2(p.x*4.3+5.,t*.55)));float h=p.y-.13,k=clamp(1.-h/ht,0.,1.);float v=clamp(((n1*.66+n2*.34)*1.25+k*.95-.98)*2.1,0.,1.)*smoothstep(-.09,.02,h)*smoothstep(.86,.40,abs(p.x));
  c=vec3(.010,.0045,.003)+vec3(.9,.30,.08)*.055*exp(-length((p-vec2(0.,.26))*vec2(1.,1.25))*2.7);c=mix(c,vec3(1.05,.20,.020),smoothstep(.0,.42,v));c=mix(c,vec3(1.55,.62,.10),smoothstep(.30,.72,v));c=mix(c,vec3(1.75,1.22,.52),smoothstep(.66,1.,v));
  float eb=smoothstep(.075,.0,p.y-.03*tn(vec2(p.x*7.,2.)))*smoothstep(1.05,.55,abs(p.x)*1.25);c=mix(c,vec3(1.0,.24,.04)*(.12+1.1*pow(tn(vec2(p.x*26.,p.y*34.)),2.)*(.65+.35*sin(t*.9+p.x*9.))),eb);
  for(int i=0;i<3;i++){vec2 A=i==0?vec2(-.54,.085):i==1?vec2(-.30,.20):vec2(-.12,.055),B=i==0?vec2(.50,.125):i==1?vec2(.22,.075):vec2(.46,.215);float R=i==0?.062:.050;vec2 d=B-A;float s=clamp(dot(p-A,d)/dot(d,d),0.,1.);float D=length(p-A-d*s)-R*(1.+.12*(tn(vec2(s*9.,float(i)*5.))-.5));if(D<0.){float y=(p-A-d*s).y/R;float bk=tf(vec2(s*24.+float(i)*9.,y*2.2));vec3 lg=vec3(.030,.017,.011)*(.5+bk)+vec3(.95,.34,.08)*.16*smoothstep(-.1,1.,y)*(.6+.4*sin(t*7.+s*3.))*k;lg+=vec3(1.3,.30,.04)*smoothstep(.60,.78,bk)*smoothstep(.35,-.7,y)*(.55+.45*sin(t*1.1+s*11.));float fr=.55*smoothstep(.55,1.,tn(vec2(p.x*6.+float(i)*3.,p.y*3.-t*1.6)))*smoothstep(.2,.9,v);c=mix(c,lg,smoothstep(0.,-.007,D)*(1.-fr));}}
  vec2 sp=vec2(p.x*9.,p.y*5.-t*1.7);vec2 g=floor(sp);float rr=fract(sin(dot(g,vec2(41.7,17.3)))*4373.5);c+=vec3(1.5,.55,.12)*step(.955,rr)*smoothstep(.10,.02,length(fract(sp)-vec2(.5+.3*sin(t*2.+rr*40.),.5)))*smoothstep(.95,.3,p.y)*smoothstep(.75,.2,abs(p.x));}
 else if(tvC<2.5){float hz=.56;vec3 sky=mix(vec3(.98,.80,.62),vec3(.36,.60,.80),smoothstep(hz,1.,q.y));if(q.y>hz)c=mix(sky,vec3(1.),.45*smoothstep(.50,.78,tf(vec2(q.x*3.+t*.010,(q.y-hz)*9.))));else{float d=(hz-q.y)/hz,z=1./(d+.05);float w=tf(vec2((q.x-.5)*z*2.6,z*1.8+t*.55))-.5+.5*(tf(vec2((q.x-.5)*z*7.,z*5.+t*.9))-.5);c=mix(vec3(.13,.36,.44),vec3(.03,.13,.21),d);c=mix(c,vec3(.98,.80,.62),clamp(.35+w*2.2,0.,1.)*(1.-d)*.85);c+=vec3(1.,.86,.66)*smoothstep(.16,.36,w)*exp(-pow((q.x-.5)*5.,2.))*(1.1-d);float sh=smoothstep(.10,.0,q.y-.05*sin(t*.5)-.03*tf(vec2(q.x*5.,t*.2)));c=mix(c,vec3(.93,.95,.93),sh*.8);}}
 else{c=mix(vec3(.010,.020,.050),vec3(.02,.06,.10),1.-q.y);vec2 u=q*vec2(178.,100.),g=floor(u);float s=fract(sin(dot(g,vec2(12.98,78.23)))*43758.5);c+=step(.992,s)*(.45+.35*sin(t*2.+s*900.))*smoothstep(.26,.08,length(fract(u)-.5));for(int i=0;i<3;i++){float k=float(i),x=q.x*(2.2+k)+k*3.7,b=.42+.16*k+.16*(tf(vec2(x*.6+t*.03,k+t*.02))-.5);float r=tf(vec2(x*7.+sin(t*.12+k)*1.4,t*.12+k));float v=smoothstep(b-.01,b+.05,q.y)*exp(-(q.y-b)*(5.5-k))*r;c+=mix(vec3(.10,1.,.52),vec3(.45,.25,.95),clamp((q.y-b)*2.6,0.,1.))*v*.95;}c=mix(c,vec3(.004,.008,.014),smoothstep(.0,.006,.16+.07*tf(vec2(q.x*7.,4.))-q.y));}
 return c;}
`;
const FS = `uniform sampler2D lm0,lm1,lm2,lm3,lm4,lm5,lm6,tDet,tEnv,tMap,tRef;uniform vec2 lk[7];uniform vec3 lw[7];uniform vec3 c0,c1,c2,emi,detM,eye,pro,bMin,bMax;uniform vec4 pA,pB;uniform vec2 sc;uniform float envOn,clipY,refOn,emW,dimK,vis;uniform mat4 refM;
varying vec3 vP,vN;varying vec2 vU,vL;
${ENV}
#ifdef TVS
${TV}
#endif
vec3 dec(vec3 c,vec2 k){return k.x*(exp(c*k.y)-1.);}
vec3 toBox(vec3 R){vec3 P=clamp(vP,bMin+.01,bMax-.01),t=(mix(bMin,bMax,step(0.,R))-P)/(R+sign(R)*1e-5+1e-6);return P+R*min(t.x,min(t.y,t.z))-pro;}
float lum(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
void main(){
  if(vP.y>clipY)discard;
#ifdef GONE
  if(vis<.999&&ign(gl_FragCoord.xy)>=vis)discard;
#endif
  vec3 Vw=normalize(eye-vP),Ng=normalize(vN);
#ifdef THIN
  if(dot(Ng,Vw)<0.)Ng=-Ng;
#endif
  float rough=pA.x,f0=pA.y,metal=pA.z,fuzz=pA.w;vec3 alb=c0;
#ifdef FIG
  float fg=texture2D(tMap,vU*sc).r;alb=mix(c0,c1,fg);rough+=(fg-.5)*.10;
#endif
#ifdef RUG
  vec3 rg=texture2D(tMap,vU*sc).rgb;alb=mix(mix(c0,c1,rg.r),c2*(.8+.4*rg.b),rg.g);
#endif
#ifdef MAP
  alb*=texture2D(tMap,vU*sc).rgb;
#endif
  vec3 N=Ng;
#ifdef DET
  vec2 q=vU*pB.x,qx=dFdx(q),qy=dFdy(q);float d=dot(texture2D(tDet,q).rgb,detM);float fade=1.-smoothstep(.0010,.0055,max(length(qx),length(qy)));alb*=max(0.,1.+(d-.5)*2.*pB.y);rough=clamp(rough+(.5-d)*.25*pB.y,.04,1.);
  {float hx=dot(texture2D(tDet,q+qx).rgb,detM)-d,hy=dot(texture2D(tDet,q+qy).rgb,detM)-d;vec3 sx=dFdx(vP),sy=dFdy(vP),r1=cross(sy,Ng),r2=cross(Ng,sx);float D=dot(sx,r1);vec3 g=sign(D)*(hx*r1+hy*r2);N=normalize(abs(D)*Ng-g*pB.z*fade);if(any(isnan(N)))N=Ng;}
#endif
  float nv=clamp(dot(N,Vw),.02,1.);
  vec3 E=dec(texture2D(lm0,vL).rgb,lk[0])*lw[0]+dec(texture2D(lm1,vL).rgb,lk[1])*lw[1]+dec(texture2D(lm2,vL).rgb,lk[2])*lw[2]+dec(texture2D(lm3,vL).rgb,lk[3])*lw[3]+dec(texture2D(lm4,vL).rgb,lk[4])*lw[4]+dec(texture2D(lm5,vL).rgb,lk[5])*lw[5]+dec(texture2D(lm6,vL).rgb,lk[6])*lw[6];E*=dimK;
  vec3 col=alb*(1.-metal)*E*(1.+fuzz*pow(1.-nv,2.6));
  if(envOn>0.){
    vec3 iG=textureCubeUV(tEnv,toBox(Ng),1.).rgb;
#ifdef DET
    vec3 iN=textureCubeUV(tEnv,toBox(N),1.).rgb;col*=clamp(lum(iN)/max(lum(iG),1e-4),.45,1.8);
#endif
    vec3 R=reflect(-Vw,N);R=normalize(mix(R,N,rough*rough*.5));vec3 pre=textureCubeUV(tEnv,toBox(R),rough).rgb;float so=clamp(lum(E)/max(lum(iG),1e-4),0.,1.6);so=mix(so,min(1.,so*2.),1.-rough);
    vec4 qq=rough*vec4(-1,-.0275,-.572,.022)+vec4(1,.0425,1.04,-.04);float a4=min(qq.x*qq.x,exp2(-9.28*nv))*qq.x+qq.y;vec2 ab=vec2(-1.04,1.04)*a4+qq.zw;vec3 F=mix(vec3(f0),alb,metal);
#ifdef FLOOR
    if(refOn>0.){vec4 s=refM*vec4(vP,1.);vec2 b=s.xy/s.w+N.xz*.02;float j=ign(gl_FragCoord.xy)*6.2832,sp=.0035+rough*.012;vec3 rf=vec3(0);for(int i=0;i<5;i++){float an=j+float(i)*2.4,ra=sp*sqrt(float(i)+.6);rf+=textureLod(tRef,b+vec2(cos(an),sin(an))*ra,1.2+rough*4.).rgb;}pre=mix(pre*so,rf/5.,.82);so=1.;}
#endif
    col+=pre*so*(F*ab.x+ab.y);
  }
#ifdef TVS
  col+=tvpic(vU)*tvK;
#endif
#ifdef EMI
#ifdef MAP
  col+=texture2D(tMap,vU*sc).rgb*emi*emW;
#else
  col+=emi*emW;
#endif
#endif
#ifdef SHEER
  float op=pB.w*smoothstep(.0,.55,abs(dot(Ng,Vw)));col*=1.-op;gl_FragColor=vec4(col,1.-op);
#else
  gl_FragColor=vec4(col,1.);
#endif
}`;
export const lin = c => new T.Vector3(...c.map(x => { x /= 255; return x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }));
/* finishes: the same colour objects are shared by every material of a slot, so one change recolours all of it, in every design */
const C3 = (...c) => ({ value: new T.Vector3(...(c.length ? c : [1, 1, 1])) }), SL = { floorT: { value: null }, floor: C3(), floorR: { value: .34 }, skirt: C3(), wall: C3(), wall1: C3(), lacq: C3(), wood: C3(), wood1: C3(), accent: C3(), base: C3(), drape: C3(), chair: C3(), rug: C3(), rug1: C3(), nback: C3(), metal: C3(), metalR: { value: .3 } };
export const EM = { 2: { value: 0 }, 3: { value: 0 }, 4: { value: 0 }, 5: { value: 0 }, 6: { value: 0 }, 7: { value: 0 }, scr: { value: .4 } }, one = { value: 1 };
const DAY1 = V(1, 1, 1);
async function material(name, m, ls, vis, own) {   // vis: how much of the thing is there. own: light maps of its own
  const d = {}, slot = m.slot, f = (a, b) => ({ value: new T.Vector3(...(a || b || [1, 1, 1])) }), rough = { value: m.rough ?? .8 };
  const u = { ...U, lw: ls ? U['lw' + ls] : U.lw, c0: SL[slot] || f(m.rgb), c1: SL[slot + '1'] || f(m.rgb1, m.rgb), c2: SL.accent, sc: { value: new T.Vector2(...(m.scale || [1, 1])) }, tMap: { value: null }, detM: { value: V(+(m.det === 'r'), +(m.det === 'g'), +(m.det === 'b')) }, pA: { value: new T.Vector4(rough.value, m.f0 ?? .04, m.metal || 0, m.fuzz || 0) }, pB: { value: new T.Vector4(m.dscale || 1, m.dk || 0, m.det === 'g' ? 3e-4 : m.det === 'r' ? 1e-4 : name === 'wall' ? 1.1e-4 : 2e-4, m.open || 0) }, emi: f(null, [0, 0, 0]), emW: { value: 0 }, dimK: { value: 1 } };
  if (name === 'floor') { u.tMap = SL.floorT; d.MAP = 1; if (ls !== 2) d.FLOOR = 1; rougher.push([u.pA, SL.floorR]); } else if (name === 'rug') { d.RUG = 1; u.tMap.value = await tex(m.tex, false); } else if (m.tex) { d[m.kind === 1 ? 'FIG' : 'MAP'] = 1; u.tMap.value = await tex(m.tex, m.kind !== 1); }
  if (slot === 'metal') rougher.push([u.pA, SL.metalR]); if (m.det) d.DET = 1; if (m.open) d.SHEER = 1; if (m.open || name.startsWith('leaf') || name === 'drape') d.THIN = 1; if (m.open || name === 'drape') d.CLOTH = 1; if (name === 'tv') d.TVS = 1;
  if (vis) { d.GONE = 1; u.vis = vis; } if (own) Object.assign(u, own, { lw: U.lwc });
  if (m.emit && name !== 'tv') { d.EMI = 1; u.emi.value.set(...m.emit); u.emW = /^(screen|glow)/.test(name) ? EM.scr : EM[m.egrp]; }
  const M = new T.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: u, defines: d, side: d.THIN ? T.DoubleSide : T.FrontSide });
  if (m.open) Object.assign(M, { transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor });
  return M;
}
const rougher = [];
export const pick = { floor: 'stone', wall: 'bone', wood: 'walnut', fabric: 'indigo', metal: 'brass' };
export async function finish(s, k, own) {   // own: a colour of the viewer's choice for the walls
  pick[s] = own ? own : k; const f = own ? null : FIN[s][k];
  if (s === 'floor') { const t = await tex(f[1]); if (pick.floor !== k) return; SL.floorT.value = t; SL.floor.value.set(...f[2]); SL.floorR.value = f[3]; SL.skirt.value.copy(lin(f[4])); }
  else if (s === 'wall') { if (own) { const c = [1, 3, 5].map(i => parseInt(own.slice(i, i + 2), 16)); SL.wall.value.copy(lin(c)); SL.wall1.value.copy(lin(c.map(x => x * .86))); SL.lacq.value.copy(lin(c.map(x => x * .965 + 2))); } else { SL.wall.value.copy(lin(f[1])); SL.wall1.value.copy(lin(f[2])); SL.lacq.value.copy(lin(f[3])); } }
  else if (s === 'wood') { SL.wood.value.copy(lin(f[1])); SL.wood1.value.copy(lin(f[2])); }
  else if (s === 'fabric') ['accent', 'base', 'drape', 'chair', 'rug', 'rug1', 'nback'].forEach((n, i) => SL[n].value.copy(lin(f[i + 1])));
  else { SL.metal.value.copy(lin(f[1])); SL.metalR.value = f[2]; }
  rougher.forEach(([v, r]) => v.value.x = r.value); redo();
}
export const redo = (n = 3) => { dirty = true; need = Math.max(need, n); };

/* ------------------------------------------------------------ the scene */
const quad = new T.Mesh(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)), null), qs = new T.Scene(), qc = new T.Camera(); quad.frustumCulled = false; qs.add(quad);
const pass = (fs, u) => new T.ShaderMaterial({ vertexShader: 'varying vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false });
const blit = (m, rt) => { quad.material = m; gl.setRenderTarget(rt); gl.render(qs, qc); };
const sky = { d: { value: null }, g: { value: null }, n: { value: null }, w: { value: V(1, 0, 0) }, k: { value: 1 }, clipY: U.clipY, time: U.time, rain: U.rain, eye: U.eye };
export const RM = { n: 0, ids: [], items: {}, mv: {}, mesh: [], root: null };   // the design that is on screen
let fan, mirror, floor, cc, caps = [], hung = { N: [], W: [] }, temp = null;
const GLASS = `varying vec3 vP,vN;varying vec2 vU;uniform vec3 eye;uniform float clipY,time,rain,envOn;uniform sampler2D tEnv;\n${ENV}
float h1(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*45758.5);}
vec3 drop(vec2 p,float s,float sp){p*=s;p.y+=time*sp;vec2 c=floor(p),f=fract(p)-.5;float r=h1(c),k=fract(time*(.10+.10*r)+r*7.);f.x-=(r-.5)*.5;f.y+=(k*k-.5)*.7;float d=length(f*vec2(1.,.72)),m=smoothstep(.17*(1.-k*.4),.10*(1.-k*.4),d)*step(.38,r);float tr=smoothstep(.055,.0,abs(f.x))*smoothstep(.0,.45,f.y)*smoothstep(.62,.3,f.y)*step(.62,r)*.45;return vec3(f*m,max(m,tr));}
void main(){if(vP.y>clipY)discard;vec3 V=normalize(eye-vP),N=normalize(vN);if(dot(N,V)<0.)N=-N;float f=.045+.955*pow(1.-dot(N,V),5.);vec3 r=reflect(-V,N);vec4 o=vec4(textureCubeUV(tEnv,r,.05).rgb*f*envOn,f*.6+.03);
if(rain>.01){vec2 q=vP.zy;vec3 a=drop(q,24.,.0),b=drop(q+3.7,13.,.9),c=drop(q+9.1,46.,.0);vec3 s=a+b+c*.8;float m=clamp(s.z,0.,1.)*rain;vec3 e=textureCubeUV(tEnv,normalize(vec3(-.55,.55-s.y*2.6,s.x*2.)),.4).rgb;o=mix(o,vec4(e*(.65+1.4*smoothstep(-.10,.14,s.y)),.62),m*.82);o.rgb+=vec3(.02)*rain;}gl_FragColor=o;}`;
export async function loadDesign(n, progress) {
  const def = await tileList(n), X = newMix(n, def), first = lightOf(X, wanted(X)), c = X.add.includes(stand[n]) ? stand[n] : '', big = {}; first.forEach(k => { const d = def.get(k); if (k.includes('-')) big[`h${n}_two.jpg`] = def.two[2]; else if (d.kb) big[`h${n}_${k}.jpg`] = d.kb; }); if (c) { big[`x${n}_${c}.json`] = 620; big[`x${n}_${c}.jpg`] = 230; }
  const names = [`d${n}.json`, ...LM.map(i => `d${n}_${i}.jpg`), ...Object.keys(big), ...(RM.n ? [] : Object.keys(SHARED))], kb = f => SHARED[f] || big[f] || (f.endsWith('json') ? 1150 : 560), tot = names.reduce((s, f) => s + kb(f), 0); names.forEach(f => { if (!SHARED[f]) delete got[f]; }); onBytes = () => progress?.(names.reduce((s, f) => s + kb(f) * (got[f] || 0), 0) / tot); onBytes();
  const more = Promise.all([fetchLight(X, first), c && piece(X, c)]); more.catch(() => { }); const h = await unpack(names[0], 1150), root = new T.Group(), lms = await Promise.all(LM.map(i => lightmap(`d${n}_${i}.jpg`))); U.tDet.value ??= await tex('detail.jpg', false);
  const R = { n, ids: h.ids, items: h.items, mv: {}, mesh: [], root, lms, k: h.k, mix: X }, group = tag => (R.mv[tag] ??= { g: new T.Group(), d: h.mv[tag], k: 0, to: 0, hid: [] }); let fan_ = new T.Group(), mir, flo, cc_ = [], hu = { N: [], W: [] };
  await Promise.all(h.m.map(async (m, i) => {
    const g = h.geo[i]; let mesh;
    if (m.mat === 'glass') { mesh = new T.Mesh(g, new T.ShaderMaterial({ vertexShader: VS, fragmentShader: GLASS, uniforms: U, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor })); mesh.renderOrder = 1; }
    else if (m.mat === 'mirror') { mesh = mir = new T.Mesh(g, new T.ShaderMaterial({ vertexShader: 'uniform mat4 mm;varying vec4 q;varying vec3 vP;void main(){vP=position;q=mm*vec4(position,1.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform sampler2D t;varying vec4 q;varying vec3 vP;uniform float clipY;void main(){if(vP.y>clipY)discard;if(clipY<50.){gl_FragColor=vec4(mix(vec3(.10,.095,.09),vec3(.42,.42,.41),smoothstep(-.4,2.2,vP.y+(vP.z+1.47)*1.6)),1.);return;}gl_FragColor=vec4(textureProj(t,q.xyw).rgb*vec3(.92,.935,.93),1.);}', uniforms: { t: { value: null }, mm: { value: new T.Matrix4() }, clipY: U.clipY } })); }
    else { mesh = new T.Mesh(g, await material(m.mat, h.mats[m.mat], m.ls, X.vis[m.th])); if (m.mat === 'floor' && m.tag !== 'in2') flo = mesh; if (m.mat === 'sheer') mesh.renderOrder = 2; }
    mesh.userData = m; R.mesh.push(mesh); mesh.matrixAutoUpdate = false;
    if (m.tag === 'fan') { g.translate(.235, 0, .43); fan_.add(mesh); }
    else if (h.mv[m.tag]) { const q = group(m.tag); q.g.add(mesh); if (m.hid) { mesh.visible = false; q.hid.push(mesh); } }
    else { root.add(mesh); if (m.tag === 'cc') { mesh.visible = false; cc_.push(mesh); } if (m.tag === 'in1' || m.tag === 'in2') mesh.visible = false; }
    if (hu[m.tag]) hu[m.tag].push(mesh);
  }));
  for (const [t, q] of Object.entries(R.mv)) { q.g.matrixAutoUpdate = false; root.add(q.g); if (t === 'rd') hu.N.push(q.g); if (t === 'tr') q.g.add(potShade(q)); }
  fan_.position.set(-.235, 0, -.43); root.add(fan_); await clockHands(R, hu); if (!sky.d.value) await backdrop(); await more; X.pieces.forEach(p => join(R, p));
  await gl.compileAsync?.(root, cam, scene).catch(() => { });
  // swap: the old design gives its memory back
  const old = RM.root; if (old) { scene.remove(old); old.traverse(o => { o.geometry?.dispose(); o.material?.dispose?.(); }); RM.lms.forEach(t => { t.dispose(); t.image?.close?.(); }); dropMix(RM.mix); }
  Object.assign(RM, R); LM.forEach(i => { U['lm' + i].value = lms[i]; U.lk.value[i].set(...h.k[i]); }); fan = fan_; mirror = mir; floor = flo; cc = cc_; hung = hu; if (mirrorTarget && mirror) mirror.material.uniforms.t.value = mirrorTarget.texture; scene.add(root); buildTemp(root); settle(X, true);
  Object.assign(G, { cur: 0, curTo: 0 }); if (n !== 2) G.tv = false; else if (G.tv === undefined || old || G.tv === false) G.tv = true; applyLight(); redo(4); onBytes = null; return RM;
}
/* soft shadow under the pot, only while it stands away from its baked one */
function potShade(q) { const m = new T.Mesh(new T.PlaneGeometry(.60, .60), new T.ShaderMaterial({ vertexShader: 'varying vec2 v;varying float y;void main(){v=uv-.5;vec4 w=modelMatrix*vec4(position,1.);y=w.y;gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: 'varying vec2 v;varying float y;uniform float a;void main(){gl_FragColor=vec4(0.,0.,0.,a*smoothstep(.5,.20,length(v)));}', uniforms: { a: { value: 0 } }, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor })); m.rotation.x = -Math.PI / 2; m.position.set(.70, .0025, -.01); q.shade = m; m.visible = false; return m; }
/* his clock: the hands follow the viewer's own time */
async function clockHands(R, hu) {
  const c = V(-.889, 2.44, 0); for (const [tag, was] of [['ch', 305], ['cm', 54]]) { const g = new T.Group(); g.position.copy(c); g.userData = { was: was * Math.PI / 180, tag }; R.mesh.filter(m => m.userData.tag === tag).forEach(m => { m.geometry.translate(.889, -2.44, 0); g.add(m); }); R.root.add(g); (R.hands ??= []).push(g); hu.N.push(g); }
}
function setClock() { const d = new Date(), m = d.getMinutes() / 60, h = (d.getHours() % 12 + m) / 12; RM.hands?.forEach(g => { g.rotation.z = -((g.userData.tag === 'ch' ? h : m) * 2 * Math.PI - g.userData.was); }); }
async function backdrop() {
  [sky.d.value, sky.g.value, sky.n.value] = await Promise.all(['out_day.jpg', 'out_gold.jpg', 'out_night.jpg'].map(n => tex(n, true, false)));
  const bg = new T.Mesh(new T.PlaneGeometry(30, 15), new T.ShaderMaterial({ vertexShader: 'varying vec2 v;varying vec3 p;void main(){v=vec2(uv.x,1.-uv.y);p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 v;varying vec3 p;uniform vec3 eye;uniform sampler2D d,g,n;uniform vec3 w;uniform float k,clipY,time,rain;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}
void main(){if(clipY<50.)discard;vec3 r=p-eye;vec3 q=eye+r*((1.3107-.0703*eye.z-eye.x)/(r.x+.0703*r.z));if(q.y<.80||q.y>2.20||q.z<-.86||q.z>.81)discard;vec3 c=texture2D(d,v).rgb*w.x+texture2D(g,v).rgb*w.y+texture2D(n,v).rgb*w.z;if(rain>.01){float l=dot(c,vec3(.3,.6,.1));c=mix(c,vec3(l)*vec3(.86,.93,1.02)*.92,rain*.75);float s=0.;for(int i=0;i<3;i++){float f=60.+50.*float(i);vec2 p=vec2(v.x*f*2.+v.y*6.,v.y*f*.22-time*(5.5-float(i)));vec2 q=floor(p);float r=h(q+float(i)*7.);s+=step(.86,r)*smoothstep(.5,.0,abs(fract(p.x)-.5))*smoothstep(.0,.3,fract(p.y))*smoothstep(1.,.5,fract(p.y));}c+=(l*.35+.004)*s*rain;}gl_FragColor=vec4(c*k,1.);}`, uniforms: sky }));
  bg.position.set(10, 2.4, 0); bg.rotation.y = -Math.PI / 2; scene.add(bg); buildCaps();
}
/* the AC's temperature, drawn on a small canvas */
function buildTemp(root) {
  temp ??= (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 64; const t = new T.CanvasTexture(c); t.flipY = false; const m = new T.Mesh(new T.PlaneGeometry(.058, .029), new T.ShaderMaterial({ vertexShader: 'varying vec2 v;varying float y;void main(){v=vec2(uv.x,1.-uv.y);vec4 w=modelMatrix*vec4(position,1.);y=w.y;gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: 'varying vec2 v;varying float y;uniform sampler2D t;uniform float k,clipY;void main(){if(y>clipY)discard;gl_FragColor=vec4(vec3(.55,.62,1.)*texture2D(t,v).r*k,1.);}', uniforms: { t: { value: t }, k: { value: 0 }, clipY: U.clipY }, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); m.userData = { c, t }; return m; })();
  const a = Math.atan(.0703), l = V(-.2135, 2.655, .247 + .54 - .16); temp.position.set(1.3107 + Math.cos(a) * l.x - Math.sin(a) * l.z, l.y, Math.sin(a) * l.x + Math.cos(a) * l.z); temp.rotation.set(0, -Math.PI / 2 - a, 0); temp.renderOrder = 3; root.add(temp); drawTemp();
}
export function drawTemp() { if (!temp) return; const { c, t } = temp.userData, x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 128, 64); if (G.ac) { x.fillStyle = '#fff'; x.font = '500 52px Figtree,"Hanken Grotesk",Futura,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(G.acT, 64, 35); } t.needsUpdate = true; redo(); }
/* section caps for the cutaway and plan */
function buildCaps() {
  const y = 2.3405, zS = x => 1.7266 - .04956 * x, xE = z => 1.3107 - .0703 * z, zN = x => -1.7987 - .0164 * x, t = .13, F = (c, v) => { const m = new T.Mesh(new T.BufferGeometry(), new T.ShaderMaterial({ vertexShader: 'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 c;uniform float e;void main(){gl_FragColor=vec4(c/e,1.);}', uniforms: { c: { value: lin(c) }, e: G.ex }, side: T.DoubleSide })); m.geometry.setAttribute('position', new T.BufferAttribute(new Float32Array(v.flat()), 3)); const ix = []; for (let i = 1; i < v.length - 1; i++) ix.push(0, i, i + 1); m.geometry.setIndex(ix); return m; };
  const wall = [58, 50, 44], a = -1.499; const add = (c, v, n, p) => { const m = F(c, v); m.visible = false; m.userData = { n, p }; scene.add(m); caps.push(m); return m; };
  add(wall, [[a - t, y, zS(a)], [1.041, y, zS(1.041)], [1.041, y, 1.656], [a, y, 1.656]], V(0, 0, -1), V(0, 0, 1.7)); add(wall, [[a - t, y, zS(a)], [a - t, y, zS(a) + t], [1.42, y, zS(1.42) + t], [1.42, y, zS(1.42)]], V(0, 0, -1), V(0, 0, 1.7));
  add(wall, [[xE(-1.822), y, -1.822], [xE(-1.822) + .23, y, -1.822], [xE(1.665) + .23, y, 1.665], [xE(1.665), y, 1.665]], V(-1, 0, 0), V(1.3, 0, 0));
  add(wall, [[a, y, zN(a) - t], [a, y, zS(a)], [a - t, y, zS(a)], [a - t, y, zN(a) - t]], V(1, 0, 0), V(a, 0, 0)); add(wall, [[a, y, zN(a) - t], [xE(-1.95) + .23, y, zN(1.6) - t], [xE(-1.822) + .23, y, zN(1.6)], [a, y, zN(a)]], V(0, 0, 1), V(0, 0, -1.8));
  add([70, 61, 53], [[.235, y, -1.80], [1.44, y, -1.822], [1.392, y, -1.147], [.235, y, -1.147]], V(0, 1, 0), V(0, y, 0)); add([44, 38, 33], [[.235, 0, -1.80], [1.44, 0, -1.822], [1.44, y, -1.822], [.235, y, -1.80]], V(0, 0, -1), V(0, 0, -1.8));
  add(wall, [[a - t, -.004, zN(a) - t], [1.68, -.004, zN(1.6) - t], [1.42, -.004, zS(1.42) + t], [a - t, -.004, zS(a) + t]], V(0, 1, 0), V(0, 0, 0));
}

/* ------------------------------------------------------------ light, and the state of everything that can be used */
export const G = { t: 0, lamp: [0, 0, 0, 0, 0], own: false, ex: { value: 1 }, rain: 0, rainTo: 0, cur: 0, curTo: 0, pc: true, tv: undefined, ch: 0, ac: false, acT: 24, fan: 1, wind: 0, windTo: 0 };   // lamps: halo, lantern, wood wall, spots, desk
const KEY = [  // time, sky rgb, sun rgb, day/gold/night backdrop, backdrop gain, exposure, lamps
  [0, [7.6, 7.7, 7.8], [.80, .765, .71], [1, 0, 0], 4.6, 1.34, 0], [.30, [5.4, 5.1, 4.8], [1.02, .86, .64], [.75, .25, 0], 3.9, 1.27, .08],
  [.55, [2.5, 2.02, 1.74], [1.42, .88, .46], [0, 1, 0], 2.55, 1.14, .38], [.74, [.52, .60, .90], [.10, .045, .02], [0, .30, .55], .9, 1.42, .85], [1, [.030, .042, .085], [0, 0, 0], [0, 0, 1], .34, 1.62, 1]];
let dirty = true;
const TVC = [t => [.42, .30, .34], t => { const f = .78 + .13 * Math.sin(t * 7.3) + .08 * Math.sin(t * 17.1 + 1) + .06 * Math.sin(t * 3.1); return [.95 * f, .36 * f, .09 * f]; }, t => [.38, .46, .48], t => [.05, .20 + .04 * Math.sin(t * .7), .17]], GAIN = [.92, 1, .62, 1.05, 1.15];
export function applyLight() {
  let i = 0; while (i < KEY.length - 2 && G.t > KEY[i + 1][0]) i++; const A = KEY[i], B = KEY[i + 1], f = clamp((G.t - A[0]) / (B[0] - A[0]), 0, 1), m = k => A[k].map((x, j) => mix(x, B[k][j], f)), auto = mix(A[6], B[6], f), au = auto * auto * .6 + auto * .4, r = G.rain, c = sst(G.cur);
  if (!G.own) G.lamp = [1, 1, 1, 1, 1].map(() => auto); const S = V(...m(1)), sun = V(...m(2)).multiplyScalar(1 - r), g = (S.x + S.y + S.z) / 3; S.lerp(V(g * .93, g, g * 1.07), r * .8).multiplyScalar(1 - .42 * r); const day = 1 - .86 * c;
  U.lw.value[0].copy(S).multiplyScalar(day); U.lw.value[1].copy(sun).multiplyScalar(1 - c); const l = G.lamp.map(x => x * x * .6 + x * .4); l.forEach((x, j) => U.lw.value[j + 2].set(.96, 1.05, 1.24).multiplyScalar(x * GAIN[j]));
  EM[2].value = l[0] * .55; EM[3].value = l[1] * .9; EM[4].value = l[2] * .62; EM[5].value = l[3]; EM[6].value = l[4]; const scr = .42 + .5 * auto * auto; EM.scr.value = G.pc ? scr : 0; if (RM.n === 2) tvLight();
  const inA = Math.max(0, ...['d0', 'd1', 'd2', 'd3'].map(k => RM.mv[k]?.k || 0)), lev = [sst(inA) * (.55 + .35 * auto), .75]; EM[7].value = lev[0]; for (const [k, v] of [['lw1', lev[0]], ['lw2', lev[1]], ['lw3', 0]]) { const w = U[k].value; for (let j = 0; j < 7; j++) w[j].copy(U.lw.value[j]); if (k === 'lw3') { w[0].copy(S); w[1].copy(sun); } else w[4].set(.96, 1.05, 1.24).multiplyScalar(v); } cornerLight();
  sky.w.value.set(...m(3)); sky.k.value = mix(A[4], B[4], f) * (1 - .30 * r); const up = l.reduce((a, b) => a + b) / 5, base = mix(A[5], B[5], f) * (1 + .55 * Math.max(0, au - up)) / (1 + .30 * Math.max(0, up - au)) * 1.12; G.ex.value = base * (1 + .42 * r * (1 - au)) * (1 + 3 * c * (1 - au) / (1 + 2.2 * up)); if (temp) temp.material.uniforms.k.value = 1.5 / G.ex.value; dirty = true;
}
function tvLight() { const au = clamp((G.t - .3) / .7, 0, 1), k = G.tv ? mix(.86, .60, au) : 0, a = TVC[G.ch](U.time.value); U.tvC.value = G.ch; U.tvK.value = k; U.lw.value[3].set(...a).multiplyScalar(k * mix(1.1, 2.6, au)); for (const n of ['lw1', 'lw2', 'lw3']) U[n].value[3].copy(U.lw.value[3]); }
const cubeRT = new T.WebGLCubeRenderTarget(CS, { type: T.HalfFloatType, generateMipmaps: false, minFilter: T.LinearFilter }), cube = new T.CubeCamera(.05, 40, cubeRT), pm = new T.PMREMGenerator(gl); cube.position.copy(PROBE); let env = null;
function probe() {
  const c = U.clipY.value; U.clipY.value = 99; U.envOn.value = 0; U.eye.value.copy(PROBE); hung.N.concat(hung.W).forEach(m => m.visible = seen(m)); if (mirror) mirror.visible = false; caps.forEach(m => m.visible = false); const cc_ = gl.getClearColor(new T.Color()).clone(); gl.setClearColor(0, 1); gl.autoClear = true; cube.update(gl, scene); gl.autoClear = false; if (mirror) mirror.visible = true;
  env = pm.fromCubemap(cubeRT.texture, env || undefined); U.tEnv.value = env.texture; U.envOn.value = 1; U.clipY.value = c; gl.setClearColor(cc_, 1); dirty = false;
}

/* ------------------------------------------------------------ things that can be taken away, and what stands in the window corner
   h<design>.json lists the 32 x 32 tiles of the light maps that change when a thing goes; h<design>_<thing>.jpg holds their new light, and
   h<design>_<one>-<other>.jpg what is left to correct when two of them go together. They are mixed into copies of the light maps, so the shadows go too. */
export const away = { 1: new Set(), 2: new Set(), 3: new Set() }, stand = { 3: 'bean' };
const SIDE = 64, lists = {}, ROUND = { 1: [['tree', .70, -.01, .40, 1.75]], 2: [['tree', .70, -.01, .40, 1.75]], 3: [['bean', .734, -.285, .46, .95], ['chair2', .70, -.29, .46, 1], ['otree', .79, -.36, .40, 1.6]] };
const tileList = n => lists[n] ??= bytes(`h${n}.json`, 20).then(b => b.text()).then(t => { const d = JSON.parse(t), m = new Map(); for (const v of d.v) { for (const l of v.t) for (let i = 1; i < l.length; i++) l[i] += l[i - 1]; m.set(v.k, v); } m.on = d.on; m.base = d.base; m.add = d.add; m.two = d.two || [0, 0, 0]; return m; }).catch(e => { delete lists[n]; throw e; });
function newMix(n, def) { const X = { n, def, on: def.on, base: def.base, add: def.add, k: {}, to: {}, vis: {}, got: new Map(), pics: {}, pieces: new Map(), union: LM.map(() => null), whole: LM.map(() => true) }; for (const t of X.base) { X.k[t] = X.to[t] = 1; X.vis[t] = { value: 1 }; } for (const t of X.add) { X.k[t] = X.to[t] = 0; X.vis[t] = { value: 0 }; } return X; }
const wanted = X => new Set([...away[X.n], ...(stand[X.n] ? [stand[X.n]] : [])]), lightOf = (X, set) => [...X.def.keys()].filter(k => !X.got.has(k) && k.split('-').every(t => set.has(t)));
function tileGeo(list, off, nx) {   // places in the light map; in the picture they lie one after the other, nx in a row
  const g = new T.InstancedBufferGeometry(), a = new Float32Array(list.length * 4); g.setAttribute('position', new T.BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0]), 3)); g.setIndex([0, 1, 2, 2, 1, 3]); list.forEach((t, i) => { const s = off + i; a.set([t % SIDE, t / SIDE | 0, s % nx, s / nx | 0], i * 4); }); g.setAttribute('t', new T.InstancedBufferAttribute(a, 4)); g.instanceCount = list.length; return g;
}
async function fetchLight(X, names) {
  const load = f => X.pics[f] ??= picture(f, false, false).then(t => { t.generateMipmaps = false; t.minFilter = T.LinearFilter; if (X.dead) t.dispose(); return t; }).catch(e => { delete X.pics[f]; throw e; });
  await Promise.all(names.map(async k => { const d = X.def.get(k), q = k.split('-'), two = q.length > 1 ? q : null, [n, h] = two ? X.def.two : [d.n, d.h]; if (!n) return; const t = await load(`h${X.n}_${two ? 'two' : k}.jpg`); if (X.got.has(k) || X.dead) return; let o = two ? d.o : 0; X.got.set(k, { z: d.z, two, tex: t, size: new T.Vector2(n, h), geo: d.t.map(l => { const g = l.length ? tileGeo(l, o, n) : null; o += l.length; return g; }) }); }));
  if (names.length) LM.forEach(g => { const s = new Set(); X.got.forEach((v, k) => X.def.get(k).t[g].forEach(t => s.add(t))); X.union[g]?.dispose(); X.union[g] = s.size ? tileGeo([...s], 0, SIDE) : null; });
}
/* a piece for the corner: its own geometry, sizes and light maps */
async function piece(X, c) {
  if (X.pieces.has(c)) return; const [h, b] = await Promise.all([unpack(`x${X.n}_${c}.json`, 620), bytes(`x${X.n}_${c}.jpg`, 230)]), im = await createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }).catch(() => createImageBitmap(b)), S = im.width / 4, own = { lk: { value: h.k.map(k => new T.Vector2(...k)) } }, lm = [];
  for (const i of LM) { const q = document.createElement('canvas'); q.width = q.height = S; q.getContext('2d', { colorSpace: 'srgb' }).drawImage(im, i % 4 * S, (i / 4 | 0) * S, S, S, 0, 0, S, S); const t = new T.Texture(q); t.flipY = false; t.colorSpace = T.NoColorSpace; t.generateMipmaps = false; t.minFilter = T.LinearFilter; t.needsUpdate = true; own['lm' + i] = { value: t }; lm.push(t); } im.close?.();
  const mesh = await Promise.all(h.m.map(async (m, i) => { const q = new T.Mesh(h.geo[i], await material(m.mat, h.mats[m.mat], 0, X.vis[c], own)); q.userData = { ...m, th: c }; q.matrixAutoUpdate = false; q.visible = false; return q; })); if (X.dead || X.pieces.has(c)) { lm.forEach(t => t.dispose()); return; } X.pieces.set(c, { c, h, mesh, lm });
}
function join(R, p) { if (p.in) return; p.in = true; const o = R.ids.length - 1; R.ids.push(...p.h.ids.slice(1).map(i => [i, 'main'])); for (const m of p.mesh) { const a = m.geometry.getAttribute('id').array; for (let i = 0; i < a.length; i++) a[i] += o; R.mesh.push(m); R.root.add(m); } Object.assign(R.items, p.h.items); }
function dropMix(X) { if (!X) return; X.dead = true; X.got.forEach(v => v.geo.forEach(g => g?.dispose())); Object.values(X.pics).forEach(p => p.then(t => { t.dispose(); t.image?.close?.(); }).catch(() => { })); X.pieces.forEach(p => p.lm.forEach(t => t.dispose())); X.union.forEach(g => g?.dispose()); X.rt?.forEach(t => t.dispose()); X.sum?.dispose(); }
/* the mixer: base light, plus what every change adds or takes, in true light, then back into the code of the light maps */
const ts = new T.Scene(), tm = new T.Mesh(new T.BufferGeometry(), null); tm.frustumCulled = false; ts.add(tm); let everyTile = null;
const tileMat = (fs, u, o) => new T.ShaderMaterial({ vertexShader: 'attribute vec4 t;uniform vec2 sz;varying vec2 d,s;void main(){d=(t.xy+position.xy)/64.;s=(t.zw+position.xy)/sz;gl_Position=vec4(d*2.-1.,0.,1.);}', fragmentShader: 'uniform sampler2D b,tl;uniform vec2 k;uniform float w,m;varying vec2 d,s;vec3 dec(vec3 c){return k.x*(exp(c*k.y)-1.);}' + fs, uniforms: { b: { value: null }, tl: { value: null }, k: { value: new T.Vector2() }, w: { value: 1 }, m: { value: 0 }, sz: { value: new T.Vector2(1, 1) } }, depthTest: false, depthWrite: false, ...o });
const mBase = tileMat('void main(){gl_FragColor=vec4(w*dec(texture2D(b,d).rgb),1.);}'), mAdd = tileMat('void main(){vec3 c=texture2D(tl,s).rgb,o;if(m<.5)o=dec(c)-dec(texture2D(b,d).rgb);else if(m<1.5)o=dec(c);else{c=(c*255.-127.5)/127.;o=sign(c)*dec(abs(c));}gl_FragColor=vec4(o*w,0.);}', null, { transparent: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor }), mCode = tileMat('float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}void main(){vec3 c=max(texture2D(b,d).rgb,0.);c.g=max(c.g,min(c.r,c.b));c.r=max(c.r,c.g*.6);c=log(1.+c/k.x)/k.y;gl_FragColor=vec4(c+(h(gl_FragCoord.xy)-.5)/255.,1.);}');
function compose(X) {
  const w = {}; for (const t in X.k) w[t] = X.add.includes(t) ? sst(X.k[t]) : 1 - sst(X.k[t]); for (const c in X.on) if (c in w) w[c] *= 1 - w[X.on[c]]; for (const t in X.vis) X.vis[t].value = sst(X.k[t]) * (X.on[t] ? sst(X.k[X.on[t]]) : 1); X.w = w; cornerLight();
  const act = []; X.got.forEach((v, k) => { const a = v.two ? w[v.two[0]] * w[v.two[1]] : w[k]; if (a > 1e-4) act.push([v, a]); }); if (!act.length && !X.rt) return; if (!act.length) { LM.forEach(g => { U['lm' + g].value = RM.lms[g]; }); return; }
  const n = RM.lms[0].image.width, o = { depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter, generateMipmaps: false }; everyTile ??= tileGeo([...Array(SIDE * SIDE).keys()], 0, SIDE); X.rt ??= LM.map(() => null); X.sum ??= new T.WebGLRenderTarget(n, n, { ...o, type: T.HalfFloatType }); const run = (g, m, rt) => { tm.geometry = g; tm.material = m; gl.setRenderTarget(rt); gl.render(ts, qc); };
  for (const g of LM) {
    const lamp = act.filter(([v]) => v.z === g), Z = lamp.reduce((p, [, a]) => p * (1 - a), 1); if (!X.union[g] && Z === 1) { U['lm' + g].value = RM.lms[g]; continue; } if (!X.rt[g]) { X.rt[g] = new T.WebGLRenderTarget(n, n, o); X.whole[g] = true; } const area = X.whole[g] || Z < 1 ? everyTile : X.union[g]; X.whole[g] = Z < 1;
    for (const m of [mBase, mAdd, mCode]) m.uniforms.k.value.copy(U.lk.value[g]); mBase.uniforms.b.value = mAdd.uniforms.b.value = RM.lms[g]; mBase.uniforms.w.value = Z; run(area, mBase, X.sum);
    for (const [v, a] of act) if (v.geo[g]) { const u = mAdd.uniforms; u.tl.value = v.tex; u.sz.value.copy(v.size); u.m.value = v.two ? 2 : v.z === g ? 1 : 0; u.w.value = v.z === g || v.two?.some(t => X.def.get(t)?.z === g) ? a : a * Z; run(v.geo[g], mAdd, X.sum); }
    mCode.uniforms.b.value = X.sum.texture; run(area, mCode, X.rt[g]); U['lm' + g].value = X.rt[g].texture;
  } gl.setRenderTarget(null);
}
function cornerLight() { const a = U.lwc.value, b = U.lw.value, w = RM.mix?.w || {}; for (let i = 0; i < 7; i++) a[i].copy(b[i]).multiplyScalar(i === 3 ? 1 - (w.lantern || 0) : i === 6 ? 1 - .5 * (w.shelf || 0) : 1); }
const seen = m => { const v = RM.mix?.vis[m.userData.th]; return !v || v.value > 0; };
function showThings(X) { for (const m of RM.mesh) if (m.userData.th) m.visible = seen(m); const s = RM.mv.tr?.shade; if (s) s.visible = RM.mv.tr.k > 0 && X.vis.tree.value > .5; }
function settle(X, now) { for (const t of X.base) X.to[t] = away[X.n].has(t) ? 0 : 1; for (const c of X.add) X.to[c] = stand[X.n] === c && X.pieces.get(c)?.in ? 1 : 0; if (now) { Object.assign(X.k, X.to); compose(X); showThings(X); } redo(4); }
function fadeThings(X, d) { let act = false; for (const t in X.k) if (X.k[t] !== X.to[t]) { X.k[t] = clamp(X.k[t] + Math.sign(X.to[t] - X.k[t]) * d, 0, 1); act = true; } if (act) { slow = 0; compose(X); showThings(X); } return act; }
async function ready_(X, wait) { await Promise.all([fetchLight(X, lightOf(X, wanted(X))), wait]); if (RM.mix !== X) return; X.pieces.forEach(p => join(RM, p)); settle(X); }
/* one thing away or back; what stands in the corner ('' for nothing); everything as it was */
export async function take(t, gone, wait) { const X = RM.mix, s = away[X.n], was = s.has(t); if (gone) s.add(t); else s.delete(t); tell('things'); try { await ready_(X, wait); } catch (e) { if (was) s.add(t); else s.delete(t); tell('things'); throw e; } }
export async function corner(c, wait) { const X = RM.mix, was = stand[X.n]; stand[X.n] = c; tell('things'); try { if (c) await piece(X, c); await ready_(X, wait); } catch (e) { stand[X.n] = was; tell('things'); throw e; } }
export function preset(n, list, c) { const s = away[n]; s.clear(); (Array.isArray(list) ? list : []).forEach(t => { if (typeof t === 'string') s.add(t); }); if (n in stand && c !== undefined) stand[n] = String(c || ''); }
export async function arrange(list, c) { const X = RM.mix; preset(X.n, list, c); tell('things'); if (stand[X.n]) await piece(X, stand[X.n]); await ready_(X); }
/* fetch the light for a thing quietly before it is asked for */
export function ahead(t) { const X = RM.mix; if (!X || navigator.connection?.saveData || !(X.base.includes(t) || X.add.includes(t))) return; fetchLight(X, lightOf(X, new Set([...wanted(X), t]))).catch(() => { }); if (X.add.includes(t)) piece(X, t).catch(() => { }); }

/* ------------------------------------------------------------ parts that move */
const M4 = (...a) => new T.Matrix4().makeTranslation(...a);
function place1(q) { const e = sst(q.k), d = q.d; if (d.t) q.g.matrix.makeTranslation(d.t[0] * e, d.t[1] * e, d.t[2] * e); else q.g.matrix.copy(M4(...d.p)).multiply(new T.Matrix4().makeRotationAxis(V(...d.ax), d.a * e)).multiply(M4(...d.p.map(x => -x))); q.g.matrixWorldNeedsUpdate = true; q.hid.forEach(m => m.visible = q.k > 0); if (q.shade) { q.shade.visible = q.k > 0 && !(RM.mix?.vis.tree?.value < .5); q.shade.material.uniforms.a.value = .62 * e; } }
export function move(tags, to) { for (const t of [].concat(tags)) if (RM.mv[t]) { RM.mv[t].to = to; if (t === 'r2' && RM.mv.tr) RM.mv.tr.to = to; } need = Math.max(need, 2); }
export const isOpen = tags => [].concat(tags).some(t => RM.mv[t]?.to > 0);
let lastIn = 0;
function movers(dt) {
  let act = false, lamp = false; const T_ = calm ? 1e-3 : 1;
  for (const [t, q] of Object.entries(RM.mv)) if (q.k !== q.to) { q.k = clamp(q.k + Math.sign(q.to - q.k) * dt / ((t === 'acf' ? .9 : t[0] === 'r' && t !== 'rd' ? 1.0 : 1.35) * T_), 0, 1); if (Math.abs(q.k - q.to) < .002) q.k = q.to; place1(q); act = true; if (t[0] === 'd') lamp = true; }
  if (act) { const a = ['d0', 'd1', 'd2', 'd3'].some(k => RM.mv[k]?.k > 0), b = RM.mv.rd?.k > 0; RM.mesh.forEach(m => { const g = m.userData.tag; if (g === 'in1') m.visible = a; else if (g === 'in2') m.visible = b; }); if (lamp) applyLight(); dirty = true; }
  if (G.cur !== G.curTo) { G.cur = clamp(G.cur + Math.sign(G.curTo - G.cur) * dt / (2.2 * T_), 0, 1); curtain(); applyLight(); act = true; }
  if (G.rain !== G.rainTo) { G.rain = clamp(G.rain + Math.sign(G.rainTo - G.rain) * dt / (2.5 * T_), 0, 1); U.rain.value = G.rain; applyLight(); act = true; }
  if (RM.mix && fadeThings(RM.mix, dt / (.5 * T_))) act = dirty = true;
  G.windTo = calm ? 0 : (G.ac ? .55 : 0) + (G.fan ? .10 + .16 * G.fan : 0); if (Math.abs(G.wind - G.windTo) > .003) G.wind += (G.windTo - G.wind) * Math.min(1, dt * 1.4); U.wind.value = G.wind; return act;
}
/* the heavy curtain: one cloth that folds up towards the bed end */
function curtain() {
  const e = sst(G.cur), parked = .16, k = mix(parked, 1, e), a = Math.atan(.0703), z1 = RM.n === 3 ? 1.336 : 1.636, p = [1.3107 - .0703 * z1 - .105, 0, z1], R = new T.Matrix4().makeRotationY(-a); RM.mesh.forEach(m => { const t = m.userData.tag; if (t === 'cs') m.visible = G.cur === 0; if (t === 'cc') { m.visible = G.cur > 0; m.matrix.copy(M4(...p)).multiply(R).multiply(new T.Matrix4().makeScale(mix(1.12, 1, e), 1, k)).multiply(R.clone().invert()).multiply(M4(...p.map(x => -x))); m.matrixWorldNeedsUpdate = true; } });
}

/* ------------------------------------------------------------ planar reflections */
const vc = new T.PerspectiveCamera();
function planar(rt, q, n, mat, hide) {
  const v = q.clone().sub(cam.position); if (v.dot(n) > 0) return false; v.reflect(n).negate().add(q); const r = new T.Matrix4().extractRotation(cam.matrixWorld), l = V(0, 0, -1).applyMatrix4(r).add(cam.position), t = q.clone().sub(l).reflect(n).negate().add(q);
  vc.position.copy(v); vc.up.set(0, 1, 0).applyMatrix4(r).reflect(n); vc.lookAt(t); vc.updateMatrixWorld(); vc.projectionMatrix.copy(cam.projectionMatrix); mat.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(vc.projectionMatrix).multiply(vc.matrixWorldInverse);
  const pl = new T.Plane().setFromNormalAndCoplanarPoint(n, q).applyMatrix4(vc.matrixWorldInverse), c = new T.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), e = vc.projectionMatrix.elements, k = new T.Vector4((Math.sign(c.x) + e[8]) / e[0], (Math.sign(c.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); c.multiplyScalar(2 / c.dot(k)); e[2] = c.x; e[6] = c.y; e[10] = c.z + 1 - .003; e[14] = c.w; vc.projectionMatrixInverse.copy(vc.projectionMatrix).invert();
  hide = hide.filter(Boolean); const was = hide.map(m => m.visible); hide.forEach(m => m.visible = false); U.eye.value.copy(v); const o = U.refOn.value; U.refOn.value = 0; gl.setRenderTarget(rt); gl.clear(); gl.render(scene, vc); U.refOn.value = o; hide.forEach((m, i) => m.visible = was[i]); return true;
}

/* ------------------------------------------------------------ picture: bloom, film curve, grain */
let W = 2, H = 2, main, bl = [], quality = 1, reflOK = true, refTarget, mirrorTarget;
const q1 = `varying vec2 v;uniform sampler2D t;uniform vec2 p;`;
const mDown = pass(q1 + `uniform float th;void main(){vec3 c=vec3(0);for(int i=0;i<4;i++){vec2 o=vec2(i%2==0?-1.:1.,i<2?-1.:1.);vec3 s=texture2D(t,v+o*p).rgb;c+=min(s,vec3(24.));}c*=.25;if(th>0.){float l=max(c.r,max(c.g,c.b));c*=max(0.,l-th)/max(l,1e-4);}gl_FragColor=vec4(c,1.);}`, { t: { value: null }, p: { value: new T.Vector2() }, th: { value: 0 } });
const mUp = pass(q1 + `void main(){vec3 c=texture2D(t,v).rgb*4.;for(int i=0;i<4;i++){float a=float(i)*1.5708;c+=texture2D(t,v+vec2(cos(a),sin(a))*p).rgb*2.;c+=texture2D(t,v+vec2(cos(a+.785),sin(a+.785))*p*1.4).rgb;}gl_FragColor=vec4(c/16.,1.);}`, { t: { value: null }, p: { value: new T.Vector2() } }); mUp.blending = T.AdditiveBlending; mUp.transparent = true;
const mEnd = pass(`varying vec2 v;uniform sampler2D t,b;uniform float ex,bk,sd,vg;
vec3 agx(vec3 x){const mat3 m=mat3(.842479,.0423283,.0423757,.0784336,.878469,.0784336,.0792237,.0791661,.879142),mi=mat3(1.19688,-.0528969,-.0529716,-.0980209,1.1519,-.0980435,-.0990297,-.0989612,1.15107);
x=m*max(x,1e-10);x=clamp((log2(x)+12.47393)/16.5,0.,1.);vec3 p=x*x,q=p*p;x=15.5*q*p-40.14*q*x+31.96*q-6.868*p*x+.4298*p+.1191*x-.00232;x=pow(max(x,0.),vec3(1.16));float l=dot(x,vec3(.2126,.7152,.0722));x=l+1.16*(x-l);return clamp(mi*x,0.,1.);}
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){vec3 c=texture2D(t,v).rgb+texture2D(b,v).rgb*bk;vec2 u=v-.5;c*=ex*(1.-vg*dot(u,u)*1.1);c=agx(c);float g=h(gl_FragCoord.xy+sd)+h(gl_FragCoord.xy*1.7+sd+9.)-1.;c+=g*(.012+.010*(1.-dot(c,vec3(.33))));gl_FragColor=vec4(c,1.);}`, { t: { value: null }, b: { value: null }, ex: G.ex, bk: { value: .055 }, sd: { value: 0 }, vg: { value: 1 } });
export function size(force) {
  const b = stage.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2, Math.sqrt(3.6e6 / Math.max(1, b.width * b.height))) * quality; let w = Math.max(2, Math.round(b.width * dpr)), h = Math.max(2, Math.round(b.height * dpr)); if (Array.isArray(force)) [w, h] = force; if (w === W && h === H && main) return; W = w; H = h; gl.setPixelRatio(1); gl.setSize(w, h, false); main?.dispose(); bl.forEach(x => x.dispose()); refTarget?.dispose(); mirrorTarget?.dispose(); const o = { type: T.HalfFloatType, depthBuffer: false };
  main = new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, samples: 4 }); bl = []; for (let i = 1; i < 7; i++) bl.push(new T.WebGLRenderTarget(Math.max(2, w >> i), Math.max(2, h >> i), o));
  refTarget = new T.WebGLRenderTarget(Math.max(64, w >> 1), Math.max(64, h >> 1), { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }); mirrorTarget = new T.WebGLRenderTarget(Math.max(64, w * .8 | 0), Math.max(64, h * .8 | 0), { type: T.HalfFloatType, samples: 2 }); U.tRef.value = refTarget.texture; if (mirror) mirror.material.uniforms.t.value = mirrorTarget.texture; cam.aspect = w / h; need = 3;
}
const fr = new T.Frustum(), box = new T.Box3(V(.22, .13, -1.73), V(.24, 2.08, -1.21)), BG = new T.Color(.0085, .0068, .0056), BG_S = new T.Color(.098, .082, .070), fanBox = new T.Box3(V(-.8, 2.55, -1.0), V(.33, 2.99, .14)), clothBox = new T.Box3(V(1.0, 0, -.85), V(1.4, 2.3, 1.66)), glassBox = new T.Box3(V(1.2, .8, -.8), V(1.7, 2.15, .8)), tvBox = new T.Box3(V(-1.5, .88, .38), V(-1.4, 1.62, 1.62));
let first = true, need = 3, lastProbe = -1e9; export const wake = (n = 3) => { need = Math.max(need, n); };
/* panels can lie over the picture. t r b l: covered pixels, k: how strongly the lens opens up to make good for them */
const cov = { t: 0, r: 0, b: 0, l: 0, k: 0 }, off = { x: 0, y: 0, tx: 0, ty: 0 }, share = () => { const w = stage.clientWidth || 1, h = stage.clientHeight || 1; return [Math.max(.4, 1 - cov.k * (cov.l + cov.r) / w), Math.max(.3, 1 - cov.k * (cov.t + cov.b) / h)]; }, widen = f => 2 * Math.atan(Math.tan(f * Math.PI / 360) / share()[1]) * 180 / Math.PI;
export function cover(c, now) {
  const w = stage.clientWidth || 1, h = stage.clientHeight || 1; Object.assign(cov, { t: 0, r: 0, b: 0, l: 0, k: 0 }, c); off.tx = (cov.r - cov.l) / w; off.ty = (cov.t - cov.b) / h; if (now || calm) { off.x = off.tx; off.y = off.ty; } need = 3; if (!main || tour) return;
  const to = C.mode === 'walk' ? (C.hw ? fovFor(C.hw) : 0) : C.view === 'plan' ? planFov() : widen(36); if (!to) return; if (fly) { fly.b.fov = to; return; } if (now || calm || C.mode === 'orbit') C.fov = to; else if (Math.abs(to - C.fov) > .3) fly = { a: pose(), b: { ...pose(), fov: to }, t: 0, d: .5 };
}
export const covered = () => cov;
function lens() { cam.updateProjectionMatrix(); cam.projectionMatrix.elements[8] = off.x; cam.projectionMatrix.elements[9] = C.shift + off.y; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); cam.updateMatrixWorld(); }
export function draw(time) {
  lens(); setClock();
  if (split < .999) {
    const now = performance.now(); if (dirty && (first || now - lastProbe > 90)) { probe(); if (first) { probe(); first = false; } lastProbe = now; } const cut = U.clipY.value < 50, facing = m => m.userData.n.y > 0 || m.userData.n.dot(cam.position.clone().sub(m.userData.p)) > 0;
    fr.setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); gl.setClearColor(cut ? BG : 0, 1); const top = C.view === 'plan', nN = !cut || top || cam.position.z > -1.85, nW = !cut || top || cam.position.x > -1.55; hung.N.forEach(m => m.visible = nN && seen(m)); hung.W.forEach(m => m.visible = nW && seen(m)); caps.forEach(m => m.visible = cut && facing(m)); if (cut) RM.mesh.forEach(m => { if (m.userData.tag === 'in2') m.visible = false; }); if (temp) temp.visible = !cut && G.ac;
    if (mirror && !cut && cam.position.x < .22 && fr.intersectsBox(box)) planar(mirrorTarget, V(.227, 1, -1.47), V(-1, 0, 0), mirror.material.uniforms.mm.value, [mirror]); const ref = reflOK && !cut; U.refOn.value = 0; if (ref && floor) { planar(refTarget, V(0, 0, 0), V(0, 1, 0), U.refM.value, [floor]); U.refOn.value = 1; }
    U.eye.value.copy(cam.position); gl.setRenderTarget(main); gl.clear(); gl.render(scene, cam);
    let s = main; bl.forEach((b, i) => { mDown.uniforms.t.value = s.texture; mDown.uniforms.p.value.set(.5 / s.width, .5 / s.height); mDown.uniforms.th.value = i ? 0 : .9 / G.ex.value; blit(mDown, b); s = b; }); for (let i = bl.length - 1; i > 0; i--) { mUp.uniforms.t.value = bl[i].texture; mUp.uniforms.p.value.set(1 / bl[i].width, 1 / bl[i].height); blit(mUp, bl[i - 1]); }
    mEnd.uniforms.t.value = main.texture; mEnd.uniforms.b.value = bl[0].texture; mEnd.uniforms.sd.value = calm ? 0 : (time * .06 | 0) % 97; mEnd.uniforms.vg.value = cut ? 0 : 1; gl.setRenderTarget(null); gl.setScissorTest(false); gl.clear(); blit(mEnd, null);
  } else { gl.setRenderTarget(null); gl.setScissorTest(false); gl.setClearColor(BG, 1); gl.clear(); }
  if (split > .001 && scanOK) { gl.setRenderTarget(null); gl.setScissorTest(true); gl.setScissor(0, 0, Math.round(W * split), H); gl.setClearColor(U.clipY.value < 50 ? BG_S : 0x0b0b0c, 1); gl.clear(); gl.render(before, cam); gl.setScissorTest(false); }
}
/* a still at any size, for "save a photo" */
export async function photo(w, h) { const keep = { ...cov }, o = { ...off }; Object.assign(cov, { t: 0, r: 0, b: 0, l: 0, k: 0 }); off.x = off.y = 0; size([w, h]); cam.aspect = w / h; const f = C.fov; if (C.hw) C.fov = fovFor(C.hw); need = 0; place(); draw(performance.now()); const b = await new Promise(r => canvas.toBlob(r, 'image/jpeg', .93)); Object.assign(cov, keep); Object.assign(off, o); C.fov = f; W = 0; size(); if (C.hw) C.fov = fovFor(C.hw); need = 4; return b; }

/* ------------------------------------------------------------ what is under the pointer: a one pixel picture of positions and item numbers */
const pickM = new T.ShaderMaterial({ vertexShader: 'attribute float id;varying vec3 p;varying float i;void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xyz;i=id;gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: 'varying vec3 p;varying float i;uniform float clipY;void main(){if(p.y>clipY||i<.5)discard;gl_FragColor=vec4(p,i);}', uniforms: { clipY: U.clipY } }); let pickRT = null, pickFloat = true;
export function under(x, y) {
  if (split > .5 && scanOK) return null; const b = stage.getBoundingClientRect(), nx = (x - b.left) / b.width * 2 - 1, ny = 1 - (y - b.top) / b.height * 2; if (Math.abs(nx) > 1 || Math.abs(ny) > 1) return null;
  if (!pickRT) { pickFloat = gl.extensions.has('EXT_color_buffer_float'); pickRT = new T.WebGLRenderTarget(1, 1, { type: pickFloat ? T.FloatType : T.HalfFloatType, minFilter: T.NearestFilter, magFilter: T.NearestFilter }); }
  place(); lens(); const c = cam.clone(); c.matrixAutoUpdate = false; c.matrixWorld.copy(cam.matrixWorld); c.matrixWorldInverse.copy(cam.matrixWorldInverse); c.matrixWorldAutoUpdate = false; const s = new T.Matrix4().set(W, 0, 0, -nx * W, 0, H, 0, -ny * H, 0, 0, 1, 0, 0, 0, 0, 1); c.projectionMatrix.copy(s).multiply(cam.projectionMatrix); c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
  const cc_ = gl.getClearColor(new T.Color()).clone(), v = caps.map(m => m.visible); caps.forEach(m => m.visible = false); scene.overrideMaterial = pickM; gl.setRenderTarget(pickRT); gl.setClearColor(0, 0); gl.clear(); gl.render(scene, c); scene.overrideMaterial = null; caps.forEach((m, i) => m.visible = v[i]); const a = pickFloat ? new Float32Array(4) : new Uint16Array(4); gl.readRenderTargetPixels(pickRT, 0, 0, 1, 1, a); gl.setRenderTarget(null); gl.setClearColor(cc_, 1);
  const q = pickFloat ? a : [...a].map(T.DataUtils.fromHalfFloat), id = Math.round(q[3]); if (!id) return null; const [it, tag] = id === 250 ? ['window', 'glass'] : RM.ids[id] || []; return it ? { p: V(q[0], q[1], q[2]), it, tag } : null;
}

/* ------------------------------------------------------------ the original scan */
export let scanOK = false, split = 0; let scanP = null; export const setSplit = v => { split = v; need = Math.max(need, 2); };
export function loadScan() {
  return scanP ??= (async () => {
    const h = await unpack('scan.json', 2370); for (let i = 0; i < h.m.length; i++) { const t = await tex(`scan${i}.jpg`, false, false); before.add(new T.Mesh(h.geo[i], new T.ShaderMaterial({ vertexShader: 'varying vec2 v;varying float y;void main(){v=uv;y=position.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v;varying float y;uniform sampler2D t;uniform float clipY;void main(){if(y>clipY)discard;gl_FragColor=vec4(texture2D(t,v).rgb,1.);}', uniforms: { t: { value: t }, clipY: U.clipY }, side: T.FrontSide }))); }
    scanOK = true; need = 2;
  })().catch(e => { scanP = null; throw e; });
}

/* ------------------------------------------------------------ camera */
export const C = { mode: 'walk', p: V(-.235, 1.34, -1.72), yaw: 0, pitch: 0, fov: 50, shift: -.13, hw: 37, vf: 0, view: 'room', o: { th: -2.36, ph: .86, r: 6.4, c: V(-.06, .55, -.08) } };
const aim = (p, l) => { const d = V(...l).sub(V(...p)); return [Math.atan2(d.x, d.z), Math.atan2(d.y, Math.hypot(d.x, d.z))]; };
export const fovFor = (hw, vf = C.vf) => { const [fw, fh] = share(), a = W * fw / (H * fh), n = 2 * Math.atan(Math.tan(hw * Math.PI / 180) / a) * 180 / Math.PI; return Math.min(118, widen(clamp(n, Math.max(36, vf || 0), a < 1 ? 78 : 72))); };
let fly = null, vel = V(0, 0, 0), spin = [0, 0], last = 0; export let tour = null; export const keys = new Set(), pts = new Map();
const ang = (a, b) => { let d = (b - a) % (2 * Math.PI); return d > Math.PI ? d - 2 * Math.PI : d < -Math.PI ? d + 2 * Math.PI : d; };
export function go(id, fast, spot) {
  const v = spot || VIEWS[RM.n]?.[id]; if (!v) return; stopTour(); C.view = id; vel.set(0, 0, 0); spin = [0, 0]; const orbit = id === 'model' || id === 'plan', from = pose();
  let to; if (orbit) { C.o = id === 'plan' ? { th: Math.PI, ph: .0001, r: 26, c: V(-.05, 0, -.02) } : { th: -2.16, ph: .86, r: W * share()[0] < H * share()[1] ? 10.5 : 8, c: V(-.05, .78, .0) }; to = { ...orbitPose(C.o), fov: id === 'plan' ? planFov() : widen(36), shift: 0, hw: 0 }; } else { C.vf = v[6] || 0; const [y, q] = aim(v[1], v[2]); to = { p: V(...v[1]), yaw: y, pitch: q, hw: v[3], fov: fovFor(v[3]), shift: v[4] }; }
  const swap = orbit !== (C.mode === 'orbit'); if (fast || calm || swap || id === 'plan' || (orbit && C.mode === 'orbit')) { set(to); C.mode = orbit ? 'orbit' : 'walk'; U.clipY.value = orbit ? 2.34 : 99; fly = null; fade(); } else fly = { a: from, b: to, t: 0, d: clamp(from.p.distanceTo(to.p) * .75 + Math.abs(ang(from.yaw, to.yaw)) * .55, .9, 2.6) }; need = 3; tell('view', id);
}
export const planFov = () => { const w = stage.clientWidth || W, h = stage.clientHeight || H, fw = Math.max(120, w - cov.l - cov.r), fh = Math.max(120, h - cov.t - cov.b); return 2 * Math.atan(Math.max(1.95 / (1 - Math.min(.5, 68 / fh)) * h / fh, 1.74 / (1 - Math.min(.4, 50 / fw)) * h / fw) / 26) * 180 / Math.PI; };   // leaves room in pixels for the measured lines around the walls
export function orbitPose(o) { const s = Math.sin(o.ph), p = V(Math.sin(o.th) * s, Math.cos(o.ph), Math.cos(o.th) * s).multiplyScalar(o.r).add(o.c); return { p, yaw: o.th + Math.PI, pitch: o.ph - Math.PI / 2 }; }
export const pose = () => ({ p: C.p.clone(), yaw: C.yaw, pitch: C.pitch, fov: C.fov, shift: C.shift, hw: C.hw }); export function set(q) { C.p.copy(q.p); C.yaw = q.yaw; C.pitch = q.pitch; C.fov = q.fov; C.shift = q.shift; C.hw = q.hw; }
export function fade() { canvas.animate?.([{ opacity: .15 }, { opacity: 1 }], { duration: calm ? 1 : 420, easing: 'ease-out' }); }
export function keep(p) {   // stay in the open part of the room, always above the furniture
  p.y = clamp(p.y, .55, 2.30); if (p.z < -1.02) { p.x = clamp(p.x, -1.36, p.z < -1.16 ? .12 : .90); p.z = Math.max(p.z, -1.72); } else { p.x = clamp(p.x, RM.n === 3 ? -1.30 : -1.06, RM.n === 3 ? .92 : .96); p.z = Math.min(p.z, 1.34); }
  for (const [t, x, z, r, h] of ROUND[RM.n] || []) if (RM.mix?.vis[t]?.value > .5 && p.y < h) { const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz) || 1e-3; if (d < r) { p.x = x + dx / d * r; p.z = z + dz / d * r; } }
  if (RM.n === 3) { if (p.x < -.10 && p.z > -.56 && p.y < 1.10) p.y = 1.10; if (p.x > .50 && p.z > -.60 && p.y < 1.32) p.y = 1.32; } else { if (p.z > .18 && p.y < 1.02) p.y = 1.02; if (p.x < -.80 && p.z > -.85 && p.y < 1.30) p.y = 1.30; } return p;
}
export function walkTo(P) { const p = keep(V(P.x, 1.42, P.z)), a = pose(); fly = { a, b: { ...a, p }, t: 0, d: clamp(a.p.distanceTo(p) * .9, .5, 1.6) }; untag(); }
export const untag = () => { if (C.view && C.mode === 'walk') { C.view = ''; tell('view', ''); } };
export function halt() { fly = null; stopTour(); }
export function look(dx, dy) { C.yaw += dx; C.pitch = clamp(C.pitch + dy, -1.25, 1.35); spin = [mix(spin[0], dx * 22, .5), mix(spin[1], dy * 22, .5)]; untag(); need = 2; }
export function turn(dx, dy) { C.o.th -= dx * .006; C.o.ph = clamp(C.o.ph - dy * .005, .12, 1.36); spin = [mix(spin[0], -dx * .22, .5), 0]; set({ ...pose(), ...orbitPose(C.o) }); need = 2; }
export const noSpin = () => { spin = [0, 0]; };
export function dolly(d) { if (C.mode === 'walk') { vel.x += Math.sin(C.yaw) * d * 5; vel.z += Math.cos(C.yaw) * d * 5; untag(); } else if (C.view === 'plan') C.fov = clamp(C.fov * Math.exp(-d * .9), 2.2, planFov() * 1.15); else { C.o.r = clamp(C.o.r * Math.exp(-d * .7), 3.6, 13); set({ ...pose(), ...orbitPose(C.o) }); } need = 3; }

/* the tour: a path in time that waits for the voice when it needs to */
export function startTour() { if (C.mode === 'orbit') { C.mode = 'walk'; U.clipY.value = 99; } fly = null; C.vf = 50; tour = { s: 0, k: -1, rate: 0, keys: TOUR[RM.n], from: pose(), b: 0, hold: false }; G.own = false; C.view = ''; need = 3; tell('view', ''); tell('tour', 'start'); }
export function stopTour(done) { if (!tour) return; tour = null; tell('tour', done ? 'done' : 'stop'); }
function curve(K, s, j) {   // smooth through every key, still at both ends
  let i = 0; while (i < K.length - 2 && s > K[i + 1][0]) i++; const a = K[i], b = K[i + 1], h = b[0] - a[0], t = clamp((s - a[0]) / h, 0, 1), m = n => n <= 0 || n >= K.length - 1 ? 0 : (K[n + 1][j] - K[n - 1][j]) / (K[n + 1][0] - K[n - 1][0]), t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * a[j] + (t3 - 2 * t2 + t) * h * m(i) + (3 * t2 - 2 * t3) * b[j] + (t3 - t2) * h * m(i + 1);
}
function tourStep(dt) {
  const K = tour.keys, end = K.at(-1)[0]; const nx = K[tour.k + 1]; tour.hold = nx?.[7] && tour.s > nx[0] - .9 && on.speaking?.(); tour.rate += ((tour.hold ? 0 : 1) - tour.rate) * Math.min(1, dt * 2.6); tour.s = Math.min(end, tour.s + dt * tour.rate); while (tour.k < K.length - 1 && tour.s >= K[tour.k + 1][0] - .02) { tour.k++; const q = K[tour.k]; if (q[7] && !(q[7] === 'f' && away[RM.n].has('swords'))) tell('say', q[7]); if (q[8]) tell('cue', q[8]); }
  tour.b = Math.min(1, tour.b + dt / 2); const c = [1, 2, 3, 4, 5, 6].map(j => curve(K, tour.s, j)), [y, q] = aim(c.slice(0, 3), c.slice(3)), k = sst(tour.b), f = tour.from; C.p.lerpVectors(f.p, V(...c.slice(0, 3)), k); C.yaw = f.yaw + ang(f.yaw, y) * k; C.pitch = mix(f.pitch, q, k); C.fov = mix(f.fov, fovFor(40), k); C.shift = mix(f.shift, 0, k); C.hw = 40; if (tour.s >= end && !on.speaking?.()) stopTour(true);
}
let glide = null; export function timeTo(z, sec = .9) { G.own = false; if (calm) { G.t = z; applyLight(); tell('light'); return; } glide = { a: G.t, z, t: 0, d: sec }; need = 2; }
export const stopGlide = () => { glide = null; }, goal = () => glide ? glide.z : G.t;
export function step(dt) {
  let act = movers(dt); if (Math.abs(off.x - off.tx) + Math.abs(off.y - off.ty) > 2e-4) { act = true; const k = 1 - Math.exp(-dt * 9); off.x += (off.tx - off.x) * k; off.y += (off.ty - off.y) * k; } else { off.x = off.tx; off.y = off.ty; } U.time.value += calm ? 0 : dt; if (glide) { act = true; glide.t += dt / glide.d; G.t = mix(glide.a, glide.z, sst(clamp(glide.t, 0, 1))); if (glide.t >= 1) glide = null; applyLight(); tell('light'); }
  if (tour) { act = true; tourStep(dt); }
  else if (fly) { act = true; fly.t += dt / fly.d; const k = sst(clamp(fly.t, 0, 1)), { a, b } = fly; C.p.lerpVectors(a.p, b.p, k); C.yaw = a.yaw + ang(a.yaw, b.yaw) * k; C.pitch = mix(a.pitch, b.pitch, k); C.fov = mix(a.fov, b.fov, k); C.shift = mix(a.shift, b.shift, k); C.hw = b.hw; if (fly.t >= 1) fly = null; }
  else if (C.mode === 'walk') {
    const f = (keys.has('w') || keys.has('arrowup') ? 1 : 0) - (keys.has('s') || keys.has('arrowdown') ? 1 : 0), r = (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0), s = Math.sin(C.yaw), c = Math.cos(C.yaw); if (f || r) { vel.x += (s * f - c * r) * dt * 5.5; vel.z += (c * f + s * r) * dt * 5.5; untag(); }
    if (vel.lengthSq() > 1e-6 || Math.abs(spin[0]) + Math.abs(spin[1]) > 1e-5) { act = true; C.p.addScaledVector(vel, dt); keep(C.p); vel.multiplyScalar(Math.exp(-dt * 5)); if (!pts.size) { C.yaw += spin[0] * dt; C.pitch = clamp(C.pitch + spin[1] * dt, -1.25, 1.35); } const k = Math.exp(-dt * 7); spin[0] *= k; spin[1] *= k; if (vel.lengthSq() < 1e-6) vel.set(0, 0, 0); if (Math.abs(spin[0]) + Math.abs(spin[1]) < .002) spin = [0, 0]; }
  } else if (Math.abs(spin[0]) > 1e-4 && !pts.size) { act = true; C.o.th += spin[0] * dt; spin[0] *= Math.exp(-dt * 5); set({ ...pose(), ...orbitPose(C.o) }); if (Math.abs(spin[0]) < .002) spin = [0, 0]; }
  if (fan && !calm && G.fan) fan.rotation.y -= dt * [0, 1.5, 6.5][G.fan]; if (RM.n === 2 && G.tv && G.ch === 1) tvLight(); return act;
}
const face = V(0, 0, 0); export function place() { cam.position.copy(C.p); cam.fov = C.fov; const c = Math.cos(C.pitch); face.set(Math.sin(C.yaw) * c, Math.sin(C.pitch), Math.cos(C.yaw) * c); cam.up.set(0, 1, 0); if (C.mode === 'orbit' && C.o.ph < .01) cam.up.set(0, 0, -1); cam.lookAt(face.add(C.p)); }
export const flying = () => !!fly; let slow = 0, ready = false, minute = 0, drawn = 0; export const isReady = () => ready;
function tick(now) {
  requestAnimationFrame(tick); if (!ready || document.hidden || (need <= 0 && !dirty && on.still?.())) { last = now; return; } const raw = now - last, dt = Math.min(.05, raw / 1000 || .016); last = now; const act = step(dt); if (act) need = Math.max(need, 2); if (dirty) need = Math.max(need, 1); tell('tick', dt);
  const live = !calm && split < .999 && C.mode === 'walk' && ((G.fan && (fr.intersectsBox(fanBox) || (cam.position.x < .22 && fr.intersectsBox(box)))) || (G.wind > .01 && fr.intersectsBox(clothBox)) || (G.rain > .01 && fr.intersectsBox(glassBox)) || (RM.n === 2 && G.tv && (fr.intersectsBox(tvBox) || G.ch === 1))); const mi = new Date().getMinutes(); if (mi !== minute) { minute = mi; need = Math.max(need, 1); }
  // things that only move by themselves (fan, curtain, rain, TV) are drawn at half rate
  if (need > 0 || (live && now - drawn > 30)) { drawn = now; place(); draw(now); if (need > 0) need--; tell('drawn'); if (raw > 5 && raw < 400) { if (raw > 27) slow++; else if (raw < 14) slow = Math.max(0, slow - 1); if (slow > 24) { slow = 0; if (on.slow?.()) { } else if (quality > .62) { quality *= .84; size(); } else if (reflOK) reflOK = false; } } }
}
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); ready = false; }); canvas.addEventListener('webglcontextrestored', () => location.reload());
new ResizeObserver(() => { if (main) { size(); const w = stage.clientWidth || 1, h = stage.clientHeight || 1; off.x = off.tx = (cov.r - cov.l) / w; off.y = off.ty = (cov.t - cov.b) / h; if (C.hw) C.fov = fovFor(C.hw); else if (C.view === 'plan') C.fov = planFov(); need = 3; } }).observe(stage);
export async function start(n, progress) {
  for (const s in pick) finish(s, pick[s]); await loadDesign(n, progress); size(); C.fov = fovFor(C.hw); go('room', true); place(); draw(0); ready = true; requestAnimationFrame(tick);
}
