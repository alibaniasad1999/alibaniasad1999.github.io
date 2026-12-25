'use strict';
/* ───────────── EDIT ME ─────────────
   Personal link without editing: /rose/#to=Name&from=Name            */
const LETTER = [
  "If you could borrow",
  "my eyes for one minute,",
  "you'd never ask again",
  "if you are enough.",
  "",
  "You'd see what I see:",
  "the whole dark room",
  "turning toward you,",
  "the way flowers do.",
];
const LAST_LINE = "This is how I see you.";
/* ─────────────────────────────────── */

const $ = s => document.querySelector(s);
const hp = new URLSearchParams(location.hash.slice(1));
const TO = (hp.get('to') || '').slice(0, 20), FROM = (hp.get('from') || '').slice(0, 20);
const lines = [...(TO ? [TO + ',', ''] : []), ...LETTER, ...(FROM ? ['', '- ' + FROM] : [])];
$('#intro b').textContent = TO ? 'For ' + TO : 'For you';
$('#end').textContent = LAST_LINE;

const cv = $('#c');
const gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
if (!gl) {
  $('#intro').innerHTML = '';
  const p = document.createElement('p');
  p.style.cssText = 'white-space:pre-line;font-size:1.5rem;line-height:1.5';
  p.textContent = lines.join('\n') + '\n\n' + LAST_LINE;
  $('#intro').append(p);
  throw new Error('WebGL2 unavailable');
}
const mobile = matchMedia('(pointer:coarse)').matches;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const { sin, cos, tan, min, max, PI, random, hypot, exp, floor } = Math;
const clamp = (x, a = 0, b = 1) => min(b, max(a, x));
const ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const mix = (a, b, t) => a + (b - a) * t;
let _s = 7; const rnd = () => { _s = (_s * 16807) % 2147483647; return _s / 2147483647; };

/* ── timeline (seconds) ── */
const TYPE0 = 13.6;
const typed = []; let tt = TYPE0;
lines.forEach((l, i) => { for (const ch of l) { typed.push({ i, ch, t: tt }); tt += .062 + rnd() * .035 + (/[,.:]/.test(ch) ? .3 : 0); } tt += l ? .22 : .5; });
const B = tt + 2.2;                       // the letter catches fire
const END = B + 24;

/* ── maths ── */
const V = {
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  norm: a => { const l = hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
};
const mmul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; };
const look = (e, t) => { const z = V.norm(V.sub(e, t)), x = V.norm(V.cross([0, 1, 0], z)), y = V.cross(z, x), d = (a) => -(a[0] * e[0] + a[1] * e[1] + a[2] * e[2]); return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, d(x), d(y), d(z), 1]); };

/* ── shaders ── */
const COMMON = `#version 300 es
precision highp float; precision highp int;
#define PI 3.14159265
uniform float uT,uTime,uB,uOpen,uGrow,uMir; uniform mat4 uVP; uniform vec3 uEye;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y);}
float fbm(vec2 p){return ns(p)*.55+ns(p*2.1+7.)*.3+ns(p*4.3+3.)*.15;}
float sat(float x){return clamp(x,0.,1.);}
float ez(float x){x=sat(x);return x*x*x*(x*(x*6.-15.)+10.);}
float burnF(vec2 uv){return .12+.5*uv.y+.38*fbm(uv*vec2(5.,3.6));}
const vec3 ENV=vec3(0.,2.3,0.);
float rise(){return 1.36*ez((uT-9.8)/2.8);}
vec3 sheetP(vec2 uv){
  float up=rise(); vec3 p=vec3((uv.x-.5)*1.9,(uv.y-.5)*1.32+up,.012);
  float fr=smoothstep(12.,14.,uT);
  p.z+=fr*(.05*sin(uv.x*3.+uTime*.8)*(1.-uv.y)+.09*(uv.x-.5)*(uv.x-.5));
  return p+ENV+vec3(0,.025*sin(uTime*.9),0);
}
vec3 sway(vec3 p){float k=p.y*p.y*.0035;p.x+=k*sin(uTime*.7);p.z+=k*.6*sin(uTime*.53+1.);return p;}
vec3 rose(float th,float r,float open){
  float k=(th+2.*PI)/(17.*PI);
  float o=ez(open*1.7-k*.7);
  float phi=PI*.5*exp(-th/(8.*PI));
  phi=mix(phi*.2+.02,phi,o);
  float m=mod(3.6*th,2.*PI),q=1.-m/PI,w=1.25*q*q-.25,x=1.-.5*w*w;
  float s=1.2765*r-1.,y=1.9565*r*r*s*s*sin(phi);
  float R=x*(r*sin(phi)+y*cos(phi)),H=x*(r*cos(phi)-y*sin(phi));
  R*=mix(1.3*(1.-.75*r*r*r),1.,o);
  R+=.012*sin(th*9.+r*5.)*r*r*o;
  return vec3(R*sin(th),H,R*cos(th));
}
uniform vec3 uTop;
vec3 bloomW(vec3 p){
  p*=.92; float a=.42*smoothstep(0.,1.,uOpen)+.1,c=cos(a),s=sin(a);
  p=vec3(p.x,c*p.y-s*p.z,s*p.y+c*p.z);
  return sway(p+uTop);
}
vec4 proj(vec3 p){if(uMir>.5)p.y=-p.y;return uVP*vec4(p,1.);}
`;
const LIGHT = `
const vec3 L1=vec3(.42,.78,.46),L2=vec3(-.62,.3,-.72);
`;
function prog(vs, fs) {
  const p = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const sh = gl.createShader(t); gl.shaderSource(sh, COMMON + s); gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
    gl.attachShader(p, sh);
  }
  ['a0', 'a1', 'a2', 'a3', 'a4'].forEach((n, i) => gl.bindAttribLocation(p, i, n));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i).name; u[a.replace('[0]', '')] = gl.getUniformLocation(p, a); }
  return { p, u };
}

const P = {};
/* rose head */
P.bloom = prog(`in vec2 a0;out vec3 vN,vW;out vec2 vP;
void main(){vec2 e=vec2(.012,0);vec3 p=rose(a0.x,a0.y,uOpen);
 vec3 a=bloomW(p),b=bloomW(rose(a0.x+e.x,a0.y,uOpen)),c=bloomW(rose(a0.x,a0.y+(a0.y>.95?-e.x:e.x),uOpen));
 vN=cross(b-a,c-a)*(a0.y>.95?-1.:1.);vW=a;vP=a0;gl_Position=proj(a);}`,
  LIGHT + `in vec3 vN,vW;in vec2 vP;out vec4 o;uniform float uShow;
void main(){
 if(uShow<1.&&fbm(vP*vec2(3.,9.))*.8+.1*vP.y>uShow)discard;
 vec3 N=normalize(vN+1e-7),E=normalize(uEye-vW);if(dot(N,E)<0.)N=-N;
 float r=clamp(vP.y,0.,1.),k=(vP.x+2.*PI)/(17.*PI);
 float ao=mix(.05,1.,pow(r,1.7))*mix(1.,.6,k);
 float d1=max(0.,dot(N,L1)*.75+.25),d2=max(0.,dot(N,L2));
 float th=pow(max(0.,dot(-E,L2)),3.)*pow(r,3.);
 float f=pow(1.-max(0.,dot(N,E)),3.);
 float vein=.86+.14*sin(vP.x*46.+sin(r*9.)*2.);
 vec3 base=mix(vec3(.16,.002,.012),vec3(.62,.012,.045),r*r)*vein;
 vec3 c=base*(d1*d1*.62+.012)*ao+vec3(.8,.05,.1)*(d2*.2+th*.3)*ao+vec3(1.,.12,.2)*f*.07*ao;
 c+=vec3(1.,.32,.3)*smoothstep(.955,1.,r)*.1*(d1*d1+d2)*(1.-.6*k);
 o=vec4(c,1.);}`);
