// Set construction. Only the moving parts need handles.
import * as T from '../../engine/vendor/three.module.min.js';
import { TX, pxText, pxW, hash } from '../../engine/px.js';
import {
  box,
  cyl,
  grp,
  mat,
  neon,
  glow,
  screen,
  rays,
  beam,
  dust,
  spot,
  pt,
  star,
  scene,
  money,
} from '../../engine/core.js';
import { bot, panel, voxText, coins, CY, GOLD, PK, GR } from '../../engine/props.js';
const steel = mat('#354276', { map: TX.steel, r: 0.42, m: 0.35 });
const dark = mat('#151733', { map: TX.panel, r: 0.44, m: 0.24 });
const brass = mat('#ff9d18', { map: TX.stack, r: 0.42, m: 0.28, e: '#722702', ei: 0.55 });
const copper = mat('#ef742a', { r: 0.45, m: 0.22, e: '#873008', ei: 0.52 });
const white = '#fff6df';
const label = (g, s, x, y, k, c) => pxText(g, s, x, y, k, c, 'c');

// The two choices and the moving counter use real glass planes with metal edges.
function signs(sc) {
  const offer = panel(sc, 4, 0.8, 120, 24, (g, w, h, v, locked) => {
    g.fillStyle = locked ? '#103b2a' : '#201408';
    g.fillRect(2, 2, w - 4, h - 4);
    label(g, money(v, 0) + (locked ? ' ✓' : ' NOW'), w / 2, 9, 1, locked ? GR : '#ffcf52');
  });
  const penny = panel(
    sc,
    4,
    1.4,
    120,
    42,
    (g, w, h) => {
      g.fillStyle = '#0c2645';
      g.fillRect(2, 2, w - 4, 21);
      label(g, '1 PENNY', w / 2, 5, 2, white);
      label(g, 'DOUBLED DAILY', w / 2, 29, 1, CY);
    },
    { col: CY },
  );
  penny.set();
  const counter = panel(
    sc,
    4,
    1.29,
    244,
    79,
    (g, w, h, day, cents, final, win) => {
      g.fillStyle = win ? '#103421' : '#122143';
      g.fillRect(3, 3, w - 6, 26);
      label(g, (final ? 'THE AMOUNT ON ' : '') + 'DAY ' + day, w / 2, 9, final ? 1.5 : 2, win ? '#56ffa6' : CY);
      const amount = money(cents / 100);
      const k = Math.min(4, Math.floor((w - 10) / pxW(amount)));
      label(g, amount, w / 2, Math.round(51 - 3.5 * k), k, '#ffd35a');
      g.fillStyle = win ? GR : GOLD;
      g.fillRect(4, h - 5, Math.round(((w - 8) * day) / TIMELINE.last), 2);
    },
    { k: 1.12 },
  );
  const answer = panel(
    sc,
    3,
    1,
    80,
    27,
    (g, w, h, denied) => {
      label(g, denied ? 'DENIED' : 'SWAP?', w / 2, 7, denied ? 1.5 : 2, denied ? '#ff6b90' : white);
    },
    { col: PK, k: 1.15 },
  );
  return { offer, penny, counter, answer };
}

function makePenny(sc) {
  // A deep, reeded copper rim, a stepped field and a raised numeral.
  const coin = grp(sc);
  const disc = grp(coin);
  disc.rotation.x = Math.PI / 2;
  cyl(disc, 0.81, 0.81, 0.126, 24, copper);
  for (const side of [-1, 1]) {
    cyl(disc, 0.76, 0.76, 0.025, 24, brass, 0, side * 0.066);
    cyl(disc, 0.675, 0.675, 0.032, 24, copper, 0, side * 0.072);
  }
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI) / 12;
    const tooth = box(coin, 0.035, 0.07, 0.141, brass, 0.786 * Math.sin(a), 0.786 * Math.cos(a), 0, 0.008);
    tooth.rotation.z = -a;
    if (Math.abs(Math.sin(a)) > 0.68)
      box(
        coin,
        0.036,
        0.044,
        0.026,
        neon('#ffb534', 0.85),
        0.566 * Math.sin(a),
        0.566 * Math.cos(a),
        0.093,
        0,
      ).rotation.z = -a;
  }
  const one = voxText(coin, '1', 0.114, mat('#ffdf6b', { r: 0.38, m: 0.24, e: '#ffc046', ei: 0.72 }));
  one.position.set(0, -one.h / 2, 0.112);
  glow(coin, GOLD, 3.1, 0, 0, -0.16, 0.33);
  return coin;
}

