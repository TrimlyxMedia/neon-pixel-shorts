import * as T from './vendor/three.module.min.js';
import { canvas, pxW, pxText } from './px.js';
const W = 1080,
  H = 1920;
export const R = new T.WebGLRenderer({
  antialias: false,
  preserveDrawingBuffer: true,
  powerPreference: 'high-performance',
});
R.setPixelRatio(1);
R.setSize(W, H);
R.shadowMap.enabled = true;
R.shadowMap.type = T.PCFShadowMap;
R.toneMapping = T.NoToneMapping;
document.body.appendChild(R.domElement);
R.domElement.style.cssText = 'width:auto;height:100vh;display:block';
const rt = (w, h, o = {}) =>
  new T.WebGLRenderTarget(w, h, {
    type: T.HalfFloatType,
    minFilter: T.LinearFilter,
    magFilter: T.LinearFilter,
    ...o,
  });
const gl = R.getContext();
if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float'))
  throw Error('WebGL2 needs half-float colour buffers. Try --cpu.');
const supported = gl.getInternalformatParameter(gl.RENDERBUFFER, gl.RGBA16F, gl.SAMPLES);
// Keep highlight detail even when the browser cannot multisample this float format.
const A = rt(W, H, { samples: supported?.includes(4) ? 4 : 0 });
const LV = [4, 8, 16, 32, 64].map((d) => rt(Math.ceil(W / d), Math.ceil(H / d))),
  UP = [4, 8, 16, 32].map((d) => rt(Math.ceil(W / d), Math.ceil(H / d)));
const tri = new T.BufferGeometry();
tri.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
tri.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
const oc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1),
  qm = new T.Mesh(tri),
  qs = new T.Scene();
qm.frustumCulled = false;
qs.add(qm);
const vs = 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }';
const sh = (u, f) =>
  new T.ShaderMaterial({
    uniforms: u,
    vertexShader: vs,
    fragmentShader: 'precision highp float; varying vec2 v;\n' + f,
    depthTest: false,
    depthWrite: false,
  });
// Threshold the first reduction. Deeper levels spread its light over the room.
const down = sh(
  { t: { value: null }, p: { value: new T.Vector2() }, th: { value: 0 } },
  `
  uniform sampler2D t;
  uniform vec2 p;
  uniform float th;
  vec3 q(vec2 o){
    vec3 c=min(texture2D(t,v+o*p).rgb,vec3(14.));
    if(th>0.){
      float m=max(c.r,max(c.g,c.b));
      c*=smoothstep(th*.55,th*1.5,m);
    }
    return c;
  }
  void main(){
    gl_FragColor=vec4((q(vec2(-1.,-1.))+q(vec2(1.,-1.))+q(vec2(-1.,1.))+q(vec2(1.,1.)))*.18+q(vec2(0.))*.28,1.);
  }
`,
);
const up = sh(
  { t: { value: null }, b: { value: null }, p: { value: new T.Vector2() } },
  `
  uniform sampler2D t,b;
  uniform vec2 p;
  void main(){
    vec3 c=vec3(0.);
    for(int y=-1; y<=1; y++) for(int x=-1; x<=1; x++){
      float w=(x==0?2.:1.)*(y==0?2.:1.);
      c+=texture2D(t,v+vec2(float(x),float(y))*p).rgb*w;
    }
    gl_FragColor=vec4(c/16.*.92+texture2D(b,v).rgb,1.);
  }
`,
);
export const CAPH = 150,
  CAPY = 969;
const capC = canvas(1080, CAPH),
  capT = new T.CanvasTexture(capC);
capT.colorSpace = T.NoColorSpace;
capT.minFilter = capT.magFilter = T.LinearFilter;
capT.generateMipmaps = false;
capT.premultiplyAlpha = true;
const TIH = 420,
  tiC = canvas(1080, TIH),
  tiT = new T.CanvasTexture(tiC);