/* stem and leaves: a0 pos, a1 normal, a2 anchor, a3 (grow, kind, u, v) */
P.plant = prog(`in vec3 a0,a1,a2;in vec4 a3;out vec3 vN,vW;out vec4 vI;
void main(){float g=ez((uGrow*1.3-a3.x)/.3);vec3 p=sway(mix(a2,a0,g));vN=a1;vW=p;vI=a3;gl_Position=proj(p);}`,
  LIGHT + `in vec3 vN,vW;in vec4 vI;out vec4 o;
void main(){vec3 N=normalize(vN+1e-7),E=normalize(uEye-vW);if(dot(N,E)<0.)N=-N;
 float d1=max(0.,dot(N,L1)*.8+.2),d2=max(0.,dot(N,L2)),f=pow(1.-max(0.,dot(N,E)),3.);
 vec3 b=mix(vec3(.025,.085,.03),vec3(.03,.12,.045),vI.y);
 if(vI.y>.5){float v=abs(vI.w);b*=.75+.5*smoothstep(.05,.0,abs(fract((vI.z*1.1-v*.45)*7.)-.5)-.0)*.5+.6*smoothstep(.07,0.,v);b+=vec3(.05,.004,.006)*smoothstep(.75,1.,v);}
 float sp=pow(max(0.,dot(N,normalize(L1+E))),28.);
 o=vec4(b*(d1*.75+.03)+vec3(.22,.42,.28)*(d2*.09+f*.035)+sp*.035,1.);}`);
/* paper: envelope parts, seal and sheet, chosen by uPart */
P.paper = prog(`in vec2 a0;uniform int uPart;uniform float uFlap;out vec2 vU;out vec3 vN,vW;
void main(){vU=a0;vec3 p;vN=vec3(0,0,1);vec2 S=vec2(2.2,1.45);
 vec3 bob=ENV+vec3(0,.025*sin(uTime*.9)-.5*ez((uT-11.6)/3.),0);
 if(uPart==3){p=sheetP(a0);vec3 a=sheetP(a0+vec2(.01,0)),b=sheetP(a0+vec2(0,.01));vN=normalize(cross(a-p,b-p));}
 else if(uPart==2||uPart==4){
  float a=uFlap*3.3,c=cos(a),s=sin(a);vec2 q;float z=0.;
  if(uPart==2)q=vec2((a0.x-.5)*S.x,-(1.-a0.y)*.86);
  else{q=(a0-.5)*.38+vec2(0.,-.79);z=.012;}
  p=vec3(q.x,q.y*c+z*s*0.,-q.y*s+z*c)+vec3(0,S.y*.5,mix(.036,-.012,smoothstep(.3,.8,uFlap)));
  vN=vec3(0,s,c);p+=bob;}
 else p=vec3((a0-.5)*S,uPart==0?0.:.024)+bob;
 vW=p;gl_Position=proj(p);}`,
  LIGHT + `in vec2 vU;in vec3 vN,vW;out vec4 o;uniform int uPart;uniform float uShow,uGone,uSeal;uniform sampler2D uTex;
float heart(vec2 p){p.x=abs(p.x);p.y+=.55;p*=.95;if(p.y+p.x>1.)return sqrt(dot(p-vec2(.25,.75),p-vec2(.25,.75)))-.3535;
 float m=.5*max(p.x+p.y,0.);return sqrt(min(dot(p-vec2(0,1),p-vec2(0,1)),dot(p-m,p-m)))*sign(p.x-p.y);}
void main(){
 vec2 u=clamp(vU,0.,1.),q=u-.5;vec3 N=normalize(vN),E=normalize(uEye-vW);bool back=dot(N,E)<0.;if(back)N=-N;
 float fib=fbm(vW.xy*vec2(38.,55.)+float(uPart)*9.);
 vec3 b=vec3(.72,.55,.38)*(.86+.24*fib);float sh=1.;vec3 em=vec3(0);
 if(uPart==0)b=vec3(.2,.012,.024)*(.8+.35*step(.5,fract((u.x+u.y*.66)*18.)));
 if(uPart==1){
  float e=(.5-u.y)+0.;float lim=mix(1.,.5,1.-abs(q.x)*2.);if(u.y>lim)discard;
  float cr=abs(q.y)-abs(q.x);
  float bot=smoothstep(-.006,.006,(1.-abs(q.x)*2.)*.52-u.y);
  sh*=mix(1.,.9,bot);sh*=1.-.5*exp(-abs((1.-abs(q.x)*2.)*.52-u.y)*45.)*(1.-bot);
  sh*=1.-.25*exp(-(lim-u.y)*40.);
  sh*=.72+.28*smoothstep(0.,.5,u.y);
 }
 if(uPart==2){
  float w=max(0.,1.-abs(q.x)*2.);float edge=u.y-(1.-w);
  edge=u.y-(1.-pow(w,.93));if(edge<0.)discard;
  if(back)b=vec3(.2,.012,.024)*(.8+.35*step(.5,fract((u.x-u.y*.4)*18.)));
  sh*=1.-.22*exp(-edge*26.);
 }
 if(uPart==4){
  float a=atan(q.y,q.x),l=length(q)*2.;float rim=.84+.05*sin(a*5.+1.)+.03*sin(a*9.);
  if(l>rim)discard;
  float h=smoothstep(rim,rim-.16,l)-.4*smoothstep(.62,.56,l)+.55*smoothstep(.05,-.05,heart(q*3.9));
  vec3 n=normalize(vec3(-dFdx(h),-dFdy(h),.09));
  b=vec3(.34,.008,.02);float sp=pow(max(0.,dot(n,normalize(L1+vec3(0,0,1)))),22.);
  em=vec3(1.,.35,.3)*sp*.35+b*max(0.,dot(n,L1))*.9;b*=.35;
  float crack=abs(q.x+.09*sin(q.y*19.)+.03*sin(q.y*47.));
  em+=vec3(2.6,.7,.18)*uSeal*exp(-crack*70.)+vec3(.35,.03,.02)*uSeal*.5;
 }
 if(uPart==3){
  vec2 m=min(u,1.-u)*vec2(1.9,1.32);float bd=max(0.,min(m.x,m.y));
  b*=1.12;b*=1.-.25*exp(-bd*14.);b=mix(b,b*vec3(.72,.45,.38),smoothstep(.006,.0,abs(bd-.055))*.55);
  float ink=1.-texture(uTex,u).r;b=mix(b,vec3(.035,.014,.016),ink*.94);
  if(uT<12.6){float y=vW.y-ENV.y;float lip=mix(.5,0.,1.-abs(q.x)*1.72)*1.45;sh*=1.-.45*exp(-max(0.,y-lip)*9.)*(1.-smoothstep(11.6,12.6,uT));}
 }
 float d=max(0.,dot(N,L1)*.6+.4);
 float pool=.55+.45*smoothstep(1.9,.0,length(vW.xy-ENV.xy-vec2(.35,.35+(uPart==3?rise():0.))));
 vec3 c=b*sh*(d*.5*pool*pool)*vec3(1.,.9,.78)+vec3(.35,.08,.1)*max(0.,dot(N,L2))*.2+em;
 if(uPart==3){
  float bf=(uT-uB)/4.6,f=burnF(u)-bf*1.15;
  if(f<0.)discard;
  float on=step(0.,uT-uB);
  c*=mix(1.,smoothstep(.0,.13,f),on);
  c+=on*(vec3(2.6,.6,.09)*exp(-f*110.)+vec3(.3,.045,.006)*exp(-f*24.))*(.6+.6*ns(u*40.+uTime*3.));
 }else{
  float n=fbm(vW.xy*6.+2.)*.7+.3*h1(floor(vW.xy*90.));
  float s=uShow-n;if(s<0.)discard;if(uShow<1.2)c+=vec3(.7,.28,.12)*exp(-s*24.);
  float g=n+.15*(vW.y-ENV.y)-uGone*1.5+.3;if(g<0.)discard;if(uGone>0.)c+=vec3(1.1,.24,.05)*exp(-g*26.);
 }
 o=vec4(c,1.);}`);
