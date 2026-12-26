// Seek to any frame. No simulation steps or state carried across cuts.
import * as T from '../../engine/vendor/three.module.min.js';
import { hash } from '../../engine/px.js';
import { V, cl, pr, io, back, lerp, imp, pin, camera, neon, setGlow } from '../../engine/core.js';
import { blink, GOLD, CY, GR, PK } from '../../engine/props.js';
import { makeSet } from './stage.js';

const { shots, fx, days, caps, first, last, offer, fps } = TIMELINE;
const cam = new T.PerspectiveCamera(36, 9 / 16, 0.1, 180);
const sets = new Map();
const lastAt = (items, i) => items.reduce((a, b) => (b.frame <= i ? b : a), null);
const decay = (i, n) => (i >= 0 && i < n ? (1 - i / n) ** 2 : 0);
const PI = Math.PI,
  sin = Math.sin;
const lens = typeof window === 'undefined' ? null : await import('../../engine/lens.js');

function shower(mesh, t, n, x, y, z, strength) {
  mesh.count = n;
  for (let j = 0; j < n; j++) {
    const a = j * 2.4,
      v = hash(j + 4) + 0.45,
      side = j % 2 ? 1 : -1;
    const u = t * strength;
    mesh.at(
      j,
      x + side * (0.25 + v * u * 3) + 0.27 * sin(a),
      y + u * (3 + hash(j + 6) * 6) - 9 * u * u,
      z + hash(j) * 1.12,
      u * 8 + j,
      a + u * 6,
      u * 7,
      0.45 + 0.71 * hash(j + 9),
    );
  }
}
function hook(s, t, i, u) {
  const pulse = decay(i - fx.glint, fx.edge);
  camera(cam, V(lerp(-0.74, 0.56, u), 0.3, lerp(11, 10, u)), V(0, 0.03, 0), t, 36, 0.02 * sin(t * 2));
  s.rays.u.r.value = t * 0.16;
  s.rays.u.gold.value = 0.41 * pulse;
  s.cone.u.k.value = 0.057 + 0.026 * sin(4 * t);
  const spin = io(pr(i, 0, fx.glint));
  s.coin.position.set(0, 0.87 + 0.055 * sin(t * 5), 0);
  s.coin.rotation.set(0.05 + 0.18 * sin(t * 2), -0.55 + 0.78 * spin + 0.21 * sin(t * 4), -0.22 + 0.35 * spin);
  s.coin.scale.setScalar(0.83 + pulse * 0.06);
  s.fill.intensity = 4 + 9 * pulse;
  s.star.position.set(0.54, 1.26, 0.36);
  s.star.at(t, fx.glint / fps, 1.8, 0xffdc88, fx.glintLife / fps);
  // Two wide banks of coins frame the choice without crossing the signs.
  for (let j = 0; j < 54; j++) {
    const side = j % 2 ? 1 : -1,
      row = Math.floor(j / 2);
    const a = 0.8 * t + j * 0.72;
    s.pile.at(
      j,
      side * (1.88 + sin(a) * 0.38),
      -3.8 + row * 0.098 + 0.31 * sin(a),
      -0.9 + Math.cos(a),
      a,
      0.4 * j,
      0.2 * a,
      1.1,
    );
  }
  s.pile.count = 54;
  shower(s.rain, Math.max(0, i - fx.glint) / fps, i < fx.glint ? 0 : 26, 0, 0.95, -1, 1.05);
  const { offer: now, penny } = s.signs;
  now.visible = penny.visible = true;
  now.set(offer, false);
  pin(now, cam, 540, 370 + 9 * sin(t * 3), 818 + pulse * 13, 4, 3, 0.045 * sin(t * 3), 0.023);
  pin(penny, cam, 540, 1273 + 7 * sin(t * 4), 812, 4, 3, -0.046 * sin(t * 3), -0.026);
  setGlow(now.halo, 0.1 + 0.23 * pulse);
  setGlow(penny.halo, 0.13 + 0.05 * sin(t * 4));
}