function booth(sc) {
  // Recessed window, striped awning, side rails and a lever pad within the left claw's reach.
  box(sc, 24, 14, 0.2, mat('#21337d', { map: TX.brick }), 0, 3, -4.4, 0);
  box(sc, 22, 0.3, 16, dark, 0, -0.16, 0);
  const window = screen(
    sc,
    5.7,
    4.8,
    114,
    96,
    (g, w, h) => {
      g.fillStyle = '#080e30';
      g.fillRect(0, 0, w, h);
      for (let j = 0; j < 14; j++) {
        const x = j * 8,
          H = 15 + Math.floor(hash(j) * 62);
        g.fillStyle = j % 2 ? '#030725' : '#151747';
        g.fillRect(x, h - H, 9, H);
        for (let k = 0; k < H - 3; k += 4)
          for (let a = 1; a < 7; a += 2)
            if (hash(j * 17 + k * 3 + a) > 0.56) {
              g.fillStyle = hash(j + k + a) > 0.72 ? '#ffa54f' : '#3466dc';
              g.fillRect(x + a, h - H + k + 1, 1, 2);
            }
      }
    },
    { z: -4.22, y: 2.2, k: 0.75 },
  );
  window.set();
  for (const s of [-1, 1]) {
    box(sc, 0.2, 6, 0.2, steel, s * 1.93, 2, -1.15);
    box(sc, 0.045, 5, 0.035, neon(s < 0 ? CY : PK, 1.35), s * 1.93, 2.2, -1.025, 0);
    box(sc, 0.115, 5, 0.16, dark, s * 1.2, 2, -3.92);
  }
  const aw = grp(sc, 0, 4, -0.63);
  aw.rotation.x = 0.36;
  for (let j = 0; j < 10; j++) {
    const x = (j - 4.5) * 0.46,
      m = mat(j % 2 ? '#2941a0' : '#dc357c', { map: TX.steel });
    box(aw, 0.46, 0.11, 1.86, m, x, 0, 0, 0.022);
    box(aw, 0.46, 0.22, 0.13, m, x, -0.06, 0.89, 0.035);
    box(aw, 0.085, 0.08, 0.08, neon('#ffe1a6', 1.65), x, -0.17, 0.9, 0.018);
  }
  box(sc, 5, 1.47, 1.2, mat('#2b3267', { map: TX.wood }), 0, 0.015, 1.06);
  box(sc, 5.1, 0.18, 1.42, steel, 0, 0.84, 1.07);
  box(sc, 5, 0.043, 0.07, neon(CY, 1.2), 0, 0.72, 1.685, 0);
  for (let j = -8; j <= 8; j++)
    box(sc, 0.18, 0.05, 0.05, neon(j % 3 ? '#213983' : CY, 1), j * 0.29, 0.5, 1.67, 0.01);
  const pad = grp(sc, -0.84, 0.93, 1.17);
  cyl(pad, 0.33, 0.38, 0.11, 12, dark, 0, 0.055);
  cyl(pad, 0.31, 0.33, 0.05, 12, steel, 0, 0.13);
  const key = cyl(pad, 0.26, 0.28, 0.15, 12, neon(GOLD, 1.3), 0, 0.23);
  const lamp = pt(sc, 0xffa020, 2, -0.84, 1.74, 1.3, 2.8);
  const cone = beam(sc, 0.28, 2.25, 7, '#428cff', 0.107);
  cone.position.set(-0.41, 3.64, -0.48);
  cone.rotation.z = -0.18;
  pt(sc, 0xff277c, 18, 2.2, 3.5, -2.2, 8);
  return { key, lamp };
}
export function makeSet(place) {
  const sc = scene(0x456aff, 0.72);
  const d = dust(sc, 190, 9, 11, 8, 0xb1ceff);
  d.position.y = 2;
  const key = spot(sc, 0xffeed8, 144, -3.8, 7.4, 7, 0, 1.35, 0, 0.48, 0.7, 1024);
  const rim = pt(sc, 0x358bff, 30, 2.7, 3.8, -2.6, 10);
  // Keep the warm spill on the subjects but cut off the mirror path to the foreground floor.
  const aimedFill = () => {
    const light = spot(sc, 0xff9c2b, 7, -1, 1, 2.6, -1, 1.22, 1.6, 1.42, 0.09, 0);
    light.distance = 7;
    light.decay = 1.7;
    return light;
  };
  const fill = place === 'vault' ? aimedFill() : pt(sc, 0xff9c2b, 7, -1, 1, 2.6, 7);
  const set = {
    sc,
    d,
    key,
    rim,
    fill,
    signs: signs(sc),
    star: star(sc, 0, 0, 1),
    pile: coins(sc, 320),
    rain: coins(sc, 64),
  };
  if (place === 'shop') Object.assign(set, booth(sc), { passFill: aimedFill() });
  else {
    set.rays = rays(
      sc,
      40,
      -8,
      new T.Color(0.018, 0.077, 0.49),
      new T.Color(0.002, 0.009, 0.063),
      place === 'stairs' ? 22 : 18,
    );
    set.cone = beam(sc, 0.35, 2.5, 8, '#629fff', 0.085);
    set.cone.position.set(0, 4, -0.85);
  }
  if (place === 'shop' || place === 'vault') {
    set.bot = bot(sc);
    set.actor = grp(sc);
    set.actor.add(set.bot);
  }
  if (place === 'choice' || place === 'stairs') set.coin = makePenny(sc);
  if (place === 'stairs') {
    set.double = voxText(sc, '×2', 0.123, mat('#ffc136', { e: '#ff9815', ei: 0.72, r: 0.38, m: 0.17 }));
    set.columns = Array.from({ length: 7 }, () => {
      const base = grp(sc);
      box(base, 0.84, 6, 0.83, dark, 0, -3, 0, 0.045);
      box(base, 0.88, 0.07, 0.88, neon('#246dfe', 1.25), 0, -0.06, 0, 0.01);
      for (const x of [-0.32, 0.32]) box(base, 0.032, 5, 0.035, neon('#193d91', 1), x, -2.6, 0.42, 0);
      return base;
    });
  }
  if (place === 'vault') {
    const ring = grp(sc, 0, 1.62, -0.8);
    for (const [r, c] of [
      [2.05, GOLD],
      [2.28, '#bc4f24'],
    ]) {
      const m = new T.Mesh(new T.TorusGeometry(r, 0.045, 5, 32), neon(c, 1.15));
      ring.add(m);
    }
    for (let i = 0; i < 32; i++) {
      const a = (i * Math.PI) / 16;
      box(
        ring,
        0.122,
        0.122,
        0.122,
        neon(i % 3 ? '#ff9c30' : '#fff3c5', i % 3 ? 0.79 : 2.15),
        2.16 * Math.sin(a),
        2.16 * Math.cos(a),
        0,
        0.025,
      );
    }
    set.ring = ring;
    box(sc, 18, 0.22, 10, steel, 0, -0.12, 0);
  }
  return set;
}