/* every particle's whole life lives in this vertex shader
   a0 seed, a1 envelope pos, a2 target (kind0: th,r | kind1: xyz), a3 (kind, grow) */
P.pts = prog(`in vec4 a0;in vec3 a1,a2;in vec2 a3;uniform float uPx;out vec4 vC;
vec3 rotY(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(c*p.x+s*p.z,p.y,c*p.z-s*p.x);}
void main(){
 vec4 s=a0;float k=a3.x;
 float dr=1.4+5.2*sqrt(s.x);
 vec3 dust=vec3(cos(s.y*6.283+uTime*.05/(.3+s.x))*dr,.15+s.z*5.4+.15*sin(uTime*.4+s.w*20.),sin(s.y*6.283+uTime*.05/(.3+s.x))*dr);
 vec3 dustC=mix(vec3(.55,.16,.12),vec3(.8,.62,.48),s.w);
 vec3 p,c;float a,sz=1.;
 float k1=ez((uT-.3-s.w*2.)/3.);
 vec3 env=a1+ENV;
 p=mix(dust,env,k1);p=ENV+rotY(p-ENV,(1.-k1)*k1*5.);
 c=mix(dustC,vec3(.95,.62,.36),k1);
 a=mix(.2,.085,k1)*(1.-smoothstep(4.6,6.2,uT));
 float tw=.6+.4*sin(uTime*(1.+3.*s.x)+s.y*40.);
 if(k>1.5){
  float b=ez((uT-5.-s.z*2.)/4.);
  p=mix(p,dust,b);c=mix(c,dustC,b);
  a=mix(.2,.3*tw,b);sz=1.25;
 }else if(uT>uB){
  vec2 uv=s.xy;float f=burnF(uv);float t0=uB+f*4.;
  float wait=k<.5?2.2+1.6*s.z:.4+3.2*a3.y+.8*s.z;
  float e=ez((uT-t0-.1)/(wait+3.4));
  vec3 S=sheetP(uv);
  vec3 R=k<.5?bloomW(rose(a2.x,a2.y,uOpen)*1.012):sway(a2);
  float lit=1.;
  if(k<.5&&e>.5){
   vec3 b1=bloomW(rose(a2.x+.015,a2.y,uOpen)),b2=bloomW(rose(a2.x,a2.y-.015,uOpen)),b0=bloomW(rose(a2.x,a2.y,uOpen));
   vec3 n=normalize(cross(b1-b0,b0-b2)+1e-8),E=normalize(uEye-b0);if(dot(n,E)<0.)n=-n;
   float l=max(0.,dot(n,vec3(.42,.78,.46))),rim=max(0.,dot(n,vec3(-.62,.3,-.72)));
   lit=mix(1.,(.07+1.05*l*l+.5*rim)*mix(.3,1.,uOpen),smoothstep(.6,1.,e));
  }else if(k<1.5)lit=mix(1.,.55,e);
  float air=sin(PI*sat(e));
  p=mix(S,R,e);
  float ang=(1.-e)*5.5*smoothstep(0.,.5,e)+air*1.5;
  vec3 ax=vec3(mix(S.x,uTop.x,e)*.3,0,0);
  p=ax+rotY(p-ax,ang);
  p.xz+=normalize(p.xz+vec2(.001))*air*(.35+1.7*s.w*s.w);
  p.y+=air*(.9*(s.z-.35));
  p+=.1*air*vec3(sin(p.y*4.+uTime),sin(p.x*5.+uTime*1.2),cos(p.y*3.+uTime));
  float live=smoothstep(t0,t0+.25,uT);
  vec3 ember=mix(vec3(1.5,.42,.07),vec3(1.1,.12,.04),s.w)*(.35+1.6*s.x*s.x*s.x);
  vec3 fin=k<.5?mix(vec3(.12,.003,.012),vec3(.68,.018,.05),a2.y*a2.y)*(.25+.75*a2.y):vec3(.018,.12,.04);
  float glint=pow(.5+.5*sin(uTime*(.6+1.6*s.z)+s.w*90.),22.);
  c=mix(ember,fin*lit,smoothstep(.55,1.,e))+vec3(1.,.55,.5)*glint*1.5*step(.9,s.x)*e;
  a=live*mix(.16,.42,smoothstep(.8,1.,e));
 }
 vec4 q=proj(p);gl_Position=q;
 float px=uPx*(.010+.007*s.z)*sz/q.w;
 float blur=k>1.5?abs(q.w-length(uEye-vec3(0,2.3,0)))*.35:0.;
 px*=1.+blur;a/=(1.+blur)*(1.+blur*.8);
 a*=smoothstep(.4,1.4,q.w);
 float m=max(px,1.5);a*=(px/m)*(px/m);gl_PointSize=min(m,40.);
 vC=vec4(c*a,1.);if(a<.002)gl_Position=vec4(2,2,2,1);}`,
  `in vec4 vC;out vec4 o;void main(){float d=length(gl_PointCoord-.5)*2.;o=vec4(vC.rgb*smoothstep(1.,.35,d),0.);}`);