function shop(s, t, i, u, day, name, hit) {
  const taking = name === 'take',
    laugh = name === 'laugh',
    watch = name === 'watch',
    shock = name === 'pass',
    end = name === 'refund';
  const locked = i >= fx.pick,
    denied = i >= fx.deny;
  const pick = pr(i, fx.pick - fx.act, fx.pick) ** 2;
  const recoil = decay(i - fx.cross, fx.edge),
    fail = decay(i - fx.deny, fx.shake);
  const chuckle = laugh ? sin((i - fx.ha) * 0.54) : 0;
  const b = s.bot,
    face = taking
      ? locked
        ? 'smug'
        : 'ok'
      : laugh
        ? 'happy'
        : watch
          ? 'ok'
          : shock
            ? 'wow'
            : denied
              ? 'sad'
              : 'wow';
  s.actor.position.set(laugh ? -0.24 : shock ? -0.5 : watch ? -0.4 : 0, 0, 0);
  s.actor.rotation.y = laugh ? 0.28 : watch ? 0.32 : shock ? 0.22 : -0.08 + 0.08 * sin(t * 3);
  const lift = shock ? 1.86 * back(pr(i, fx.cross, fx.cross + fx.act)) : end && !denied ? 1.45 : 0;
  b.face(
    face,
    taking ? -1 : watch ? 1 : 0,
    laugh || watch || taking ? 1 : shock ? -1 : 0,
    shock ? 0 : blink(t, 1),
  );
  b.pose({
    hx: laugh
      ? 0.08 + 0.18 * chuckle
      : shock
        ? -0.23 + recoil * 0.18
        : denied
          ? 0.205
          : taking
            ? 0.14 * (1 - pick)
            : 0.04 * sin(t * 3),
    hy: laugh ? 0.23 : watch ? 0.09 : shock ? 0.16 : -0.1 + 0.08 * sin(t * 2),
    hz: laugh ? 0.12 * chuckle : shock ? -0.1 + 0.12 * recoil : end ? 0.14 * fail - 0.1 : 0.06 * sin(t * 3),
    aL: taking ? [2.55 - 1.005 * pick, 0.08, 0.22 * pick] : [0.33 + lift, 0.24 + lift * 0.27, 0.53],
    aR: laugh ? [1.48 + 0.18 * chuckle, 0.42, 0.16] : [0.24 + lift, 0.3 + lift * 0.31, 0.42],
    sq: laugh
      ? 0.042 * chuckle
      : shock
        ? -0.054 * imp(i, fx.cross, fx.edge, 0.6)
        : denied
          ? 0.013 * fail
          : 0.011 * sin(5 * t),
    lean: shock ? -0.12 * recoil : 0.022 * sin(4 * t),
  });
  b.lamp.position.y = laugh ? 0.04 : 0; // Keep the tilted head light above the counter.
  b.chest.set('', locked && !denied);
  s.key.position.y = locked ? 0.173 : 0.23;
  s.key.material = neon(denied ? PK : locked ? GR : GOLD, 1.25);
  s.lamp.color.set(denied ? PK : locked ? GR : GOLD);
  s.lamp.intensity = 1.4 + 6 * decay(i - fx.pick, fx.shake) + fail * 5;
  s.fill.visible = !shock;
  s.passFill.visible = shock;
  s.passFill.intensity = 11 + 9 * recoil;
  s.fill.intensity = watch ? 6 : 4;
  const n = day.day;
  // The right tray grows from one coin to a tower. A step is one doubling.
  s.pile.count = n;
  for (let j = 0; j < n; j++) {
    const newest = j === n - 1;
    s.pile.at(
      j,
      0.94 + 0.024 * sin(j * 3),
      0.976 + j * 0.091 + (newest ? 0.24 * hit : 0),
      1.13 + 0.02 * sin(j * 9),
      0,
      j * 2.4,
      0,
      1.01,
    );
  }
  s.star.position.set(taking ? -0.84 : 0.94, taking ? 1.32 : 1.1 + n * 0.091, 1.37);
  s.star.at(
    t,
    (taking ? fx.pick : day.frame) / fps,
    shock ? 2 : 1.1,
    taking ? 0x5dffba : 0xffce75,
    fx.glintLife / fps,
  );
  if (shock) shower(s.rain, (i - fx.cross) / fps, 44, 0.94, 2.52, -1.52, 1.17);
  // Keep the eyes in the clear band between the counter and the caption.
  const [x, y, z, tx, ty, fov, roll] = taking
    ? [-1.28 + u * 0.72, 2.66, 8.6 - u * 0.65, 0, 1.43, 36, -0.016]
    : laugh
      ? [1.18 - 0.72 * u, 2.09, 6.45 - 0.47 * u, 0.06, 1.34, 34, 0.045]
      : watch
        ? [1.68 - 0.69 * u, 3.45, 8.67 - 0.84 * u, 0.06, 1.47, 37, 0.01]
        : shock
          ? [-1.4 + 0.87 * u, 1.45, 9.65 - 1.23 * u, 0, 1.61, 35, -0.028]
          : [0.58 - 0.65 * u, 2.76, 8.62 - 0.57 * u, 0, 1.407, 34, 0.012];
  camera(cam, V(x, y, z), V(tx, ty, 0), t, fov, roll, 0.044 * (recoil + fail + decay(i - fx.pick, fx.shake)));
  const { offer: now, answer } = s.signs;
  if (taking) {
    now.visible = true;
    now.set(offer, locked);
    pin(now, cam, 540, 360, 791 + 29 * decay(i - fx.pick, fx.pulse), 4, 3, -0.045, -0.012);
    setGlow(now.halo, 0.15 + 0.24 * decay(i - fx.pick, fx.pulse));
  }
  if (end) {
    answer.visible = true;
    answer.set(denied);
    pin(answer, cam, 540, 1290, 505 + 55 * fail, 3, 2.9, 0.056 * sin(t * 2), denied ? 0.084 : -0.036);
    setGlow(answer.halo, 0.18 + 0.45 * fail);
  }
}

