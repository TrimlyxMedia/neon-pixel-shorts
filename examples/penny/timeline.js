// The only clock. Frame numbers for drawing, seconds at the audio boundary.
// Loading this plain script in either Node or a page gives the same data.
globalThis.TIMELINE = (() => {
  const fps = 30,
    seconds = (f) => f / fps,
    end = 412;
  const offer = 10 ** 6,
    last = 30;
  // Work in whole cents. Each entry is a single day's amount.
  const cents = (day) => 2 ** (day - 1);
  const first = Array.from({ length: last }, (_, i) => i + 1).find((day) => cents(day) > 100 * offer);
  // Cut frame, name, incoming cut, musical beats, bass root, energy.
  const rows = [
    [0, 'choice', null, 3, 38, 2],
    [48, 'take', ['x', 0.13], 3, 38, 1],
    [93, 'laugh', null, 3, 41, 1],
    [136, 'steps', ['zoom', 0.38], 3, 38, 2],
    [176, 'climb', ['y', -0.14], 3, 41, 2],
    [214, 'watch', null, 3, 43, 2],
    [250, 'tower', ['xy', 0.12], 3, 45, 3],
    [284, 'pass', null, 4, 46, 3],
    [328, 'payout', ['roll', 0.32], 4, 48, 3],
    [370, 'refund', null, 4, 38, 0],
  ];
  const shots = rows.map(([start, name, cut, beats, root, energy], i) => {
    const stop = rows[i + 1]?.[0] ?? end;
    return { start, stop, name, cut, bpm: (beats * 60 * fps) / (stop - start), root, energy };
  });
  const at = Object.fromEntries(shots.map((s) => [s.name, s.start]));
  const score = shots.map((s) => [seconds(s.start), s.bpm, s.root, s.energy]);
  const beats = shots.map((s) => [seconds(s.start), s.name]);
  const days = [];
  // A run stops early enough to leave its last value on screen.
  function run(start, n, spacing) {
    for (let j = 0; j < n; j++) {
      const day = days.length + 1,
        frame = start + j * spacing;
      days.push({ day, frame, cents: cents(day) });
      beats.push([seconds(frame), 'day ' + day]);
    }
  }
  run(at.take, 1, 0);
  run(at.laugh, 3, 14);
  run(at.steps, 6, 5);
  run(at.climb, 7, 5);
  run(at.watch, 3, 8);
  run(at.tower, 7, 5);
  run(at.pass, 1, 0);
  run(at.payout, 2, 11);
  if (days.length !== last || days[first - 1].frame !== at.pass) throw Error('Check the day sequence');
  const fx = {
    glint: 17,
    pick: at.take + 14,
    ha: at.laugh + 6,
    deny: at.refund + 21,
    final: days.at(-1).frame,
    cross: days[first - 1].frame,
    drop: 5,
    pulse: 7,
    glintLife: 14,
    act: 10,
    shake: 9,
    edge: 13,
    whip: 3,
    flash: 4,
  };
  const caps = [
    [at.choice, 'PICK ONE.', 'ONE'],
    [at.take, "I'LL TAKE"],
    [fx.pick, 'THE MILLION!', 'MILLION!'],
    [at.laugh, 'A PENNY?', 'PENNY?'],
    [at.laugh + 21, 'HA HA HA!'],
    [at.steps, 'DOUBLE IT.', 'DOUBLE'],
    [at.steps + 21, 'EVERY DAY.', 'DAY.'],
    [at.climb, 'DOUBLE AGAIN.', 'AGAIN.'],
    [at.climb + 19, 'AND AGAIN.'],
    [at.watch, 'WAIT.'],
    [days[19].frame, 'ALREADY?'],
    [at.tower, 'STILL BELOW'],
    [at.tower + 16, 'A MILLION.', 'MILLION.'],
    [fx.cross, 'FIRST DAY', 'FIRST'],
    [fx.cross + 19, 'OVER A MILLION!', 'MILLION!'],
    [at.payout, 'ONE MORE...'],
    [fx.final, 'THE PENNY WINS!', 'PENNY'],
    [at.refund, 'CAN I SWITCH?'],
    [fx.deny, 'NO REFUNDS.', 'NO'],
  ].map(([frame, text, gold]) => ({
    frame,
    words: text.split(' '),
    gold: text.split(' ').map((w) => w === gold),
  }));
  const cues = [],
    uses = {};
  function hit(frame, file, gain, rate = 1, options = {}) {
    const count = uses[file] ?? 0;
    uses[file] = count + 1;
    cues.push([seconds(frame), file, gain, { rate, again: count > 0, ...options }]);
  }
  hit(at.choice, 'coin', -5, 1.13, { max: 0.52 });
  hit(fx.glint, 'sparkle', -8);
  for (const shot of shots)
    if (shot.cut) hit(shot.start - fx.whip, 'whoosh', -9, 0.85 + (shot.start / end) * 0.55);
  hit(fx.pick, 'button', 0);
  hit(fx.pick, 'lock', -3);
  hit(fx.ha, 'chatter', -5, 1.3);
  hit(at.watch, 'buzz', -9, 0.85);
  for (const { frame, day } of days) {
    hit(frame, 'tick', -11 + day / 8, 0.76 + day * 0.031);
    if ([1, 4, 10, 17, 20, 27, first, last].includes(day))
      hit(frame, 'thump', day >= first ? -1 : -5, 1.36 - day * 0.019);
    if ([10, 20, first, last].includes(day)) hit(frame, 'coin', -6, 0.72 + day * 0.023, { max: 0.45 });
  }
  hit(at.climb, 'pour', -11, 1.3);
  hit(at.tower, 'pour', -9, 1.08);
  hit(fx.cross, 'wobble', -4, 1.04);
  hit(fx.final, 'win', -3);
  hit(at.refund, 'chatter', -6, 1.55, { max: 0.56 });
  hit(fx.deny, 'power-down', -3, 1.16);
  for (const key of ['glint', 'pick', 'ha', 'deny']) beats.push([seconds(fx[key]), key]);
  return {
    title: 'One penny, doubled every day',
    fps,
    dur: seconds(end),
    offer,
    last,
    first,
    shots,
    days,
    fx,
    caps,
    beats,
    cues,
    score,
    music: { file: 'out/music.wav', under: 4, fade: 0.32 },
  };
})();