/* falling petals */
P.petal = prog(`in vec2 a0;in vec4 a1,a2;out vec2 vU;out vec3 vN,vW;out vec2 vA;uniform float uFocus;
mat3 R(vec3 a){vec3 c=cos(a),s=sin(a);return mat3(c.y*c.z,c.y*s.z,-s.y,s.x*s.y*c.z-c.x*s.z,s.x*s.y*s.z+c.x*c.z,s.x*c.y,c.x*s.y*c.z+s.x*s.z,c.x*s.y*s.z-s.x*c.z,c.x*c.y);}
void main(){vec2 q=a0*2.-1.;vU=q;vec3 p=vec3(q.x*.8,q.y,.45*q.x*q.x+.3*q.y*q.y-.2);mat3 m=R(a2.xyz);
 vN=m*normalize(vec3(-.9*q.x,-.6*q.y,1.));p=m*p*a1.w+a1.xyz;p.y=max(p.y,.01);vW=p;vec4 c=proj(p);
 vA=vec2(a2.w,sat(abs(c.w-uFocus)*.16));gl_Position=c;}`,
  LIGHT + `in vec2 vU;in vec3 vN,vW;in vec2 vA;out vec4 o;
void main(){vec2 q=vU;float w=.82*sqrt(max(0.,1.-q.y*q.y))*(.72+.28*q.y);float d=w-abs(q.x)-.08*smoothstep(.6,1.,q.y)*(1.-abs(q.x)*3.);
 float soft=.03+vA.y*.7;float a=smoothstep(0.,soft,d)*vA.x*mix(1.,.6,vA.y);if(a<.01)discard;
 vec3 N=normalize(vN),E=normalize(uEye-vW);if(dot(N,E)<0.)N=-N;
 vec3 c=vec3(.42,.008,.03)*(max(0.,dot(N,L1))*1.1+.1)+vec3(.8,.07,.12)*(max(0.,dot(N,L2))*.4+pow(1.-max(0.,dot(N,E)),3.)*.2);
 o=vec4(c*a,a);}`);
/* black water */
P.floor = prog(`in vec2 a0;out vec3 vW;void main(){vW=vec3((a0.x-.5)*60.,0.,(a0.y-.5)*60.);gl_Position=uVP*vec4(vW,1.);}`,
  `in vec3 vW;out vec4 o;uniform sampler2D uRef;uniform vec2 uRes;uniform vec3 uRip[8];
void main(){vec2 x=vW.xz;float t=uTime*.25;
 vec2 n=vec2(fbm(x*1.7+vec2(t,0.))-.5,fbm(x*1.7+vec2(9.,t))-.5)*.05;
 for(int i=0;i<8;i++){vec2 d=x-uRip[i].xy;float l=length(d),g=uRip[i].z;if(g<=0.)continue;
  float w=exp(-abs(l-g*.55)*9.)*exp(-g*1.1);n+=d/(l+.01)*sin((l-g*.55)*30.)*w*.09;}
 vec2 uv=gl_FragCoord.xy/uRes;vec3 E=uEye-vW;float D=length(E);
 float fr=.16+.84*pow(1.-max(0.,E.y/D),4.);
 vec3 c=vec3(0);for(int i=0;i<5;i++)c+=texture(uRef,uv+n*vec2(1.,2.2)+vec2(0.,float(i-2)*.0035*(1.+length(x)*.4))).rgb;
 o=vec4(c*.2*fr*1.7*exp(-length(x)*.09),1.);}`);
const FS = `in vec2 a0;out vec2 vU;void main(){vU=a0;gl_Position=vec4(a0*2.-1.,0.,1.);}`;
P.bg = prog(FS, `in vec2 vU;out vec4 o;uniform vec2 uC;uniform float uAsp,uWarm;
void main(){vec2 p=(vU-uC)*vec2(uAsp,1.);if(uMir>.5)p.y=-(vU.y-(1.-uC.y));
 float g=exp(-dot(p,p)*5.);float smoke=fbm(p*2.2+vec2(uTime*.02,-uTime*.035))*fbm(p*4.1-vec2(uTime*.03,0.));
 vec2 q=p-vec2(.62,1.);float a=atan(q.x+.0,-q.y)+.52;float beam=exp(-a*a*16.)*smoothstep(1.9,.2,length(q));
 vec3 c=vec3(.006,.0008,.0016)*g+vec3(.022,.004,.0055)*smoke*g*1.6+vec3(.04,.02,.016)*beam*(.05+1.1*smoke);
 c+=vec3(.5,.1,.015)*uWarm*exp(-dot(p,p)*9.)*.06;o=vec4(c,1.);}`);
P.down = prog(FS, `in vec2 vU;out vec4 o;uniform sampler2D uTex;uniform vec2 uD;uniform float uFirst;
void main(){vec3 c=texture(uTex,vU).rgb*4.;c+=texture(uTex,vU+uD).rgb+texture(uTex,vU-uD).rgb+texture(uTex,vU+uD*vec2(1,-1)).rgb+texture(uTex,vU-uD*vec2(1,-1)).rgb;c/=8.;
 if(uFirst>.5){float l=max(c.r,max(c.g,c.b));c*=smoothstep(.25,1.3,l);c=min(c,vec3(6.));}o=vec4(c,1.);}`);
P.up = prog(FS, `in vec2 vU;out vec4 o;uniform sampler2D uTex;uniform vec2 uD;
void main(){vec3 c=vec3(0);for(int i=0;i<8;i++){float a=float(i)*PI/4.;c+=texture(uTex,vU+uD*vec2(cos(a),sin(a))*1.6).rgb;}o=vec4((c+texture(uTex,vU).rgb*2.)*.1,1.);}`);
P.comp = prog(FS, `in vec2 vU;out vec4 o;uniform sampler2D uTex,uBl,uBw;uniform float uFade,uBar,uFlash,uAsp;uniform vec2 uRes;
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec2 d=vU-.5;float r2=dot(d,d);vec2 ca=d*r2*.012;
 vec3 c=vec3(texture(uTex,vU+ca).r,texture(uTex,vU).g,texture(uTex,vU-ca).b);
 vec3 st=vec3(0);for(int i=-6;i<=6;i++)st+=texture(uBw,vU+vec2(float(i)*.022,0.)).rgb*exp(-float(i*i)*.06);
 c+=texture(uBl,vU).rgb*.42+st*vec3(.045,.016,.02);
 c+=vec3(1.,.5,.25)*uFlash*exp(-r2*9.);
 c*=1.-smoothstep(.12,.75,r2*1.5);c*=1.45;
 c=aces(c);c=pow(c,vec3(1./2.2));
 c=mix(c,c*c*(3.-2.*c),.35);
 float g=h1(gl_FragCoord.xy+fract(uTime*7.13)*917.)-.5;c+=g*.045*(1.-.6*c.g);
 c*=uFade;if(abs(d.y)>.5-uBar)c=vec3(0);o=vec4(c,1.);}`);

/* ── geometry ── */
const buf = (d, t = gl.ARRAY_BUFFER, u = gl.STATIC_DRAW) => { const b = gl.createBuffer(); gl.bindBuffer(t, b); gl.bufferData(t, d, u); return b; };
function vao(attrs, idx) {
  const v = gl.createVertexArray(); gl.bindVertexArray(v);
  attrs.forEach(([b, n, div], i) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 0, 0); if (div) gl.vertexAttribDivisor(i, div); });
  if (idx) gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buf(idx, gl.ELEMENT_ARRAY_BUFFER));
  gl.bindVertexArray(null); return v;
}
function grid(nx, ny, f) {
  const v = [], ix = [];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) v.push(...f(i / nx, j / ny));
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); }
  return { v: new Float32Array(v), ix: new Uint32Array(ix) };
}
const G = {};
{ const g = grid(1, 1, (a, b) => [a, b]); G.quad = vao([[buf(g.v), 2]], g.ix); }
{ const g = grid(40, 28, (a, b) => [a, b]); G.sheet = vao([[buf(g.v), 2]], g.ix); G.sheetN = g.ix.length; }
{ const g = grid(1000, 26, (a, b) => [-2 * PI + a * 17 * PI, b]); G.bloom = vao([[buf(g.v), 2]], g.ix); G.bloomN = g.ix.length; }