function stairs(s, t, i, u, day, name, hit) {
  const low = name === 'tower',
    wide = name === 'climb',
    n = day.day;
  // The camera follows the newest column. Earlier columns stay in the same world positions.
  const pitch = 0.92,
    step = 0.112,
    top = n * step,
    next = days[n].frame;
  const flight = pr(i, next - fx.drop, next),
    shift = io(flight);
  const cx = (n + shift) * pitch,
    cy = top + step * shift;
  let count = 0;
  s.columns.forEach((base, j) => {
    const d = n + j - 4,
      x = d * pitch,
      h = cl(d, 1, n);
    base.visible = d > 0 && d <= n;
    if (!base.visible) return;
    base.position.set(x, 0, 0);
    for (let k = 0; k < h; k++) {
      const fall = d === n ? -0.045 * imp(i, day.frame, fx.pulse, 0.8) : 0;
      s.pile.at(
        count++,
        x + 0.018 * sin(k * 2.4),
        step * (k + 0.5) + fall,
        0.019 * sin(k * 5),
        0,
        k * 2 + d,
        0,
        step / 0.09,
      );
    }
  });
  s.pile.count = count;
  const jump = sin(PI * flight);
  const size = 0.61 + 0.05 * hit;
  s.coin.position.set(cx, cy + 0.81 * size - 0.045 * imp(i, day.frame, fx.pulse, 0.8) + 0.41 * jump, 0.03);
  s.coin.rotation.set(-0.11 + 0.12 * sin(5 * t), -0.21 + sin(t * 4) * 0.4, 0.15 * sin(t * 5));
  s.coin.scale.setScalar(size);
  // Follow the front edge of the moving rim, opposite the flag of the 1.
  const a = PI / 12;
  s.coin.localToWorld(s.star.position.set(0.81 * Math.cos(a), 0.81 * sin(a), 0.09));
  s.star.at(t, day.frame / fps, 1, 0xffdb8e, fx.glintLife / fps);
  const target = V(cx - 0.49, cy - 0.08, 0);
  const p = low
    ? V(cx - 4 + u, cy - 2, 13.6 - u * 2)
    : wide
      ? V(cx + 3.5 - 1.5 * u, cy + 4.3, 12.4 - u * 1.6)
      : V(cx - 1.5 + 0.93 * u, cy + 2, 9.5 - u * 0.89);
  camera(cam, p, target, t, low ? 39 : 36, low ? -0.069 : wide ? 0.051 : -0.031, 0.024 * hit);
  s.key.position.set(cx - 3, cy + 8, 7);
  s.key.target.position.set(cx, cy, 0);
  s.rim.position.set(cx + 1, cy + 2, -4);
  s.fill.position.set(cx, cy + 1.5, 2.5);
  s.fill.intensity = 5 + hit * 3;
  s.rays.position.set(cx, cy + 1, -8);
  s.rays.u.r.value = t * 0.125;
  s.rays.u.gold.value = 0.018 * n;
  s.cone.position.set(cx, cy + 3, -0.76);
  s.d.position.set(cx, cy + 0.6, 0);
  pin(
    s.double,
    cam,
    540,
    492 + 12 * sin(t * 6),
    low ? 403 : 338 + 21 * hit,
    s.double.w,
    3.4,
    0.22 * sin(t * 5),
    0.035 * sin(t * 3),
  );
}