tiT.colorSpace = T.NoColorSpace;
tiT.minFilter = tiT.magFilter = T.LinearFilter;
tiT.generateMipmaps = false;
tiT.premultiplyAlpha = true;
export const L = {
  barrel: 0.16,
  ca: 0.0032,
  vig: 1,
  exp: 1,
  bloom: 0.27,
  flash: 0,
  flashC: new T.Color(1, 1, 1),
  fade: 1,
  tint: new T.Color(1, 1, 1),
  edge: new T.Color(0, 0, 0),
  smear: new T.Vector2(),
  zoom: 0,
  roll: 0,
  sat: 1.12,
};
// Sample chromatic offsets along the cut's motion. Apply the colour grade and
// edge falloff before compositing premultiplied title and caption pixels.
const fin = sh(
  {
    tS: { value: null },
    tB: { value: null },
    tC: { value: capT },
    tT: { value: tiT },
    asp: { value: 9 / 16 },
    barrel: { value: 0 },
    ca: { value: 0 },
    vig: { value: 1 },
    ex: { value: 1 },
    bloom: { value: 1 },
    flash: { value: 0 },
    flashC: { value: L.flashC },
    fade: { value: 1 },
    tint: { value: L.tint },
    edge: { value: L.edge },
    smear: { value: L.smear },
    zoom: { value: 0 },
    roll: { value: 0 },
    sat: { value: 1 },
    seed: { value: 0 },
    tiY: { value: 0 },
  },
  `
  uniform sampler2D tS,tB,tC,tT;
  uniform float asp,barrel,ca,vig,ex,bloom,flash,fade,zoom,roll,sat,seed,tiY;
  uniform vec3 flashC,tint,edge;
  uniform vec2 smear;
  vec2 cam(vec2 u,float f,float k){
    vec2 p=(u-.5)*vec2(asp,1.);
    float r=dot(p,p);
    p*=(1.+barrel*r)/(1.+barrel*.329)*k;
    float a=roll*f;
    p=mat2(cos(a),-sin(a),sin(a),cos(a))*p*(1.+zoom*f);
    return p/vec2(asp,1.)+.5+smear*f;
  }
  vec3 S(vec2 u){
    return texture2D(tS,clamp(u,vec2(.001),vec2(.999))).rgb+texture2D(tB,clamp(u,vec2(.001),vec2(.999))).rgb*bloom;
  }
  float h(vec2 p){
    return fract(sin(dot(p,vec2(12.9898,78.233))+seed)*43758.5453);
  }
  void main(){
    vec2 q=(v-.5)*vec2(asp,1.);
    float r=length(q);
    vec3 c=vec3(0.);
    float m=abs(zoom)+abs(roll)+length(smear);
    int n=m>.0005?19:1;
    float cc=ca*(.25+3.*r*r);
    for(int i=0; i<19; i++){
      if(i>=n) break;
      float f=n==1?0.:float(i)/18.-.5;
      c+=vec3(S(cam(v,f,1.+cc)).r,S(cam(v,f,1.)).g,S(cam(v,f,1.-cc)).b);
    }
    c/=float(n);
    c*=ex*tint;
    float vg=1.-vig*smoothstep(.16,.66,r)*.88;
    c*=vg;
    vec2 e=min(v,1.-v)*vec2(asp,1.);
    float ed=exp(-min(e.x,e.y)*24.);
    c+=edge*ed;
    c=mix(c,flashC,flash);
    float l=dot(c,vec3(.2126,.7152,.0722));
    c=max(vec3(0.),mix(vec3(l),c,sat));
    c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);
    c=pow(clamp(c,0.,1.),vec3(1./2.2));
    c+=(h(v*vec2(1080.,1920.))-.5)*.022;
    float y=(1.-v.y)*1920.;
    float ty=(y-tiY)/${TIH}.;
    if(ty>0.&&ty<1.){
      vec4 k=texture2D(tT,vec2(v.x,1.-ty));
      c=c*(1.-k.a)+k.rgb;
    }
    float cy=(y-${CAPY - CAPH / 2}.)/${CAPH}.;
    if(cy>0.&&cy<1.){
      vec4 k=texture2D(tC,vec2(v.x,1.-cy));
      c=c*(1.-k.a)+k.rgb;
    }
    gl_FragColor=vec4(c*fade,1.);
  }
`,
);
const pass = (m, to) => {
  qm.material = m;
  R.setRenderTarget(to);
  R.render(qs, oc);
};
export function frame(scene, cam, i) {
  R.setRenderTarget(A);
  R.setClearColor(0x000103, 1);
  R.clear();
  R.render(scene, cam);
  let src = A.texture,
    w = W,
    h = H;
  LV.forEach((l, k) => {
    down.uniforms.t.value = src;
    down.uniforms.p.value.set((k ? 1 : 1.6) / w, (k ? 1 : 1.6) / h);
    down.uniforms.th.value = k ? 0 : 1.05;
    pass(down, l);
    src = l.texture;
    w = l.width;
    h = l.height;
  });
  for (let k = 3; k >= 0; k--) {
    up.uniforms.t.value = k === 3 ? LV[4].texture : UP[k + 1].texture;
    const z = k === 3 ? LV[4] : UP[k + 1];
    up.uniforms.p.value.set(1 / z.width, 1 / z.height);
    up.uniforms.b.value = LV[k].texture;
    pass(up, UP[k]);
  }
  const u = fin.uniforms;
  u.tS.value = A.texture;
  u.tB.value = UP[0].texture;
  for (const k of ['barrel', 'ca', 'vig', 'bloom', 'flash', 'fade', 'zoom', 'roll', 'sat']) u[k].value = L[k];
  u.ex.value = L.exp;
  u.seed.value = (i * 0.7131) % 7;
  pass(fin, null);
}
// captions
let ck = '',
  tk = '';