const curve = s => [.16 * sin(s * 3.1) - .05 * s, 2.62 * s, .1 * sin(s * 2.4)];
const TOP = curve(1);
const mp = [], mn = [], ma = [], mi = [], mx = [];
function patch(nx, ny, f) { // f(u,v) -> {p,a,g,k,u,v}
  const base = mp.length / 3, pts = [];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) pts.push(f(i / nx, j / ny));
  const at = (i, j) => pts[j * (nx + 1) + i].p;
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    const q = pts[j * (nx + 1) + i];
    const n = V.norm(V.cross(V.sub(at(min(i + 1, nx), j), at(max(i - 1, 0), j)), V.sub(at(i, min(j + 1, ny)), at(i, max(j - 1, 0)))));
    mp.push(...q.p); mn.push(...(q.n || n)); ma.push(...q.a); mi.push(q.g, q.k, q.u, q.v);
  }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = base + j * (nx + 1) + i, b = a + nx + 1; mx.push(a, a + 1, b, b, a + 1, b + 1); }
}
const tube = (f, rad, g0, g1, ny) => patch(10, ny, (u, v) => {
  const c = f(v), t = V.norm(V.sub(f(v + .01), f(v - .01))), x = V.norm(V.cross(t, [.3, .1, 1])), y = V.cross(t, x), a = u * 2 * PI;
  const n = V.add(V.mul(x, cos(a)), V.mul(y, sin(a)));
  return { p: V.add(c, V.mul(n, rad(v))), n, a: c, g: mix(g0, g1, v), k: 0, u, v };
});
function leaf(o, dir, L, W, g, droop, roll, ser = 1) {
  const d = V.norm(dir), sd = V.norm(V.cross(d, [sin(roll), cos(roll), .2])), up = V.cross(sd, d);
  patch(14, 34, (u, v) => {
    const q = u * 2 - 1, w = W * Math.pow(sin(PI * Math.pow(v, .78)), .85) * (1 + ser * .09 * Math.abs(((v * 13) % 1) - .5) * (v < .97 ? 1 : 0));
    const lift = Math.abs(q) * w * .35 - droop * v * v * L + .02 * sin(v * 16) * Math.abs(q) * W * 3;
    return { p: V.add(V.add(o, V.mul(d, v * L)), V.add(V.mul(sd, q * w), V.mul(up, lift))), a: o, g, k: 1, u: v, v: q };
  });
}
tube(s => curve(mix(-.06, 1, s)), v => .034 + .012 * ss(.9, 1, v) + .008 * (1 - v), 0, .9, 70);
[[.36, .3, .62], [.52, 2.7, .58], [.7, 4.6, .42]].forEach(([s, az, L]) => { // three-leaflet branches
  const o = curve(s), d = [cos(az), .42, sin(az)], tip = V.add(o, V.mul(d, L * .75)), sd = [-sin(az), .12, cos(az)], g = s * .9 + .05;
  tube(t => V.add(o, V.add(V.mul(d, L * .75 * t), [0, -.07 * t * t, 0])), () => .012, g, g + .08, 12);
  const m = V.add(tip, [0, -.07, 0]), h = V.add(o, V.add(V.mul(d, L * .5), [0, -.02, 0]));
  leaf(m, V.add(d, [0, -.3, 0]), L, L * .33, g + .1, .3, .2);
  leaf(h, V.add(V.mul(sd, 1), V.mul(d, .55)), L * .74, L * .25, g + .07, .3, .1);
  leaf(h, V.add(V.mul(sd, -1), V.mul(d, .55)), L * .74, L * .25, g + .07, .3, -.1);
});
[.2, .3, .45, .6, .8].forEach((s, i) => { const a = i * 2.4, o = curve(s), d = [cos(a), .35, sin(a)]; tube(t => V.add(o, V.mul(d, .02 + .1 * t)), v => .02 * (1 - v) + .001, s * .9, s * .9 + .05, 4); });
for (let i = 0; i < 5; i++) { const a = i * PI * 2 / 5 + .3; leaf(V.add(TOP, [0, .0, 0]), [cos(a), .12, sin(a)], .5, .085, .88, .55, 0, 0); }
const mxA = new Uint32Array(mx);
G.plant = vao([[buf(new Float32Array(mp)), 3], [buf(new Float32Array(mn)), 3], [buf(new Float32Array(ma)), 3], [buf(new Float32Array(mi)), 4]], mxA); G.plantN = mxA.length;

