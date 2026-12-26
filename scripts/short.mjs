#!/usr/bin/env node
// short.mjs - one command for every step. MIT, Argonova (argonova.app).
const HELP = `node short.mjs COMMAND PROJECT [options]
  doctor [--ffmpeg PATH] [--chrome PATH] [--python PATH]   probe WebGL2 and check tools (paths saved to tools.json). --paths-only skips the probe
  new penny PROJECT      copy a working example into a new folder
  info PROJECT                          length, longest wait between two new things, sound list, mistakes
  preview PROJECT [--port N]            open the printed address in a browser (slider, no sound)
  still PROJECT 0,2.5,4                 full-size pictures           -> out/stills/
  sheet PROJECT [--every 0.5 [--from S --to S] | --at 0,2.5,4] [--width 240] [--cols 8]  small pictures -> out/sheet.jpg
  strip PROJECT 2.5 [--n 12] [--step 1] neighbouring frames of one movement -> out/strip_2.50.jpg
  Use --cpu on doctor, still, sheet, strip or video for slower processor drawing. Default is GPU.
  video PROJECT [--workers 1] [--threads 2] [--crf 16] [--from F] [--to F] [--wait 600]  -> out/picture.mp4 (join sheets with 2+ workers)
  voice plan PROJECT [--rate 3.1] [--gap 0.25]              voice/lines.json -> words.js (estimated, before a voice exists)
  voice fit PROJECT FILE [--words W.json] [--gap 0]         recorded voice -> voice/vo.wav + words.js (measured)
  music PROJECT                                             timeline.js -> out/music.wav
  mix PROJECT [--lufs -14] [--ceiling -2.8]                 -> out/mix.wav + out/mix.txt
  finish PROJECT [--name FILE] [--force]                    picture + mix -> out/FILE.mp4, then measure that file`;
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import {
  SKILL,
  WIN,
  MAC,
  TOOLS,
  die,
  need,
  findBrowser,
  findFfmpeg,
  findPython,
  loadTimeline,
  findSound,
} from './common.mjs';
import { capture, preview, sweepProfiles } from './capture.mjs';
const pos = [],
  opt = {};
for (let a = process.argv.slice(2), i = 0; i < a.length; i++) {
  if (a[i].startsWith('--')) {
    const k = a[i].slice(2);
    opt[k] =
      ['paths-only', 'cpu', 'help', 'force'].includes(k) || a[i + 1] === undefined || a[i + 1].startsWith('--')
        ? true
        : a[++i];
  } else pos.push(a[i]);
}
const [cmd, ...arg] = pos,
  num = (k, d) => {
    const v = opt[k] === undefined ? d : +opt[k];
    return Number.isFinite(v) ? v : die(`--${k} needs a number`);
  };
const project = (p) => {
  if (!p) die('which project folder?\n' + HELP);
  const d = path.resolve(p);
  if (!fs.existsSync(d) || !fs.statSync(d).isDirectory()) die('no such folder: ' + d);
  fs.mkdirSync(path.join(d, 'out'), { recursive: true });
  return d;
};
const rel = (f) => path.relative(process.cwd(), f) || f;
const python = (script, args) => {
  const [c, ...a] = need.python();
  const r = spawnSync(c, [...a, path.join(SKILL, 'scripts', script), ...args], {
    stdio: 'inherit',
    windowsHide: true,
    env: { ...process.env, 'PYTHONIOENCODING': 'utf-8', PYTHONDONTWRITEBYTECODE: '1' },
  });
  if (r.error || r.status) process.exit(r.status || 1);
};