const outline = (g, s, x, y, k, cols, o) => {
  const w = pxW(s, k);
  let X = Math.round(x - w / 2);
  g.save();
  for (const [a, b] of [
    [-1, -1],
    [0, -1],
    [1, -1],
    [-1, 0],
    [1, 0],
    [-1, 1],
    [0, 1],
    [1, 1],
    [0, 1.6],
    [1, 1.6],
    [-1, 1.6],
  ])
    pxText(g, s, X + a * o, y + b * o, k, '#010104');
  let xx = X;
  s.split(' ').forEach((w, i) => {
    pxText(g, w, xx, y, k, cols[i] || cols[0]);
    xx += pxW(w + ' ', k) + k;
  });
  g.restore();
};
export function caption(words, gold = [], u = 0) {
  const key = words
    ? words.join(' ') + '|' + gold + '|' + Math.max(0, Math.min(3, Math.floor(u * 30 + 0.01)))
    : '';
  if (key === ck) return;
  ck = key;
  const g = capC.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, 1080, CAPH);
  if (words) {
    const s = words.join(' ');
    let k = 5.25;
    while (pxW(s, k) > 626 && k > 2) k -= 0.25;
    const z = [0.86, 0.95, 1.03, 1][Math.max(0, Math.min(3, Math.floor(u * 30 + 0.01)))];
    g.translate(540, CAPH / 2);
    g.scale(z, z);
    outline(
      g,
      s,
      0,
      -3.5 * k,
      k,
      words.map((w, i) => (gold[i] ? '#ffd23f' : '#ffffff')),
      7,
    );
  }
  capT.needsUpdate = true;
}
export function title(lines, y = 430) {
  const key = lines ? JSON.stringify(lines) : '';
  fin.uniforms.tiY.value = y;
  if (key === tk) return;
  tk = key;
  const g = tiC.getContext('2d');
  g.clearRect(0, 0, 1080, TIH);
  if (lines)
    for (const [s, yy, k, c] of lines)
      outline(
        g,
        s,
        540,
        yy,
        k,
        s.split(' ').map(() => c),
        k,
      );
  tiT.needsUpdate = true;
}

// Pass the shot's incoming cut and the following one. A hard cut has no array.
export function lens(i, shots) {
  L.smear.set(0, 0);
  L.roll = L.zoom = L.flash = 0;
  L.fade = L.exp = 1;
  L.edge.setRGB(0, 0, 0);
  L.tint.setRGB(1, 1, 1);
  L.flashC.set(0xffffff);
  for (const { start, cut } of shots) {
    const f = i - start;
    if (!cut || f < -3 || f > 4) continue;
    const [mode, value] = cut;
    if (mode === 'flash') {
      if (f >= 0) {
        L.flash = [0.92, 0.6, 0.32, 0.14, 0.05][f];
        L.flashC.set(value);
      }
      continue;
    }
    const a = value * [0.25, 0.62, 1, 1, 0.6, 0.3, 0.1, 0][f + 3];
    if (mode === 'x') L.smear.x = a;
    if (mode === 'y') L.smear.y = a;
    if (mode === 'xy') L.smear.set(0.8 * a, 0.7 * a);
    if (mode === 'zoom') L.zoom = a;
    if (mode === 'roll') L.roll = a;
  }
  return L;
}