/* particles */
const N = mobile ? 72000 : 130000;
{
  const roseJS = (th, r) => { const phi = PI / 2 * exp(-th / (8 * PI)), m = ((3.6 * th) % (2 * PI) + 2 * PI) % (2 * PI), w = 1.25 * (1 - m / PI) ** 2 - .25, x = 1 - .5 * w * w, y = 1.9565 * r * r * (1.2765 * r - 1) ** 2 * sin(phi), R = x * (r * sin(phi) + y * cos(phi)); return [R * sin(th), x * (r * cos(phi) - y * sin(phi)), R * cos(th)]; };
  const NT = 900, NR = 40, cdf = new Float32Array(NT * NR); let acc = 0;
  for (let i = 0; i < NT; i++) for (let j = 0; j < NR; j++) {
    const t = -2 * PI + i / NT * 17 * PI, r = (j + .5) / NR, p = roseJS(t, r);
    acc += hypot(...V.cross(V.sub(roseJS(t + .02, r), p), V.sub(roseJS(t, r + .02), p))) * (.35 + r * r); cdf[i * NR + j] = acc;
  }
  const tc = new Float32Array(mxA.length / 3); let ta = 0; const vp = i => [mp[i * 3], mp[i * 3 + 1], mp[i * 3 + 2]];
  for (let i = 0; i < tc.length; i++) { const a = vp(mxA[i * 3]), b = vp(mxA[i * 3 + 1]), c = vp(mxA[i * 3 + 2]); ta += hypot(...V.cross(V.sub(b, a), V.sub(c, a))); tc[i] = ta; }
  const pick = (c, x) => { let l = 0, h = c.length - 1; while (l < h) { const m = (l + h) >> 1; c[m] < x ? l = m + 1 : h = m; } return l; };
  const s = new Float32Array(N * 4), e = new Float32Array(N * 3), t = new Float32Array(N * 3), k = new Float32Array(N * 2);
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < 4; j++) s[i * 4 + j] = rnd();
    e[i * 3] = (floor(rnd() * 150) / 149 - .5) * 2.2; e[i * 3 + 1] = (rnd() - .5) * 1.45; e[i * 3 + 2] = .04 + rnd() * .02;
    const kind = i % 100 < 63 ? 0 : i % 100 < 95 ? 1 : 2; k[i * 2] = kind;
    if (kind === 0) { const c = pick(cdf, rnd() * acc); t[i * 3] = -2 * PI + (floor(c / NR) + rnd()) / NT * 17 * PI; t[i * 3 + 1] = (c % NR + 1) / NR; }
    else if (kind === 1) {
      const c = pick(tc, rnd() * ta); let u = rnd(), v = rnd(); if (u + v > 1) { u = 1 - u; v = 1 - v; }
      for (let j = 0; j < 3; j++) { const q = o => mp[mxA[c * 3 + o] * 3 + j], n = mn[mxA[c * 3] * 3 + j]; t[i * 3 + j] = q(0) + (q(1) - q(0)) * u + (q(2) - q(0)) * v + n * .006 * (rnd() < .5 ? -1 : 1); }
      k[i * 2 + 1] = mi[mxA[c * 3] * 4];
    }
  }
  G.pts = vao([[buf(s), 4], [buf(e), 3], [buf(t), 3], [buf(k), 2]]);
}
/* petals */
const NP = 40, pI = new Float32Array(NP * 8), pB = buf(pI, gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW), rip = new Float32Array(24);
{
  const g = grid(6, 6, (a, b) => [a, b]); G.petal = gl.createVertexArray(); gl.bindVertexArray(G.petal);
  gl.bindBuffer(gl.ARRAY_BUFFER, buf(g.v)); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, pB);
  for (const i of [1, 2]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, (i - 1) * 16); gl.vertexAttribDivisor(i, 1); }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buf(g.ix, gl.ELEMENT_ARRAY_BUFFER)); G.petalN = g.ix.length; gl.bindVertexArray(null);
}
const pet = Array.from({ length: NP }, (_, i) => ({ a: rnd() * 6.28, r: .9 + 4.6 * rnd(), per: 13 + rnd() * 9, ph: rnd(), sz: .07 + .07 * rnd(), w: rnd() * 6, s: rnd() < .5 ? -1 : 1, i }));
function petals(time, T) {
  let nr = 0; rip.fill(0);
  for (const p of pet) {
    const c = time / p.per + p.ph, f = c - floor(c), fall = .8, y = 6.2 * (1 - f / fall), on = y <= .02, a = p.a + floor(c) * 2.4, q = min(f, fall) * p.per;
    const x = cos(a) * p.r + .45 * sin(q * .9 + p.w), z = sin(a) * p.r + .3 * cos(q * .7 + p.w);
    const vis = (p.i < 12 ? 1 : ss(B + 9, B + 14, T)) * ss(0, .06, f) * (1 - ss(.93, 1, f)) * .95;
    const o = p.i * 8; pI.set([x, max(y, .012), z, p.sz], o);
    on ? pI.set([-PI / 2, 0, p.w, vis], o + 4) : pI.set([q * .8 * p.s + p.w - (1 - 0), sin(q * .6) * .8, q * .5 + p.w, vis], o + 4);
    if (on && nr < 7 && vis > .05) rip.set([x, z, (f - fall) * p.per + .01], nr++ * 3);
  }
  if (T > B + 3) rip.set([curve(0)[0], curve(0)[2], (time % 5) * .7 + .01], nr * 3);
  gl.bindBuffer(gl.ARRAY_BUFFER, pB); gl.bufferSubData(gl.ARRAY_BUFFER, 0, pI);
}

/* letter texture, typed live */
const lc = document.createElement('canvas'); lc.width = 1216; lc.height = 844; const lx = lc.getContext('2d');
const ltex = gl.createTexture(); let shown = -1;
function letter(T, force) {
  let n = 0; while (n < typed.length && typed[n].t <= T) n++;
  const cur = T > TYPE0 - 1 && T < B && (T % .9) < .5, key = n * 2 + cur;
  if (key === shown && !force) return; shown = key;
  lx.fillStyle = '#fff'; lx.fillRect(0, 0, 1216, 844); lx.fillStyle = '#000';
  const long = max(...lines.map(l => l.length), 22), fs = min(1010 / long / .6, 700 / lines.length / 1.24), lh = fs * 1.24;
  lx.font = fs + 'px Letter, monospace'; lx.textBaseline = 'middle';
  const x0 = 608 - long * fs * .3, y0 = 422 - (lines.length - 1) * lh / 2, out = lines.map(() => '');
  for (let i = 0; i < n; i++) out[typed[i].i] += typed[i].ch;
  out.forEach((l, i) => lx.fillText(l, x0, y0 + i * lh));
  if (cur) { const i = n ? typed[min(n, typed.length - 1)].i : 0; lx.fillRect(x0 + lx.measureText(out[i]).width + 5, y0 + i * lh - fs * .42, fs * .07, fs * .8); }
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, ltex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, lc); gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
}

/* ── targets ── */
const hdr = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
gl.getExtension('OES_texture_float_linear');
const IF = hdr ? gl.RGBA16F : gl.RGBA8, TY = hdr ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE;
const sm = gl.getInternalformatParameter(gl.RENDERBUFFER, IF, gl.SAMPLES), MS = sm && sm.length ? min(4, sm[0]) : 0;
let W = 0, H = 0, scale = 1, F = null;
function target(w, h, depth, ms) {
  const t = { w, h, tex: gl.createTexture(), fb: gl.createFramebuffer(), rb: [] };
  gl.bindTexture(gl.TEXTURE_2D, t.tex); gl.texImage2D(gl.TEXTURE_2D, 0, IF, w, h, 0, gl.RGBA, TY, null);
  for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
  gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t.tex, 0);
  const rb = (f, at) => { const r = gl.createRenderbuffer(); t.rb.push(r); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, ms || 0, f, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, at, gl.RENDERBUFFER, r); };
  if (ms) { t.mfb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, t.mfb); rb(IF, gl.COLOR_ATTACHMENT0); }
  if (depth) rb(gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT);
  return t;
}
function resize() {
  const dpr = min(devicePixelRatio || 1, mobile ? 2 : 1.75) * scale, w = max(2, floor(innerWidth * dpr)), h = max(2, floor(innerHeight * dpr));
  if (w === W && h === H) return; W = cv.width = w; H = cv.height = h;
  if (F) [F.main, F.ref, ...F.bl].forEach(t => { gl.deleteTexture(t.tex); gl.deleteFramebuffer(t.fb); if (t.mfb) gl.deleteFramebuffer(t.mfb); t.rb.forEach(r => gl.deleteRenderbuffer(r)); });
  F = { main: target(w, h, 1, MS), ref: target(w >> 1 || 1, h >> 1 || 1, 1, 0), bl: [] };
  for (let i = 1; i <= 5; i++) F.bl.push(target(max(1, w >> i), max(1, h >> i)));
}

/* ── camera: [time, cx,cy,cz, frame width, frame height, yaw, pitch] ── */
const K = [
  [0, 0, 2.3, 0, 6.4, 4.6, -.7, .1], [5.2, 0, 2.3, 0, 3, 2.2, -.3, .06], [8.4, 0, 2.35, 0, 2.7, 2.1, -.05, .02],
  [11, 0, 2.9, 0, 2.75, 2.7, .03, .03], [13, 0, 3.64, 0, 2.12, 1.6, .07, 0], [B - .5, 0, 3.66, 0, 2.02, 1.52, -.07, 0], [B + 4, 0, 2.75, 0, 3.4, 4.2, -.25, .06],
  [B + 8, 0, 1.85, 0, 2.6, 4.3, -.95, .1], [B + 12.5, 0, 3.0, 0, 1.9, 1.8, -.5, .5], [B + 16.5, 0, 3.05, .1, 1.75, 1.7, .1, .62], [B + 22, 0, 1.5, 0, 2.5, 4.7, .5, .2]];
