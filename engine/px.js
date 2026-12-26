// our own 7-row pixel letters + low-resolution canvas textures. No font file, no picture file.
import * as T from './vendor/three.module.min.js';

const F = {
  A: '..###../.##.##./##...##/##...##/#######/##...##/##...##',
  B: '######./##...##/##...##/######./##...##/##...##/######.',
  C: '..####./.##..##/##...../##...../##...../.##..##/..####.',
  D: '#####../##..##./##...##/##...##/##...##/##..##./#####..',
  E: '#######/##...../##...../######./##...../##...../#######',
  F: '#######/##...../##...../######./##...../##...../##.....',
  'G': '..#####/.##..../##...../##..###/##...##/.##..##/..#####',
  H: '##...##/##...##/##...##/#######/##...##/##...##/##...##',
  I: '######/..##../..##../..##../..##../..##../######',
  J: '.....##/.....##/.....##/.....##/.....##/##...##/.#####.',
  K: '##...##/##..##./##.##../####.../#####../##.###./##..###',
  L: '##...../##...../##...../##...../##...../##...../#######',
  M: '##...##/###.###/#######/##.#.##/##.#.##/##...##/##...##',
  N: '##...##/###..##/####.##/#######/##.####/##..###/##...##',
  O: '.#####./##...##/##...##/##...##/##...##/##...##/.#####.',
  P: '######./##...##/##...##/##...##/######./##...../##.....',
  Q: '.#####./##...##/##...##/##...##/##.####/##..##./.###.##',
  R: '######./##...##/##...##/##..###/#####../##.###./##..###',
  S: '.#####./##...##/##...../.#####./.....##/##...##/.#####.',
  T: '######/..##../..##../..##../..##../..##../..##..',
  U: '##...##/##...##/##...##/##...##/##...##/##...##/.#####.',
  V: '##...##/##...##/##...##/###.###/.#####./..###../...#...',
  W: '##...##/##...##/##.#.##/#######/#######/###.###/##...##',
  X: '##...##/###.###/.#####./..###../.#####./###.###/##...##',
  Y: '##..##/##..##/##..##/.####./..##../..##../..##..',
  Z: '#######/....###/...###./..###../.###.../###..../#######',
  0: '.#####./##..###/##.####/#######/####.##/###..##/.#####.',
  1: '..##../.###../..##../..##../..##../..##../######',
  2: '.#####./##...##/....###/..####./.####../###..../#######',
  3: '.######/....##./...##../..####./.....##/##...##/.#####.',
  4: '...###./..####./.##.##./##..##./#######/....##./....##.',
  5: '######./##...../######./.....##/.....##/##...##/.#####.',
  6: '..####./.##..../##...../######./##...##/##...##/.#####.',
  7: '#######/##...##/....##./...##../..##.../..##.../..##...',
  8: '.#####./##...##/##...##/.#####./##...##/##...##/.#####.',
  9: '.#####./##...##/##...##/.######/.....##/....##./.####..',
  '$': '...#.../.######/##.#.../.#####./...#.##/######./...#...',
  ',': '.../.../.../.../.##/.##/##.',
  '.': '../../../../../##/##',
  "'": '.##/.##/##./.../.../.../...',
  '!': '.##/.##/.##/.##/.../.##/.##',
  '?': '.#####./##...##/....###/...###./...##../......./...##..',
  ':': '../##/##/../##/##/..',
  '%': '##...##/##..##./...##../..##.../.##..##/##...##/.......',
  '+': '....../..##../..##../######/..##../..##../......',
  '-': '....../....../....../######/....../....../......',
  '×': '......./##...##/.##.##./..###../.##.##./##...##/.......',
  '=': '....../....../######/....../######/....../......',
  '/': '....../....##/...##./..##../.##.../##..../......',
  ' ': '...../...../...../...../...../...../.....',
  '✓': '......./.....##/....##./##.##../####.../.##..../.......',
};
export const GL = {};
for (const k in F) GL[k] = F[k].split('/');
export const pxW = (s, k = 1) => {
  let w = 0;
  for (const c of String(s).toUpperCase()) w += ((GL[c] || GL['?'])[0].length + 1) * k;
  return w - k;
};
export function pxText(g, s, x, y, k, col, al = 'l') {
  s = String(s).toUpperCase();
  const w = pxW(s, k);
  if (al === 'c') x = Math.round(x - w / 2);
  else if (al === 'r') x = x - w;
  g.fillStyle = col;
  for (const c of String(s).toUpperCase()) {
    const G = GL[c] || GL['?'];
    for (let r = 0; r < 7; r++) {
      const row = G[r];
      let a = -1;
      for (let i = 0; i <= row.length; i++) {
        if (row[i] === '#') {
          if (a < 0) a = i;
        } else if (a >= 0) {
          g.fillRect(x + a * k, y + r * k, (i - a) * k, k);
          a = -1;
        }
      }
    }
    x += (G[0].length + 1) * k;
  }
  return w;
}
export const cells = (s) => {
  const o = [];
  let x = 0;
  for (const c of String(s).toUpperCase()) {
    const G = GL[c] || GL['?'];
    for (let r = 0; r < 7; r++) for (let i = 0; i < G[r].length; i++) if (G[r][i] === '#') o.push([x + i, 6 - r]);
    x += G[0].length + 1;
  }
  return { o, w: x - 1 };
};
export const hash = (n) => {
  const x = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return x - Math.floor(x);
};
export function canvas(w, h, fn) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.imageSmoothingEnabled = false;
  fn && fn(g, w, h);
  return c;
}
export function tex(c, { rep, smooth, lin } = {}) {
  const t = new T.CanvasTexture(c);
  t.colorSpace = lin ? T.NoColorSpace : T.SRGBColorSpace;
  t.magFilter = smooth ? T.LinearFilter : T.NearestFilter;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.anisotropy = 8;
  if (rep) {
    t.wrapS = t.wrapT = T.RepeatWrapping;
  }
  return t;
}
export function pxEll(g, cx, cy, rx, ry, rot, col) {
  g.fillStyle = col;
  const m = Math.ceil(Math.max(rx, ry)),
    c = Math.cos(rot),
    s = Math.sin(rot);
  for (let y = -m; y <= m; y++)
    for (let x = -m; x <= m; x++) {
      const a = x * c + y * s,
        b = -x * s + y * c;
      if ((a / rx) ** 2 + (b / ry) ** 2 <= 1) g.fillRect(Math.round(cx + x), Math.round(cy + y), 1, 1);
    }
}
export const TX = {};
const noisy = (w, h, fn) =>
  tex(
    canvas(w, h, (g) => {
      const d = g.createImageData(w, h);
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const v = fn(x, y, hash(x * 3.1 + y * 57.7));
          const i = (y * w + x) * 4;
          const a = Array.isArray(v) ? v : [v, v, v];
          d.data[i] = a[0] * 255;
          d.data[i + 1] = a[1] * 255;
          d.data[i + 2] = a[2] * 255;
          d.data[i + 3] = 255;
        }
      g.putImageData(d, 0, 0);
    }),
    { rep: 1 },
  );
