import * as T from './vendor/three.module.min.js';
import { TX, canvas, tex, hash } from './px.js';
export const lerp = (a, b, k) => a + (b - a) * k,
  cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)),
  pr = (t, a, b) => cl((t - a) / (b - a)),
  io = (x) => x * x * (3 - 2 * x),
  out3 = (x) => 1 - (1 - x) ** 3,
  in3 = (x) => x ** 3,
  out5 = (x) => 1 - (1 - x) ** 5,
  back = (x, s = 1.7) => 1 + (s + 1) * (x - 1) ** 3 + s * (x - 1) ** 2,
  V = (x, y, z) => new T.Vector3(x, y, z);
export const imp = (t, t0, d = 0.35, f = 34) => {
  const u = t - t0;
  return u < 0 || u > d ? 0 : Math.sin(u * f) * (1 - u / d) ** 2;
};
// materials and shapes
const DEN = 10; // texture pixels per unit
export function boxUV(g, d = DEN, sz = 32) {
  if (g.index) g = g.toNonIndexed();
  g.computeVertexNormals();
  const p = g.attributes.position,
    n = p.count,
    uv = new Float32Array(n * 2),
    a = V(),
    b = V(),
    c = V(),
    e = V(),
    f = V();
  for (let i = 0; i < n; i += 3) {
    a.fromBufferAttribute(p, i);
    b.fromBufferAttribute(p, i + 1);
    c.fromBufferAttribute(p, i + 2);
    e.subVectors(b, a);
    f.subVectors(c, a).crossVectors(e, f);
    const x = Math.abs(f.x),
      y = Math.abs(f.y),
      z = Math.abs(f.z);
    [a, b, c].forEach((q, k) => {
      let U, Vv;
      if (x >= y && x >= z) {
        U = q.z;
        Vv = q.y;
      } else if (y >= z) {
        U = q.x;
        Vv = q.z;
      } else {
        U = q.x;
        Vv = q.y;
      }
      uv[(i + k) * 2] = (U * d) / sz;
      uv[(i + k) * 2 + 1] = (Vv * d) / sz;
    });
  }
  g.setAttribute('uv', new T.BufferAttribute(uv, 2));
  return g;
}
const GC = new Map();
export function chamfer(w, h, d, c = 0.05, den = DEN) {
  const key = [w, h, d, c, den].join();
  if (GC.has(key)) return GC.get(key);
  let g;
  if (c <= 0) g = new T.BoxGeometry(w, h, d);
  else {
    const s = new T.Shape(),
      x = w / 2 - c,
      y = h / 2 - c;
    s.moveTo(-x, -y - c);
    s.lineTo(x, -y - c);
    s.lineTo(x + c, -y);
    s.lineTo(x + c, y);
    s.lineTo(x, y + c);
    s.lineTo(-x, y + c);
    s.lineTo(-x - c, y);
    s.lineTo(-x - c, -y);
    s.closePath();
    g = new T.ExtrudeGeometry(s, {
      depth: Math.max(0.001, d - 2 * c),
      bevelEnabled: true,
      bevelThickness: c,
      bevelSize: c,
      bevelOffset: -c,
      bevelSegments: 1,
      steps: 1,
      curveSegments: 1,
    });
    g.translate(0, 0, -Math.max(0.001, d - 2 * c) / 2);
  }
  g = boxUV(g, den);
  GC.set(key, g);
  return g;
}
const MC = new Map();
export function mat(col, o = {}) {
  const key = col + JSON.stringify({ ...o, map: o.map?.uuid });
  if (MC.has(key)) return MC.get(key);
  const m = new T.MeshStandardMaterial({
    color: col,
    roughness: o.r ?? 0.75,
    metalness: o.m ?? 0,
    flatShading: true,
    map: o.map === undefined ? TX.grain : o.map,
    emissive: o.e ?? 0x000000,
    emissiveIntensity: o.ei ?? 1,
    transparent: !!o.op,
    opacity: o.op ?? 1,
    side: o.ds ? T.DoubleSide : T.FrontSide,
  });
  MC.set(key, m);
  return m;
}
export const neon = (col, k = 2) => {
  const key = 'N' + col + '|' + k;
  if (MC.has(key)) return MC.get(key);
  const m = new T.MeshBasicMaterial({ color: new T.Color(col).multiplyScalar(k) });
  MC.set(key, m);
  return m;
};
export const box = (p, w, h, d, m, x = 0, y = 0, z = 0, c = 0.05, den) => {
  const o = new T.Mesh(chamfer(w, h, d, c, den), m);
  o.position.set(x, y, z);
  o.castShadow = o.receiveShadow = !m.isMeshBasicMaterial && !m.transparent;
  p.add(o);
  return o;
};
export const cyl = (p, r0, r1, h, n, m, x = 0, y = 0, z = 0) => {
  const o = new T.Mesh(boxUV(new T.CylinderGeometry(r0, r1, h, n)), m);
  o.position.set(x, y, z);
  o.castShadow = o.receiveShadow = !m.isMeshBasicMaterial && !m.transparent;
  p.add(o);
  return o;
};
export const grp = (p, x = 0, y = 0, z = 0) => {
  const g = new T.Group();
  g.position.set(x, y, z);
  p && p.add(g);
  return g;
};
export function glow(p, col, size, x = 0, y = 0, z = 0, k = 1, map = TX.glow) {
  const s = new T.Sprite(
    new T.SpriteMaterial({
      map,
      color: new T.Color(col).multiplyScalar(k),
      blending: T.AdditiveBlending,
      depthWrite: false,
      transparent: true,
    }),
  );
  s.scale.set(size, size, 1);
  s.position.set(x, y, z);
  s.userData.c = new T.Color(col);
  p.add(s);
  return s;
}
export const setGlow = (s, k) => {
  s.material.color.copy(s.userData.c).multiplyScalar(Math.max(0, k));
  s.visible = k > 0.003;
};
export function star(p, x, y, z) {
  const s = glow(p, 0xffffff, 1, x, y, z, 1, TX.star);
  s.at = (t, t0, size = 2, col = 0xffffff, d = 0.5) => {
    const u = (t - t0) / d;
    s.visible = u > 0 && u < 1;
    if (!s.visible) return;
    const k = u < 0.25 ? back(u / 0.25) : 1 - in3((u - 0.25) / 0.75);
    s.userData.c.set(col);
    setGlow(s, 2.6 * k);
    s.scale.set(size * (0.5 + k * 0.5), size * (0.5 + k * 0.5), 1);
    s.material.rotation = 0.35 + u * 1.1;
  };
  s.visible = false;
  return s;
}
export function rays(p, size, z, colA, colB, n = 18) {
  const m = new T.ShaderMaterial({
    uniforms: {
      a: { value: new T.Color(colA) },
      b: { value: new T.Color(colB) },
      r: { value: 0 },
      k: { value: 1 },
      gold: { value: 0 },
      gc: { value: new T.Color(0.62, 0.27, 0.03) },
    },
    vertexShader:
      'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `
  varying vec2 v;
  uniform vec3 a,b,gc;
  uniform float r,k,gold;
  void main(){
    vec2 p=v-.5;
    float d=length(p)*2., an=atan(p.y,p.x);
    float w=min(.16,.006/(d+.03));
    float s=smoothstep(.5-w*2.,.5+w*2.,abs(fract((an+r)*${(n / 6.28318).toFixed(5)}
    )-.5)*2.);
    float f=pow(max(0.,1.-d),1.35);
    vec3 c=mix(b,a,s)*(f*.62+.22*exp(-d*d*16.));
    c=c*pow(1.-gold,1.6)*.9+mix(vec3(.02,.012,.05),gc,s)*(f*.95+.3*exp(-d*d*14.))*gold;
    gl_FragColor=vec4(c*k,1.);
  }
`,
    depthWrite: false,
  });
  const o = new T.Mesh(new T.PlaneGeometry(size, size), m);
  o.position.z = z;
  o.renderOrder = -5;
  p.add(o);
  o.u = m.uniforms;
  return o;
}
export function beam(p, r0, r1, h, col, k = 0.5) {
  const g = new T.CylinderGeometry(r0, r1, h, 40, 1, true);
  const m = new T.ShaderMaterial({
    uniforms: { c: { value: new T.Color(col) }, k: { value: k } },
    vertexShader:
      'varying vec2 v; varying float f; void main(){ v=uv; vec3 n=normalize(normalMatrix*normal); vec4 q=modelViewMatrix*vec4(position,1.); f=abs(dot(n,normalize(-q.xyz))); gl_Position=projectionMatrix*q; }',
    fragmentShader:
      'varying vec2 v; varying float f; uniform vec3 c; uniform float k; void main(){ gl_FragColor=vec4(c*k*pow(max(f,0.),1.6)*(.12+.88*v.y*v.y),1.); }',
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    side: T.DoubleSide,
  });
  const o = new T.Mesh(g, m);
  p.add(o);
  o.u = m.uniforms;
  return o;
}
export function dust(p, n, sx, sy, sz, col = 0x9fc4ff, seed = 1) {
  const g = new T.BufferGeometry(),
    a = new Float32Array(n * 3),
    b = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    a[i * 3] = hash(i + seed) * sx;
    a[i * 3 + 1] = hash(i * 2.3 + seed + 9) * sy;
    a[i * 3 + 2] = (hash(i * 3.7 + seed + 4) - 0.5) * sz;
    b[i] = hash(i * 5.1 + seed);
  }
  g.setAttribute('position', new T.BufferAttribute(a, 3));
  g.setAttribute('s', new T.BufferAttribute(b, 1));
  const m = new T.ShaderMaterial({
    uniforms: { t: { value: 0 }, c: { value: new T.Color(col) }, b: { value: V(sx, sy, sz) }, z: { value: 1 } },
    vertexShader:
      'attribute float s; uniform float t,z; uniform vec3 b; varying float o; void main(){ vec3 p=position; p.x=mod(p.x+t*(s-.5)*.5,b.x)-b.x*.5; p.y=mod(p.y+t*(.08+s*.2),b.y)-b.y*.5; o=.35+.65*fract(s*17.); vec4 q=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*q; gl_PointSize=z*clamp((18.+26.*fract(s*31.))/-q.z*1.6,2.2,14.); }',
    fragmentShader:
      'uniform vec3 c; varying float o; void main(){ float r=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(c*o*max(0.,1.-r)*.9,1.); }',
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
  });
  const o = new T.Points(g, m);
  o.frustumCulled = false;
  p.add(o);
  o.u = m.uniforms;
  return o;
}
export function spot(p, col, I, x, y, z, tx, ty, tz, ang = 0.6, pen = 0.6, shadow = 1024) {
  const l = new T.SpotLight(col, I, 0, ang, pen, 1.6);
  l.position.set(x, y, z);
  l.target.position.set(tx, ty, tz);
  p.add(l, l.target);
  if (shadow) {
    l.castShadow = true;
    l.shadow.mapSize.set(shadow, shadow);
    l.shadow.bias = -0.0006;
    l.shadow.normalBias = 0.03;
    l.shadow.radius = 3;
    l.shadow.camera.near = 0.5;
    l.shadow.camera.far = 90;
  }
  return l;
}
export const pt = (p, col, I, x, y, z, d = 14) => {
  const l = new T.PointLight(col, I, d, 1.7);
  l.position.set(x, y, z);
  p.add(l);
  return l;
};
// low-resolution screen or sign, redrawn only when its state changes
export function screen(p, w, h, cw, ch, draw, { k = 1.6, x = 0, y = 0, z = 0, ds } = {}) {
  const c = canvas(cw, ch),
    tx = tex(c);
  const m = new T.MeshBasicMaterial({
    map: tx,
    color: new T.Color(k, k, k),
    side: ds ? T.DoubleSide : T.FrontSide,
  });
  const o = new T.Mesh(new T.PlaneGeometry(w, h), m);
  o.position.set(x, y, z);
  p.add(o);
  let key;
  o.set = (...a) => {
    const q = JSON.stringify(a);
    if (q === key) return;
    key = q;
    o.userData.state = a;
    const g = c.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = 1;
    draw(g, cw, ch, ...a);
    tx.needsUpdate = true;
  };
  o.bright = (v) => m.color.setScalar(v);
  return o;
}
export const money = (v, c = 2) =>
  '$' + v.toLocaleString('en-US', { minimumFractionDigits: c, maximumFractionDigits: c });
export function look(cam, p, q, fov = 36, roll = 0) {
  cam.position.copy(p);
  cam.fov = fov;
  cam.up.set(Math.sin(roll), Math.cos(roll), 0);
  cam.lookAt(q);
  cam.updateProjectionMatrix();
}

// A set lives in a scene. Keep scenery separate from the moving subject.
export function scene(sky = 0x3355cc, strength = 0.5, fog = 0, near = 10, far = 36) {
  const s = new T.Scene();
  if (fog) s.fog = new T.Fog(fog, near, far);
  s.add(new T.HemisphereLight(sky, 0x05060f, strength));
  return s;
}
export function camera(cam, p, q, t, fov = 36, roll = 0, shake = 0) {
  const hand = V(Math.sin(t * 1.3) * 0.05, Math.sin(t * 1.7 + 1) * 0.04, 0);
  const j = V(Math.sin(t * 71) * shake, Math.cos(t * 63) * shake, 0);
  look(cam, p.clone().add(hand).add(j), q.clone().add(j), fov, roll);
  cam.updateMatrixWorld();
}
export function hop(t, start, duration, a, b, height) {
  const u = pr(t, start, start + duration),
    p = a.clone().lerp(b, u);
  p.y += 4 * height * u * (1 - u);
  return p;
}
// Mount a sign in front of the camera, in design pixels. Positive tilt is in radians.
export function pin(obj, cam, x, y, width, units, depth = 3, tilt = 0, roll = 0) {
  const scale = (2 * depth * Math.tan((cam.fov * Math.PI) / 360)) / 1920;
  obj.position.set((x - 540) * scale, (960 - y) * scale, -depth).applyMatrix4(cam.matrixWorld);
  obj.quaternion.copy(cam.quaternion);
  obj.rotateY(tilt);
  obj.rotateZ(roll);
  obj.scale.setScalar((scale * width) / units);
}