function cam(T) {
  let i = 0; while (i < K.length - 2 && T > K[i + 1][0]) i++;
  const a = K[i], b = K[i + 1], dt = b[0] - a[0], u = clamp((T - a[0]) / dt), p = K[i - 1], n = K[i + 2], r = [];
  for (let j = 1; j < 8; j++) {
    const s = (b[j] - a[j]) / dt, sl = (x, y) => x * y <= 0 ? 0 : 2 * x * y / (x + y);     // monotone tangents: no overshoot
    const m0 = p ? sl((a[j] - p[j]) / (a[0] - p[0]), s) : 0, m1 = n ? sl(s, (n[j] - b[j]) / (n[0] - b[0])) : 0;
    const u2 = u * u, u3 = u2 * u; r.push((2 * u3 - 3 * u2 + 1) * a[j] + (u3 - 2 * u2 + u) * dt * m0 + (3 * u2 - 2 * u3) * b[j] + (u3 - u2) * dt * m1);
  }
  const over = T - K[K.length - 1][0]; if (over > 0) r[5] -= .9 * sin(over * .06) * over / (over + 4);
  return r;
}
const drag = { x: 0, y: 0, tx: 0, ty: 0, on: false };
cv.addEventListener('pointerdown', e => { drag.on = true; drag.px = e.clientX; drag.py = e.clientY; cv.setPointerCapture(e.pointerId); });
cv.addEventListener('pointermove', e => { if (!drag.on) return; drag.tx -= (e.clientX - drag.px) * .006; drag.ty = clamp(drag.ty + (e.clientY - drag.py) * .004, -.3, .8); drag.px = e.clientX; drag.py = e.clientY; });
for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, () => drag.on = false);

/* ── frame ── */
let codeOn = false, lens = 0;
function use(q, U, mir) { gl.useProgram(q.p); const u = q.u; gl.uniform1f(u.uT, U.T); gl.uniform1f(u.uTime, U.time); gl.uniform1f(u.uB, B); gl.uniform1f(u.uOpen, U.open); gl.uniform1f(u.uGrow, U.grow); gl.uniform1f(u.uMir, mir || 0); gl.uniformMatrix4fv(u.uVP, false, U.vp); gl.uniform3fv(u.uEye, mir ? U.eyeM : U.eye); gl.uniform3fv(u.uTop, TOP); return u; }
const draw = (v, n) => { gl.bindVertexArray(v); gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_INT, 0); };
const bindT = (i, t, l) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(l, i); };
function scene(U, mir) {
  const T = U.T; let u;
  gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.depthMask(true);
  u = use(P.bg, U, mir); gl.uniform2f(u.uC, U.sc[0], U.sc[1]); gl.uniform1f(u.uAsp, W / H); gl.uniform1f(u.uWarm, ss(B, B + 2, T) * (1 - ss(B + 4, B + 9, T)) * (.85 + .15 * sin(U.time * 11) * sin(U.time * 7.3)));
  draw(G.quad, 6);
  gl.enable(gl.DEPTH_TEST);
  if (!mir) {
    u = use(P.floor, U); bindT(0, F.ref.tex, u.uRef); gl.uniform2f(u.uRes, W, H); gl.uniform3fv(u.uRip, rip);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); draw(G.quad, 6); gl.disable(gl.BLEND);
  }
  if (T > 3.6 && T < B + 5.5) {
    u = use(P.paper, U, mir); bindT(0, ltex, u.uTex);
    gl.uniform1f(u.uShow, ss(3.8, 6.4, T) * 1.4); gl.uniform1f(u.uGone, clamp((T - 11.7) / 2.2)); gl.uniform1f(u.uFlap, ss(8.5, 10.1, T));
    gl.uniform1f(u.uSeal, ss(7, 8.3, T) * (1 - ss(8.9, 10, T)));
    if (T < 14) for (const p of [0, 1, 2]) { gl.uniform1i(u.uPart, p); draw(G.quad, 6); }
    if (T > 6.4) { gl.uniform1i(u.uPart, 3); draw(G.sheet, G.sheetN); }
    if (T < 9.6) { gl.uniform1i(u.uPart, 4); draw(G.quad, 6); }
  }
  if (T > B + 2) {
    use(P.plant, U, mir); draw(G.plant, G.plantN);
    const sh = ss(B + 7, B + 10.5, T); if (sh > 0) { u = use(P.bloom, U, mir); gl.uniform1f(u.uShow, sh); draw(G.bloom, G.bloomN); }
  }
  gl.enable(gl.BLEND); gl.depthMask(false);
  gl.blendFunc(gl.ONE, gl.ONE); u = use(P.pts, U, mir); gl.uniform1f(u.uPx, (mir ? .5 : 1) * H / .63 * 1.0);
  gl.bindVertexArray(G.pts); gl.drawArrays(gl.POINTS, 0, mir ? N >> 1 : N);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); u = use(P.petal, U, mir); gl.uniform1f(u.uFocus, U.d);
  gl.bindVertexArray(G.petal); gl.drawElementsInstanced(gl.TRIANGLES, G.petalN, gl.UNSIGNED_INT, 0, NP);
  gl.depthMask(true); gl.disable(gl.BLEND);
}
function frame(T, time) {
  resize(); letter(T); petals(time, T);
  const asp = W / H, bar = asp > 1 ? clamp((1 - asp / 2.39) / 2, 0, .13) : .055, vis = (1 - 2 * bar) * (codeOn ? .62 : 1), tf = tan(.305), c = cam(T);
  lens += ((codeOn ? .3 : 0) - lens) * .06;
  let d = max(c[4] / (2 * tf * vis), c[3] / (2 * tf * asp));
  const free = T < B ? .25 : 1, sh = calm ? 0 : .006;
  const yaw = c[5] + drag.x * free + sh * sin(time * .9) * 2, pit = clamp(c[6] + drag.y * free + sh * sin(time * 1.3), -.02, 1.2);
  const ctr = [c[0], c[1], c[2]], eye = V.add(ctr, [d * sin(yaw) * cos(pit), d * sin(pit), d * cos(yaw) * cos(pit)]); eye[1] = max(eye[1], .12);
  const f = 1 / tf, n = .1, fa = 80, pr = new Float32Array([f / asp, 0, 0, 0, 0, f, 0, 0, 0, -lens, (fa + n) / (n - fa), -1, 0, 0, 2 * fa * n / (n - fa), 0]);
  const U = { T, time, vp: mmul(pr, look(eye, ctr)), eye, eyeM: eye, d, grow: ss(B + 2.5, B + 10, T), open: clamp((T - B - 9.5) / 9), sc: [.5, .5 + lens / 2] };
  U.eyeM = [eye[0], -eye[1], eye[2]];
  gl.bindFramebuffer(gl.FRAMEBUFFER, F.ref.fb); gl.viewport(0, 0, F.ref.w, F.ref.h); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); scene(U, 1);
  gl.bindFramebuffer(gl.FRAMEBUFFER, F.main.mfb || F.main.fb); gl.viewport(0, 0, W, H); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); scene(U, 0);
  if (F.main.mfb) { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, F.main.mfb); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, F.main.fb); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST); }
  gl.disable(gl.DEPTH_TEST);
  let u = use(P.down, U), src = F.main;
  F.bl.forEach((t, i) => { gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb); gl.viewport(0, 0, t.w, t.h); bindT(0, src.tex, u.uTex); gl.uniform2f(u.uD, 1 / src.w, 1 / src.h); gl.uniform1f(u.uFirst, i ? 0 : 1); draw(G.quad, 6); src = t; });
  u = use(P.up, U); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
  for (let i = 3; i >= 0; i--) { const s = F.bl[i + 1], t = F.bl[i]; gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb); gl.viewport(0, 0, t.w, t.h); bindT(0, s.tex, u.uTex); gl.uniform2f(u.uD, 1 / s.w, 1 / s.h); draw(G.quad, 6); }
  gl.disable(gl.BLEND);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H);
  u = use(P.comp, U); bindT(0, F.main.tex, u.uTex); bindT(1, F.bl[0].tex, u.uBl); bindT(2, F.bl[3].tex, u.uBw); gl.uniform2f(u.uRes, W, H);
  gl.uniform1f(u.uBar, codeOn ? 0 : bar); gl.uniform1f(u.uFade, ss(-2.5, 0, time - t00) * fade); gl.uniform1f(u.uFlash, calm ? 0 : .35 * exp(-Math.abs(T - 8.6) * 5)); draw(G.quad, 6);
  $('#end').style.opacity = codeOn ? 0 : ss(END - 3, END - .5, T);
  if (codeOn && pre.offsetHeight) pre.style.transform = `translateY(${-(time * 26 % max(1, pre.offsetHeight - 200))}px)`;
}
let t00 = 2.5, fade = 1;