function jackpot(s, t, i, u, day, hit) {
  const elapsed = i - fx.final,
    win = elapsed >= 0;
  const b = s.bot;
  s.actor.position.set(0, 0, 0.02);
  b.pose({ aL: [2.44, 0.66, 0.51], aR: [2.36, 0.66, 0.51], hz: 0.12 * sin(9 * t), hx: -0.14, sq: hit * 0.05 });
  b.face(win ? 'dead' : 'wow');
  s.rays.u.r.value = t * 0.23;
  s.rays.u.gold.value = 0.54 + 0.22 * hit;
  s.ring.rotation.z = t * 0.62;
  s.fill.intensity = win ? 13 : 7;
  s.star.position.set(0.81, 2.71, 0.5);
  s.star.at(t, fx.final / fps, 2.5, 0xffd040, fx.glintLife / fps);
  camera(cam, V(-0.87 + u, 1.13 + u, 10.45 - u * 0.66), V(0, 1.27, 0), t, 36, 0.02 * sin(4 * t), 0.066 * hit);
  shower(s.rain, Math.max(0, elapsed) / fps, win ? 62 : 0, 0, 1.8, -1.43, 1.28);
  let k = 0;
  for (let j = -4; j <= 4; j++) {
    const h = 5 + Math.round(Math.abs(j) * 2.6) + (win ? 5 : 0);
    for (let r = 0; r < h; r++)
      s.pile.at(k++, j * 0.59 + 0.04 * sin(r * 3), 0.053 + r * 0.105, 0.94 + 0.09 * sin(j), 0, r * j + 1, 0, 1.17);
  }
  s.pile.count = k;
}

// This is also the entry point for projection tests.
export function pose(i) {
  const t = i / fps,
    shot = shots.find((q) => q.start <= i && i < q.stop),
    name = shot.name;
  const place = ['steps', 'climb', 'tower'].includes(name)
    ? 'stairs'
    : name === 'choice'
      ? 'choice'
      : name === 'payout'
        ? 'vault'
        : 'shop';
  if (!sets.has(place)) sets.set(place, makeSet(place));
  const s = sets.get(place),
    u = io(pr(i, shot.start, shot.stop)),
    day = lastAt(days, i);
  const hit = day ? decay(i - day.frame, fx.pulse) : 0;
  for (const sign of Object.values(s.signs)) sign.visible = false;
  s.rain.count = 0;
  s.d.u.t.value = t;
  if (place === 'choice') hook(s, t, i, u);
  if (place === 'shop') shop(s, t, i, u, day, name, hit);
  if (place === 'stairs') stairs(s, t, i, u, day, name, hit);
  if (place === 'vault') jackpot(s, t, i, u, day, hit);
  if (day) {
    const counter = s.signs.counter,
      final = name === 'payout' || name === 'refund',
      win = day.day >= first;
    const top = final || ['watch', 'pass'].includes(name);
    counter.visible = true;
    counter.set(day.day, day.cents, final, win);
    const dy = 7 * sin(t * 3);
    pin(
      counter,
      cam,
      540,
      top ? 390 + dy : 1266 + dy,
      804 + hit * 22,
      4,
      3.15,
      0.052 * sin(t * 2),
      0.018 * sin(t * 2.3),
    );
    if (top) counter.scale.y *= 0.87;
    for (const bar of counter.bars) bar.material = neon(win ? GR : GOLD, 1.08);
    setGlow(counter.halo, 0.105 + 0.13 * hit);
  }
  return { s, cam, cap: lastAt(caps, i), hit, day, name };
}

export function render(t, i) {
  const { s, cam, cap, hit, name } = pose(i);
  const L = lens.lens(i, shots);
  const hot = decay(i - fx.cross, fx.edge) + decay(i - fx.final, fx.edge);
  L.edge.setRGB(0.011 + hot * 0.27, 0.009 + hot * 0.105, 0.022);
  L.exp = name === 'payout' ? 0.89 : 1;
  L.bloom = 0.23 + 0.045 * hit;
  L.flash = 0.12 * (decay(i - fx.cross, fx.flash) + decay(i - fx.final, fx.flash));
  L.flashC.set('#ffd780');
  lens.caption(cap.words, cap.gold, (i - cap.frame) / fps);
  lens.frame(s.sc, cam, i);
}