TX.grain = noisy(32, 32, (x, y, h) => 0.84 + 0.16 * h);
TX.wood = noisy(64, 64, (x, y, h) => {
  const p = Math.floor(y / 16),
    o = (p * 23) % 64,
    edge = y % 16 === 0 || (x + o) % 64 === 0;
  return edge ? 0.35 : 0.68 + 0.2 * hash(Math.floor((x + o) / 7) + p * 31 + Math.floor(y / 2) * 7) + 0.12 * h;
});
TX.panel = noisy(32, 32, (x, y, h) => {
  const e = x % 32 < 1 || y % 32 < 1;
  return e ? 0.45 : x % 32 < 2 || y % 32 < 2 ? 1 : 0.78 + 0.1 * h;
});
TX.brick = noisy(32, 32, (x, y, h) => {
  const r = Math.floor(y / 8),
    e = y % 8 === 0 || (x + (r % 2) * 8) % 16 === 0;
  return e ? 0.4 : 0.72 + 0.22 * hash(r * 7 + Math.floor((x + (r % 2) * 8) / 16)) + 0.06 * h;
});
TX.stack = noisy(16, 16, (x, y, h) => {
  const r = y % 4;
  return r === 0 ? 0.45 : r === 3 ? 1 : 0.8 + 0.1 * h;
});
TX.steel = noisy(32, 32, (x, y, h) => {
  const e = y % 16 === 0;
  const riv = x % 16 === 3 && y % 16 === 4;
  return riv ? 1 : e ? 0.5 : 0.8 + 0.12 * hash(y + 100) + 0.05 * h;
});
export function radial(p = 2) {
  return tex(
    canvas(128, 128, (g) => {
      const d = g.createImageData(128, 128);
      for (let y = 0; y < 128; y++)
        for (let x = 0; x < 128; x++) {
          const r = Math.hypot(x - 63.5, y - 63.5) / 63.5,
            v = Math.max(0, 1 - r) ** p,
            i = (y * 128 + x) * 4;
          d.data[i] = d.data[i + 1] = d.data[i + 2] = 255 * v;
          d.data[i + 3] = 255;
        }
      g.putImageData(d, 0, 0);
    }),
    { smooth: 1, lin: 1 },
  );
}
TX.glow = radial(2.4);
TX.star = tex(
  canvas(256, 256, (g) => {
    const d = g.createImageData(256, 256);
    for (let y = 0; y < 256; y++)
      for (let x = 0; x < 256; x++) {
        const u = (x - 127.5) / 127.5,
          v = (y - 127.5) / 127.5,
          r = Math.hypot(u, v);
        const s = Math.max(0, 1 - r);
        let k =
          Math.exp(-r * r * 26) * 0.9 + Math.exp(-Math.abs(u) * 42) * s * s + Math.exp(-Math.abs(v) * 42) * s * s;
        const i = (y * 256 + x) * 4;
        d.data[i] = d.data[i + 1] = d.data[i + 2] = 255 * Math.min(1, k);
        d.data[i + 3] = 255;
      }
    g.putImageData(d, 0, 0);
  }),
  { smooth: 1, lin: 1 },
);