/* ── score: synthesised, no samples ── */
let ac, master, wet, muted = false, beat = -1, tick = 0, cues = {};
const mtof = m => 440 * 2 ** ((m - 69) / 12);
function audio() {
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC || ac) { ac && ac.resume(); return; }
  ac = new AC(); master = ac.createGain(); master.gain.value = muted ? 0 : .8;
  const comp = ac.createDynamicsCompressor(); master.connect(comp); comp.connect(ac.destination);
  const len = ac.sampleRate * 4, ir = ac.createBuffer(2, len, ac.sampleRate);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (random() * 2 - 1) * (1 - i / len) ** 3.2; }
  wet = ac.createConvolver(); wet.buffer = ir; const g = ac.createGain(); g.gain.value = .55; wet.connect(g); g.connect(master);
}
function note(m, v, len, type = 'sine', at = .005, delay = 0) {
  if (!ac) return; const t = ac.currentTime + delay, g = ac.createGain();
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + at); g.gain.exponentialRampToValueAtTime(.0001, t + len);
  for (const [r, a] of type === 'pad' ? [[1, .5], [1.004, .5], [.5, .45]] : [[1, 1], [2, .32], [3.01, .1]]) {
    const o = ac.createOscillator(), h = ac.createGain(); o.type = type === 'pad' ? 'triangle' : 'sine'; o.frequency.value = mtof(m) * r; h.gain.value = a; o.connect(h); h.connect(g); o.start(t); o.stop(t + len + .1);
  }
  g.connect(master); g.connect(wet);
}
function noise(v, len, f0, f1, q = .8) {
  if (!ac) return; const t = ac.currentTime, n = ac.sampleRate * len | 0, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = random() * 2 - 1;
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + len);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + len * .35); g.gain.exponentialRampToValueAtTime(.0001, t + len); s.connect(f); f.connect(g); g.connect(master); g.connect(wet); s.start();
}
const CH = [[50, 57, 65, 69, 72], [46, 53, 62, 65, 69], [41, 53, 60, 64, 69], [48, 55, 62, 64, 67]], BEAT = .8;
function score(T) {
  if (!ac || ac.state !== 'running') return;
  const b = floor(T / BEAT);
  if (b !== beat) {
    beat = b; const bar = floor(b / 8), c = CH[bar % 4], s = b % 8, big = T > B + 9;
    if (s === 0) { [0, 1, 2, 3].forEach(i => note(c[i], (big ? .075 : .042), 8.4, 'pad', 2.2)); if (big) note(c[0] - 12, .16, 6, 'sine', .4); }
    if (T > 4) { const seq = [1, 2, 4, 3, 2, 4, 3, 2], v = big ? .13 : .07; if (big || s % 2 === 0) note(c[seq[s]] + 12, v, 3.2); if (big && (s === 0 || s === 3 || s === 5)) note(c[[4, 0, 0, 3, 0, 2][s]] + 24, .08, 4, 'sine', .005, .02); }
  }
  while (tick < typed.length && typed[tick].t <= T) { if (typed[tick].ch !== ' ') noise(.09 + random() * .04, .035, 2300 + random() * 900, 1500, 2); tick++; }
  const cue = (n, t, f) => { if (T >= t && T < t + .5 && !cues[n]) { cues[n] = 1; f(); } };
  cue('in', .2, () => noise(.05, 5, 300, 1400)); cue('crack', 8.3, () => { note(38, .4, 2.5); noise(.2, .12, 3000, 900); }); cue('rise', 9.9, () => noise(.05, 2.2, 700, 2600));
  cue('burn', B, () => noise(.12, 6, 260, 1800, .5)); cue('whirl', B + 4, () => noise(.08, 6, 1500, 300, .7)); cue('open', B + 9.6, () => { note(26, .4, 6, 'sine', .3); noise(.05, 4, 500, 5000); });
}

/* ── run ── */
const pre = $('#code pre'); let T = 0, time = 0, last = 0, playing = false, slow = 0, cnt = 0;
function loop(now) {
  requestAnimationFrame(loop);
  const raw = (now - last) / 1000; last = now; const dt = min(raw, .05); time += dt; if (playing) { T += dt; score(T); }
  drag.x += (drag.tx - drag.x) * .08; drag.y += (drag.ty - drag.y) * .08;
  if (raw < .2) { slow += raw; if (++cnt === 45) { if (slow / 45 > .027 && scale > .5) scale *= .82; slow = cnt = 0; } }   // keep it smooth on weak GPUs
  frame(T, time);
}
function start() { audio(); $('#intro').classList.add('gone'); $('#ui').classList.add('on'); T = 0; beat = -1; tick = 0; cues = {}; drag.tx = drag.ty = 0; playing = true; }
$('#intro').onclick = start; $('#br').onclick = start;
$('#bs').onclick = e => { muted = !muted; e.target.textContent = muted ? 'unmute' : 'mute'; if (ac) master.gain.setTargetAtTime(muted ? 0 : .8, ac.currentTime, .1); };
$('#bc').onclick = async () => { codeOn = !codeOn; $('#code').classList.toggle('on', codeOn); if (!pre.textContent) try { pre.textContent = await (await fetch('rose.js')).text(); } catch (e) { } };
document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : ac.resume(); });
cv.addEventListener('webglcontextlost', () => location.reload());
document.fonts.load('40px Letter').finally(() => { letter(0, true); if (!hp.has('still')) requestAnimationFrame(t => { last = t; loop(t); }); window.rose = { frame, B, END, ready: true }; });