async function doctor() {
  const t = {};
  for (const [k, e] of [
    ['ffmpeg', 'FFMPEG'],
    ['chrome', 'CHROME_PATH'],
    ['python', 'PYTHON'],
  ])
    if (opt[k]) {
      if (typeof opt[k] !== 'string' || !fs.existsSync(opt[k]) || !fs.statSync(opt[k]).isFile())
        die(`--${k}: no such file: ${opt[k]}`);
      t[e] = path.resolve(opt[k]);
      process.env[e] = t[e];
    }
  if (Object.keys(t).length) {
    let o = {};
    try {
      o = JSON.parse(fs.readFileSync(TOOLS, 'utf8'));
    } catch {}
    fs.writeFileSync(TOOLS, JSON.stringify({ ...o, ...t }, null, 1));
    console.log('remembered in ' + TOOLS);
  }
  let bad = 0;
  const say = (n, good, found, fix) => {
    bad += !good;
    console.log(`${good ? '[ok]     ' : '[MISSING]'} ${n}: ${good ? found : found + '\n            ' + fix}`);
  };
  say(
    'Node.js 18 or newer',
    +process.versions.node.split('.')[0] >= 18,
    process.version,
    'install the LTS version from https://nodejs.org',
  );
  const b = findBrowser();
  say(
    'Chrome, Edge or Chromium',
    b,
    b || 'not found',
    'install Google Chrome, or name another Chromium browser: doctor --chrome PATH',
  );
  const f = findFfmpeg();
  let enc = '';
  if (f) {
    const r = spawnSync(f.cmd, ['-hide_banner', '-encoders'], { encoding: 'utf8' });
    enc = r.stdout || '';
  }
  say(
    'ffmpeg with libx264 and aac',
    f && /libx264/.test(enc) && / aac /.test(enc),
    f ? f.version : 'not found',
    (f ? 'this build has no libx264, get a full build. ' : '') +
      (WIN
        ? 'winget install Gyan.FFmpeg, then a new terminal'
        : MAC
          ? 'brew install ffmpeg'
          : 'sudo apt install ffmpeg (or your package manager)') +
      ', or name it: doctor --ffmpeg PATH',
  );
  const p = findPython();
  say(
    'Python 3 with numpy',
    p.cmd,
    p.version || (p.bare ? `${p.bare} is there, numpy is missing` : 'not found'),
    (p.bare
      ? `${p.bare} -m pip install numpy`
      : WIN
        ? 'winget install Python.Python.3.12, then: python -m pip install numpy'
        : MAC
          ? 'brew install python numpy'
          : 'sudo apt install python3 python3-numpy') + ', or name it: doctor --python PATH',
  );
  if (b && !opt['paths-only']) {
    try {
      await capture(SKILL, { mode: 'probe', cpu: !!opt.cpu, wait: num('wait', 35) });
    } catch (e) {
      say('WebGL2', false, e.message, 'Check your browser or run doctor --cpu.');
    }
  } else console.log('Browser drawing untested. No WebGL2 probe was run.');
  console.log(bad ? `\n${bad} checks failed. Nothing was installed.` : '\nAll four programs found.');
  process.exit(bad ? 1 : 0);
}
function info(dir) {
  const T = loadTimeline(dir),
    W = [],
    used = {};
  console.log(
    `${T.title || path.basename(dir)}: ${T.dur.toFixed(3)} s, ${T.frames} frames, ${T.fps} fps, ${T.w}x${T.h}`,
  );
  const b = T.beats.map((x) => x[0]).sort((a, c) => a - c);
  if (b.length) {
    const g = [...b, T.dur].map((x, i, a) => [i ? x - a[i - 1] : x, i ? a[i - 1] : 0]);
    const m = g.reduce((a, c) => (c[0] > a[0] ? c : a));
    console.log(`${b.length} beats, longest wait ${m[0].toFixed(2)} s (after ${m[1].toFixed(2)} s)`);
    for (const [d, a] of g)
      if (d > 2.6) W.push(`nothing new for ${d.toFixed(2)} s after ${a.toFixed(2)} s (aim for 2.6 s or less)`);
    if (b[0] > 0) W.push('no beat at 0 s: the title and the subject must be complete in frame 0');
  } else W.push('TIMELINE.beats is empty, the beat cannot be checked');
  if (T.shots?.length) console.log(T.shots.length + ' shots, ' + (T.dur / T.shots.length).toFixed(2) + ' s mean');
  if (T.score?.length) console.log('Tempo in BPM  ' + T.score.map((s) => s[1].toFixed(1)).join(' -> '));
  if (T.bed && !findSound(dir, T.bed.file)) W.push('Missing bed ' + T.bed.file);
  if (T.voice && !fs.existsSync(path.resolve(dir, T.voice))) W.push('Missing voice ' + T.voice);
  if (!T.bed && !T.music) W.push('no bed and no music: dead silence between the sounds');
  for (const c of T.cues) {
    if (!findSound(dir, c.file)) W.push(`sound not found: ${c.file}`);
    if (c.t < 0 || c.t >= T.dur) W.push(`sound outside the film: ${c.file} at ${c.t}`);
    if (used[c.file] !== undefined && !c.again)
      W.push(
        `${c.file} is used twice (${used[c.file].toFixed(2)} s and ${c.t.toFixed(2)} s): take another recording, or write { again: true, rate: 0.85 }`,
      );
    used[c.file] = c.t;
  }
  console.log(
    `${T.cues.length} sounds from ${Object.keys(used).length} files, bed: ${T.bed?.file || 'none'}, voice: ${T.voice || 'none'}, music: ${T.music?.file || 'none'}`,
  );
  for (const w of W) console.log('CHECK: ' + w);
  return W.length;
}
async function run() {
  await sweepProfiles();
  if (!cmd || opt.help || cmd === 'help') return console.log(HELP);
  if (+process.versions.node.split('.')[0] < 18) die('Node.js 18 or newer required');
  if (cmd === 'doctor') return doctor();
  if (cmd === 'new') {
    const [kind, to] = arg.length === 1 && arg[0] !== 'penny' ? ['penny', arg[0]] : arg,
      src = path.join(SKILL, 'examples', kind || '');
    if (!['penny'].includes(kind) || !to) die('usage: new penny PROJECT');
    const d = path.resolve(to);
    if (fs.existsSync(d) && (!fs.statSync(d).isDirectory() || fs.readdirSync(d).length))
      die('folder is not empty: ' + d);
    fs.cpSync(src, d, { recursive: true, filter: (f) => path.basename(f) !== 'out' });
    return console.log(
      `new project: ${d}\nnext: node "${rel(path.join(SKILL, 'scripts', 'short.mjs'))}" info "${d}"`,
    );
  }
  if (cmd === 'voice') {
    const [what, p, file] = arg,
      d = project(p);
    if (what === 'plan')
      return python('voice.py', ['plan', d, '--rate', num('rate', 3.1), '--gap', num('gap', 0.25)].map(String));
    if (what === 'fit' && file)
      return python('voice.py', [
        'fit',
        d,
        path.resolve(file),
        '--gap',
        String(opt.gap ?? 0),
        '--ffmpeg',
        need.ffmpeg(),
        ...(opt.words ? ['--words', path.resolve(opt.words)] : []),
      ]);
    die('usage: voice plan PROJECT   or   voice fit PROJECT FILE');
  }
  if (!['info', 'preview', 'still', 'sheet', 'strip', 'video', 'music', 'mix', 'finish'].includes(cmd))
    die(`unknown command: ${cmd}\n` + HELP);
  const dir = project(arg[0]),
    out = path.join(dir, 'out');
  if (cmd === 'info') return void info(dir);
  if (cmd === 'preview') return preview(dir, num('port', 0));
  const T = loadTimeline(dir);
  const checkTimes = (ts) => {
    if (!ts.length || ts.some((t) => !Number.isFinite(t) || t < 0 || t >= T.dur))
      die('Times must be inside the film in seconds');
  };
  const sheet = async (ts, file, cols, width = 240) => {
    checkTimes(ts);
    if (
      !Number.isInteger(width) ||
      !Number.isInteger(cols) ||
      width < 1 ||
      cols < 1 ||
      Math.min(cols, ts.length) * width > 16000 ||
      Math.ceil(ts.length / cols) * (Math.round((width * 16) / 9) + 26) > 16000
    )
      die('Bad sheet dimensions. Use a shorter range.');
    await capture(dir, {
      mode: 'sheet',
      cpu: !!opt.cpu,
      wait: num('wait', 0),
      query: `t=${ts.map((x) => x.toFixed(4)).join(',')}&cols=${cols}&width=${width}`,
      save: () => file,
    });
    console.log(`${ts.length} pictures -> ${rel(file)}`);
  };
  if (cmd === 'still') {
    const ts = arg[1] || '0';
    if (!/^[\d.,]+$/.test(ts)) die('times like 0,2.5,4');
    const d = path.join(out, 'stills');
    checkTimes(ts.split(',').map(Number));
    fs.mkdirSync(d, { recursive: true });
    await capture(dir, {
      mode: 'still',
      cpu: !!opt.cpu,
      wait: num('wait', 0),
      query: 't=' + ts,
      save: (n) => path.join(d, n.replace(/[^\w.]/g, '') + '.png'),
    });
    return console.log(
      fs
        .readdirSync(d)
        .map((f) => rel(path.join(d, f)))
        .join('\n'),
    );
  }
  if (cmd === 'sheet') {
    const e = num('every', 0.5);
    if (e <= 0 || num('from', 0) < 0 || T.dur / e > 100000) die('Bad sheet interval');
    let ts = [];
    if (!opt.at) for (let t = num('from', 0); t < Math.min(num('to', T.dur), T.dur) - 1e-6; t += e) ts.push(t);
    if (opt.at) ts = String(opt.at).split(',').map(Number);
    if (ts.some((t) => !(t >= 0))) die('times like --at 0,2.5,4');
    return sheet(ts, path.join(out, 'sheet.jpg'), num('cols', 8), num('width', 240));
  }
  if (cmd === 'strip') {
    const t = +arg[1],
      n = num('n', 12),
      s = num('step', 1);
    if (!Number.isInteger(n) || n < 1 || n > 300 || !(t >= 0)) die('usage: strip PROJECT 2.5');
    return sheet(
      Array.from({ length: n }, (_, k) =>
        Math.min((T.frames - 1) / T.fps, Math.max(0, t + ((k - Math.floor(n / 3)) * s) / T.fps)),
      ),
      path.join(out, `strip_${t.toFixed(2)}.jpg`),
      6,
      320,
    );
  }
  if (cmd === 'video') {
    const from = num('from', 0),
      to = Math.min(num('to', T.frames), T.frames),
      workers = Math.max(1, Math.min(num('workers', 1), to - from)),
      f = path.join(out, 'picture.mp4');
    if (![from, to, workers].every(Number.isInteger) || from < 0 || to <= from)
      die('Give video frame numbers with 0 <= from < to');
    console.log(`${to - from} frames, ${workers} browser(s)`);
    const s = await capture(dir, {
      mode: 'video',
      cpu: !!opt.cpu,
      wait: num('wait', 0),
      T,
      out: f,
      workers,
      threads: String(num('threads', 2)),
      crf: String(num('crf', 16)),
      from,
      to,
    });
    console.log(`${rel(f)}: ${to - from} frames in ${s.toFixed(0)} s`);
    for (let k = 1; k < workers; k++) {
      const cut = Math.round(((to - from) * k) / workers),
        j = path.join(out, `join_${k}.jpg`),
        r = spawnSync(
          need.ffmpeg(),
          [
            '-hide_banner',
            '-nostdin',
            '-y',
            '-v',
            'error',
            '-threads',
            '2',
            '-i',
            f,
            '-vf',
            `select=between(n\\,${cut - 6}\\,${cut + 5}),scale=320:-2,tile=6x2`,
            '-frames:v',
            '1',
            '-q:v',
            '3',
            j,
          ],
          { windowsHide: true },
        );
      if (!r.status)
        console.log(
          `${rel(j)}: 12 frames of the film, the second row starts where browser ${k + 1} took over (frame ${from + cut}). Look: the movement must go on without a jump`,
        );
    }
    return;
  }
  const musicFile = path.join(out, 'music.wav');
  if (cmd === 'music') {
    const job = path.join(out, 'score.json');
    fs.writeFileSync(job, JSON.stringify({ dur: T.dur, score: T.score, out: musicFile }));
    python('music.py', [job]);
    fs.rmSync(job);
    return;
  }
  if (cmd === 'mix' && T.music?.file === 'out/music.wav') {
    if (
      !fs.existsSync(musicFile) ||
      ['timeline.js', 'words.js'].some(
        (n) =>
          fs.existsSync(path.join(dir, n)) &&
          fs.statSync(path.join(dir, n)).mtimeMs > fs.statSync(musicFile).mtimeMs,
      )
    )
      die('Run music first to refresh out/music.wav');
  }
  if (cmd === 'mix') {
    const cues = T.cues.map((c) => ({ ...c, path: findSound(dir, c.file) || die('sound not found: ' + c.file) })),
      at = (f) => f && path.resolve(dir, f);
    const j = path.join(out, 'mix.json');
    fs.writeFileSync(
      j,
      JSON.stringify({
        dur: T.dur,
        cues,
        voice: at(T.voice),
        bed: T.bed
          ? { ...T.bed, path: findSound(dir, T.bed.file) || die('sound not found: ' + T.bed.file) }
          : null,
        music: T.music ? { ...T.music, path: at(T.music.file) } : null,
        out: path.join(out, 'mix.wav'),
        log: path.join(out, 'mix.txt'),
        ffmpeg: need.ffmpeg(),
        lufs: num('lufs', -14),
        ceiling: num('ceiling', -2.8),
      }),
    );
    python('mix.py', [j]);
    return fs.rmSync(j);
  }
  // finish
  const pic = path.join(out, 'picture.mp4'),
    wav = path.join(out, 'mix.wav'),
    ff = need.ffmpeg(),
    age = (f) => (fs.existsSync(f) ? fs.statSync(f).mtimeMs : 0);
  if (!age(pic)) die('no out/picture.mp4 yet: run video');
  if (!age(wav)) die('no out/mix.wav yet: run mix');
  const src = [
      'film.js',
      'film.html',
      'timeline.js',
      'words.js',
      'stage.js',
      'engine/core.js',
      'engine/lens.js',
      'engine/px.js',
      'engine/props.js',
    ].filter((f) => age(path.join(dir, f)) > age(pic)),
    snd = ['timeline.js', 'words.js', T.music?.file, T.voice]
      .filter(Boolean)
      .filter((f) => age(path.join(dir, f)) > age(wav));
  if ((src.length || snd.length) && !opt.force)
    die(
      `${[...new Set([...src, ...snd])].join(', ')} changed after the ${src.length ? 'picture' : 'mix'} was made. Run ${src.length ? 'video' : 'mix'} again, or add --force`,
    );
  const name =
      String(opt.name || T.title || path.basename(dir))
        .replace(/\.mp4$/i, '')
        .replace(/[^\w-]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .toLowerCase() || 'film',
    file = path.join(out, name + '.mp4');
  const go = (a, what) => {
    const r = spawnSync(ff, ['-hide_banner', '-nostdin', ...a], {
      encoding: 'utf8',
      maxBuffer: 1 << 28,
      windowsHide: true,
    });
    if (r.status) die(what + ' failed.\n' + (r.stderr || '').slice(-900));
    return r.stderr;
  };
  go(
    [
      '-y',
      '-v',
      'error',
      '-i',
      pic,
      '-i',
      wav,
      '-map',
      '0:v',
      '-map',
      '1:a',
      '-c:v',
      'copy',
      '-c:a',
      'aac',
      '-b:a',
      '256k',
      '-ar',
      '48000',
      '-movflags',
      '+faststart',
      file,
    ],
    'joining picture and sound',
  );
  const v = go(['-threads', '2', '-i', file, '-map', '0:v', '-f', 'null', '-'], 'decoding'),
    a = go(['-i', file, '-vn', '-af', 'ebur128=peak=true', '-f', 'null', '-'], 'measuring'),
    s = a.slice(a.lastIndexOf('Summary')),
    val = (k) => +(s.match(new RegExp(k + ':\\s+(-?[\\d.]+)')) || [])[1];
  const m = {
    frames: +[...v.matchAll(/frame=\s*(\d+)/g)].pop()?.[1],
    size: v.match(/, (\d{3,5}x\d{3,5})/)?.[1],
    fps: +v.match(/([\d.]+) fps/)?.[1],
    sound: a
      .match(/time=(\d+):(\d+):([\d.]+)(?![\s\S]*time=)/)
      ?.slice(1)
      .reduce((x, y) => x * 60 + +y, 0),
    lufs: val('I'),
    peak: val('Peak'),
  };
  const light = spawnSync(
    ff,
    [
      '-nostdin',
      '-v',
      'error',
      '-threads',
      '2',
      '-i',
      file,
      '-an',
      '-vf',
      'scale=108:192:in_range=tv:out_range=full,format=gray',
      '-f',
      'rawvideo',
      '-',
    ],
    { maxBuffer: 256 * 1024 * 1024, windowsHide: true },
  );
  if (light.status || !light.stdout.length) die('Cannot measure picture brightness.');
  const levels = [],
    pixels = 108 * 192;
  const middle = (sorted) => {
    const n = sorted.length;
    return (sorted[Math.floor((n - 1) / 2)] + sorted[Math.floor(n / 2)]) / 2;
  };
  for (let j = 0; j < light.stdout.length; j += pixels) {
    const plane = light.stdout.subarray(j, j + pixels);
    levels.push(middle(plane.sort())); // Buffer sorts bytes numerically.
  }
  const median = middle(levels.sort((a, b) => a - b));
  console.log('Median over time of each frame’s median luma ' + median.toFixed(1) + '/255 (aim for 30 to 60)');
  console.log('Loudness range ' + val('LRA') + ' LU (aim for 3 or less)');
  const sh = path.join(out, name + '-sheet.jpg'),
    step = Math.max(0.25, T.dur / 40);
  go(
    [
      '-y',
      '-v',
      'error',
      '-threads',
      '2',
      '-i',
      file,
      '-vf',
      `fps=1/${step},scale=216:-2,tile=10x${Math.ceil(Math.ceil(T.dur / step) / 10)}`,
      '-frames:v',
      '1',
      '-q:v',
      '3',
      sh,
    ],
    'contact sheet',
  );
  const rows = [
    ['picture', `${m.size}, ${m.fps} fps`, m.size === `${T.w}x${T.h}` && Math.abs(m.fps - T.fps) < 0.01],
    ['frames', `${m.frames} (timeline ${T.frames})`, m.frames === T.frames],
    [
      'length',
      `${(m.frames / T.fps).toFixed(3)} s, sound ${m.sound?.toFixed(2)} s`,
      Math.abs(m.sound - T.dur) < 0.1,
    ],
    ['loudness', `${m.lufs} LUFS (target -14, +-1)`, Math.abs(m.lufs + 14) <= 1],
    ['true peak', `${m.peak} dBTP (below -1)`, m.peak < -1],
    ['file', `${(fs.statSync(file).size / 1e6).toFixed(1)} MB`, true],
  ];
  console.log(rel(file));
  for (const [k, x, ok] of rows) console.log(`${ok ? '[ok]  ' : '[FAIL]'} ${k}: ${x}`);
  console.log('look at: ' + rel(sh));
  if (rows.some((r) => !r[2])) {
    console.log('true peak too high: mix again with --ceiling -4. Wrong length: render the video again.');
    process.exitCode = 1;
  }
}
run().catch((e) => die(e.stack || e.message));
