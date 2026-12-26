import * as T from './vendor/three.module.min.js';
import { TX, pxText, canvas, tex, hash, pxEll, cells } from './px.js';
import { box, cyl, grp, mat, neon, glow, chamfer, screen, V, pt } from './core.js';
export const BLUE = '#2f7bff',
  GOLD = '#ffa514',
  CY = '#37d6ff',
  PK = '#ff3f86',
  GR = '#2bdc78';
// Tracked bot. Its wheels sit at local y=0.
export function bot(p, kind = 0) {
  const g = grp(p);
  const C = kind ? '#d92a6c' : '#1c9fd0',
    D = kind ? '#6e1440' : '#0d4b70',
    N = kind ? PK : CY;
  const M = mat(C, { r: 0.42, m: 0.25, map: TX.steel }),
    Dk = mat('#232a44', { r: 0.5, m: 0.5 }),
    Md = mat(D, { r: 0.5, m: 0.3 }),
    Lt = mat('#aab4d6', { r: 0.4, m: 0.5 });
  const base = grp(g);
  for (const s of [-1, 1]) {
    box(base, 0.42, 0.5, 1.25, Dk, s * (kind ? 0.62 : 0.52), 0.27, 0, 0.12);
    for (const z of [-0.38, 0, 0.38]) {
      const w = cyl(base, 0.15, 0.15, 0.46, 8, Lt, s * (kind ? 0.62 : 0.52), 0.24, z);
      w.rotation.z = Math.PI / 2;
    }
  }
  box(base, kind ? 1.0 : 0.8, 0.24, 0.9, Md, 0, 0.42, 0, 0.05);
  const tor = grp(g, 0, 0.52, 0);
  if (kind) {
    cyl(tor, 0.24, 0.34, 0.5, 8, Dk, 0, 0.22, 0);
    box(tor, 1.5, 1.35, 0.95, M, 0, 1.05, 0, 0.14);
    box(tor, 1.62, 0.24, 1.02, Md, 0, 1.62, 0, 0.06);
  } else {
    box(tor, 1.22, 0.92, 0.9, M, 0, 0.52, 0, 0.16);
    box(tor, 1.3, 0.18, 0.96, Md, 0, 0.86, 0, 0.05);
  }
  const cy = kind ? 1.0 : 0.5;
  const chest = screen(
    tor,
    kind ? 1.06 : 0.92,
    kind ? 0.5 : 0.4,
    kind ? 58 : 50,
    kind ? 26 : 21,
    (c, w, h, s, on) => {
      c.fillStyle = '#05060f';
      c.fillRect(0, 0, w, h);
      c.fillStyle = N;
      c.globalAlpha = 0.5;
      c.fillRect(0, 0, w, 1);
      c.fillRect(0, h - 1, w, 1);
      c.fillRect(0, 0, 1, h);
      c.fillRect(w - 1, 0, 1, h);
      c.globalAlpha = 1;
      if (s) pxText(c, s, w / 2, Math.round(h / 2 - 3), 1, on ? GR : N, 'c');
      else
        for (let j = 0; j < 8; j++) {
          c.fillStyle = on ? GR : N;
          c.fillRect(6 + j * 5, 7, 3, 7);
        }
    },
    { z: 0.481 - (kind ? 0 : 0.026), y: cy },
  );
  chest.set('', 0);
  const nk = grp(tor, 0, kind ? 1.78 : 1.0, 0);
  cyl(nk, 0.13, 0.17, 0.32, 8, Dk, 0, 0.08, 0);
  const hd = grp(nk, 0, kind ? 0.68 : 0.56, 0);
  const hw = kind ? 1.36 : 1.22,
    hh = kind ? 1.02 : 0.92;
  box(hd, hw, hh, 0.86, M, 0, 0, 0, 0.14);
  box(hd, hw * 0.86, hh * 0.8, 0.12, Dk, 0, 0, 0.42, 0.04);
  box(hd, hw * 0.66, hh * 0.6, 0.3, Md, 0, 0, -0.5, 0.08);
  const face = screen(
    hd,
    hw * 0.76,
    hh * 0.68,
    40,
    28,
    (c, w, h, ex, lx, ly, bl) => {
      c.fillStyle = '#04050e';
      c.fillRect(0, 0, w, h);
      c.fillStyle = 'rgba(255,255,255,.05)';
      for (let y = 0; y < h; y += 2) c.fillRect(0, y, w, 1);
      if (ex === 'off') return;
      const E = kind ? '#ff8fb8' : '#8fefff';
      c.fillStyle = E;
      const R = (x, y, a, b) => c.fillRect(Math.round(x), Math.round(y), a, b);
      const cx = [11, 29];
      cx.forEach((x, i) => {
        const s = i ? 1 : -1;
        if (bl) {
          R(x - 3, 12, 7, 2);
          return;
        }
        if (ex === 'happy') {
          R(x - 3, 11, 2, 3);
          R(x - 1, 9, 3, 2);
          R(x + 2, 11, 2, 3);
          return;
        }
        if (ex === 'dead') {
          for (let k = -3; k <= 3; k++) {
            R(x + k, 11 + k, 1, 1);
            R(x + k + 1, 11 + k, 1, 1);
            R(x + k, 11 - k, 1, 1);
            R(x + k + 1, 11 - k, 1, 1);
          }
          return;
        }
        const big = ex === 'wow' ? 1 : 0;
        R(x - 3 - big, 7 - big, 7 + 2 * big, 9 + 2 * big);
        c.fillStyle = '#04050e';
        R(x - 1 + lx * 2, 10 + ly * 2, 3, 4);
        c.fillStyle = '#fff';
        R(x - 1 + lx * 2, 10 + ly * 2, 1, 1);
        c.fillStyle = E;
        if (ex === 'smug' || ex === 'evil') {
          c.fillStyle = '#04050e';
          R(x - 4, 6, 9, ex === 'evil' ? 4 : 3);
          c.fillStyle = E;
          if (ex === 'evil')
            for (let k = 0; k < 7; k++)
              R(x - 3 + k, s > 0 ? 8 - Math.floor(k / 3) + 0 : 6 + Math.floor(k / 3), 1, 1);
        }
      });
      c.fillStyle = E;
      if (ex === 'wow') {
        R(17, 20, 6, 5);
        c.fillStyle = '#04050e';
        R(19, 21, 2, 3);
      } else if (ex === 'smug' || ex === 'evil') {
        R(14, 21, 10, 2);
        R(24, 19, 2, 2);
        R(26, 18, 1, 2);
      } else if (ex === 'happy') {
        R(14, 20, 2, 2);
        R(16, 22, 8, 2);
        R(24, 20, 2, 2);
      } else if (ex === 'sad' || ex === 'dead') {
        R(14, 23, 2, 2);
        R(16, 21, 8, 2);
        R(24, 23, 2, 2);
      } else R(15, 21, 10, 2);
    },
    { z: 0.485, k: 1.7 },
  );
  const lamp = pt(hd, kind ? 0xff3f86 : 0x37d6ff, kind ? 5 : 4, 0, 0, 1.1, 5);
  let extra;
  if (!kind) {
    const a = cyl(hd, 0.03, 0.03, 0.5, 5, Dk, 0.32, 0.66, 0);
    extra = box(hd, 0.16, 0.16, 0.16, neon(CY, 2.2), 0.32, 0.95, 0, 0.03);
    g.antenna = extra;
  } else {
    const h = grp(hd, 0, hh / 2, 0);
    box(h, 0.8, 0.11, 0.65, Md, 0, 0.03, 0, 0.03);
    for (const x of [-0.26, 0.26]) {
      cyl(h, 0.045, 0.065, 0.28, 6, Lt, x, 0.2, 0);
      box(h, 0.14, 0.13, 0.14, neon(PK), x, 0.37, 0, 0.03);
    }
    g.antenna = h;
    box(tor, 0.5, 0.16, 0.08, neon(PK, 1.1), 0, 1.62, 0.53, 0.03);
  }
  const arms = [-1, 1].map((s) => {
    const sh = grp(tor, s * (kind ? 0.86 : 0.72), kind ? 1.45 : 0.72, 0);
    box(sh, 0.34, 0.36, 0.4, Md, s * 0.05, 0, 0, 0.08);
    const ul = kind ? 0.62 : 0.42;
    box(sh, 0.2, ul, 0.22, Lt, s * 0.08, -ul / 2 - 0.08, 0, 0.05);
    const el = grp(sh, s * 0.08, -ul - 0.1, 0);
    box(el, 0.26, 0.24, 0.26, Dk, 0, 0, 0, 0.06);
    const fl = kind ? 0.6 : 0.42;
    box(el, 0.24, fl, 0.26, M, 0, -fl / 2 - 0.06, 0, 0.05);
    const h = grp(el, 0, -fl - 0.14, 0);
    box(h, 0.3, 0.12, 0.3, Dk, 0, 0, 0, 0.03);
    for (const q of [-1, 1]) box(h, 0.08, 0.24, 0.2, Lt, q * 0.1, -0.15, 0, 0.02);
    return { sh, el, h };
  });
  g.pose = (o = {}) => {
    const { aL = [0, 0, 0], aR = [0, 0, 0], hy = 0, hx = 0, hz = 0, lean = 0, ty = 0, sq = 0 } = o;
    [aL, aR].forEach((a, i) => {
      const s = i ? 1 : -1;
      arms[i].sh.rotation.set(-a[0], 0, s * a[1]);
      arms[i].el.rotation.x = -a[2];
    });
    hd.rotation.set(hx, hy, hz);
    tor.rotation.set(lean, ty, 0);
    g.scale.set(1 + sq * 0.5, 1 - sq, 1 + sq * 0.5);
  };
  g.face = (ex, lx = 0, ly = 0, bl = 0) => {
    face.set(ex, Math.round(lx), Math.round(ly), bl ? 1 : 0);
    const off = ex === 'off';
    lamp.intensity = off ? 0 : kind ? 5 : 4;
    face.bright(off ? 0.6 : 1.7);
    if (extra) extra.material = off ? mat('#16324a') : neon(CY, 2.2);
  };
  g.chest = chest;
  g.arms = arms;
  g.hd = hd;
  g.display = face;
  g.tor = tor;
  g.lamp = lamp;
  g.kind = kind;
  g.top = kind ? 3.6 : 2.5;
  g.face('ok');
  g.pose();
  return g;
}
export const blink = (t, s = 0) => {
  const p = (t * 1.0 + s * 0.37) % 2.3;
  return p < 0.09 ? 1 : 0;
};
// ---------- price panel: gold frame, dark glass
export function panel(p, w, h, cw, ch, draw, { col = GOLD, k = 1.0, fr = 0.05 } = {}) {
  const g = grp(p);
  const s = screen(
    g,
    w,
    h,
    cw,
    ch,
    (c, a, b, ...r) => {
      c.fillStyle = '#070813';
      c.fillRect(0, 0, a, b);
      draw(c, a, b, ...r);
    },
    { k, z: 0.012 },
  );
  const F = neon(col, 1.05);
  const bk = new T.Mesh(new T.PlaneGeometry(w, h), mat('#0a0c1c'));
  bk.rotation.y = Math.PI;
  bk.position.z = -0.03;
  g.add(bk);
  g.bars = [
    box(g, w + fr * 2, fr, 0.09, F, 0, h / 2 + fr / 2, 0, 0),
    box(g, w + fr * 2, fr, 0.09, F, 0, -h / 2 - fr / 2, 0, 0),
    box(g, fr, h, 0.09, F, -w / 2 - fr / 2, 0, 0, 0),
    box(g, fr, h, 0.09, F, w / 2 + fr / 2, 0, 0, 0),
  ];
  g.halo = glow(g, col, Math.max(w, h) * 1.9, 0, 0, -0.2, 0.2);
  g.s = s;
  g.set = (...a) => s.set(...a);
  return g;
}
// voxel numerals, one cube per font pixel; explode() is a closed formula
export function voxText(p, str, u, m, seed = 1) {
  const { o, w } = cells(str);
  const g = grp(p);
  const I = new T.InstancedMesh(chamfer(u * 0.97, u * 0.97, u * 1.7, u * 0.1, 14), m, o.length);
  I.castShadow = I.receiveShadow = true;
  I.frustumCulled = false;
  g.add(I);
  const M4 = new T.Matrix4(),
    q = new T.Quaternion(),
    e = new T.Euler(),
    P = V(),
    Sx = V(1, 1, 1);
  g.w = w * u;
  g.h = 7 * u;
  g.rest = () => {
    o.forEach(([x, y], i) => {
      M4.makeTranslation((x + 0.5 - w / 2) * u, (y + 0.5) * u, 0);
      I.setMatrixAt(i, M4);
    });
    I.instanceMatrix.needsUpdate = true;
  };
  g.rest();
  g.explode = (t, floor, pow = 6, gr = 16) => {
    if (t <= 0) return g.rest();
    o.forEach(([x, y], i) => {
      const h = (k) => hash(i * 1.7 + k * 13.1 + seed * 77);
      const x0 = (x + 0.5 - w / 2) * u,
        y0 = (y + 0.5) * u,
        vx = (x0 * 1.1 * pow) / 6 + (h(1) - 0.5) * pow * 0.9,
        vz = (h(2) - 0.25) * pow * 0.9,
        vy = (h(3) * 1.1 + 0.1) * pow;
      const f = floor + u * 0.5;
      const tf = (vy + Math.sqrt(Math.max(0, vy * vy + 2 * gr * (y0 - f)))) / gr;
      let X, Y, Z, a;
      if (t < tf) {
        X = x0 + vx * t;
        Z = vz * t;
        Y = y0 + vy * t - (gr * t * t) / 2;
        a = t;
      } else {
        const vb = (gr * tf - vy) * 0.32,
          tb = (2 * vb) / gr,
          s = Math.min(t - tf, tb),
          k = 1 - Math.exp(-(t - tf) * 4);
        X = x0 + vx * (tf + 0.16 * k);
        Z = vz * (tf + 0.16 * k);
        Y = f + vb * s - (gr * s * s) / 2;
        a = tf + s * 0.5;
      }
      e.set((h(4) - 0.5) * 9 * a, (h(5) - 0.5) * 9 * a, (h(6) - 0.5) * 9 * a);
      q.setFromEuler(e);
      P.set(X, Y, Z);
      M4.compose(P, q, Sx);
      I.setMatrixAt(i, M4);
    });
    I.instanceMatrix.needsUpdate = true;
  };
  g.I = I;
  return g;
}
// ---------- coins
const coinT = tex(
  canvas(20, 20, (g) => {
    g.fillStyle = '#ffb21e';
    g.fillRect(0, 0, 20, 20);
    pxEll(g, 10, 10, 9, 9, 0, '#ffcf4a');
    pxEll(g, 10, 10, 7, 7, 0, '#e8940f');
    pxEll(g, 10, 10, 6, 6, 0, '#ffc22e');
    pxText(g, '$', 7, 7, 1, '#8a4a06');
  }),
);
const coinS = new T.MeshStandardMaterial({
    color: '#ff9d1a',
    roughness: 0.42,
    metalness: 0.25,
    flatShading: true,
    emissive: '#7a3200',
    emissiveIntensity: 0.35,
  }),
  coinF = new T.MeshStandardMaterial({
    map: coinT,
    roughness: 0.42,
    metalness: 0.2,
    emissive: '#6a2c00',
    emissiveIntensity: 0.35,
  });
const coinG = (() => {
  const g = new T.CylinderGeometry(0.24, 0.24, 0.09, 12);
  return g;
})();
const coinM = [coinS, coinF, coinF];
export function coins(p, n) {
  const I = new T.InstancedMesh(coinG, coinM, n);
  I.castShadow = I.receiveShadow = true;
  I.frustumCulled = false;
  p.add(I);
  const cc = new T.Color();
  for (let i = 0; i < n; i++) I.setColorAt(i, cc.setScalar(i % 2 ? 0.72 : 1).multiplyScalar(0.9 + 0.2 * hash(i)));
  const m = new T.Matrix4(),
    q = new T.Quaternion(),
    e = new T.Euler(),
    s = V(1, 1, 1),
    v = V();
  I.at = (i, x, y, z, rx = 0, ry = 0, rz = 0, k = 1) => {
    e.set(rx, ry, rz);
    q.setFromEuler(e);
    s.setScalar(k);
    v.set(x, y, z);
    m.compose(v, q, s);
    I.setMatrixAt(i, m);
    I.instanceMatrix.needsUpdate = true;
  };
  for (let i = 0; i < n; i++) I.at(i, 0, -99, 0);
  return I;
}
