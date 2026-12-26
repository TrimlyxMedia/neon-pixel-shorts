// common.mjs - finds the programs, reads a project. MIT, Argonova (argonova.app).
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import vm from 'node:vm';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
export const SKILL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const WIN = process.platform === 'win32',
  MAC = process.platform === 'darwin';
export const die = (m) => {
  console.error('ERROR: ' + m);
  process.exit(1);
};
// tools.json next to SKILL.md (written by "doctor --ffmpeg ... --chrome ... --python ...") and environment variables come before the search
export const TOOLS = path.join(SKILL, 'tools.json');
let saved = {};
try {
  saved = JSON.parse(fs.readFileSync(TOOLS, 'utf8'));
} catch {}
const own = (k) => process.env[k] || saved[k] || null;
const first = (l) =>
  l.find((p) => {
    try {
      return p && !p.startsWith('undefined') && fs.statSync(p).isFile();
    } catch {
      return false;
    }
  }) || null;
const runs = (cmd, args) => {
  const r = spawnSync(cmd, args, { encoding: 'utf8', windowsHide: true });
  return !r.error && r.status === 0 ? (r.stdout || '') + (r.stderr || '') : null;
};

export function findBrowser() {
  if (own('CHROME_PATH')) return first([own('CHROME_PATH')]);
  const E = process.env,
    home = os.homedir();
  const names = WIN
    ? ['chrome.exe', 'msedge.exe', 'chromium.exe']
    : [
        'google-chrome',
        'google-chrome-stable',
        'chromium',
        'chromium-browser',
        'microsoft-edge',
        'microsoft-edge-stable',
      ];
  const bins = (E.PATH || '')
    .split(path.delimiter)
    .filter(Boolean)
    .map((d) => d.replace(/^"|"$/g, ''));
  const paths = bins.flatMap((d) => names.map((n) => path.join(d, n)));
  if (WIN)
    for (const base of [E.ProgramFiles, E['ProgramFiles(x86)'], E.LOCALAPPDATA].filter(Boolean)) {
      for (const file of [
        'Google/Chrome/Application/chrome.exe',
        'Microsoft/Edge/Application/msedge.exe',
        'Chromium/Application/chrome.exe',
      ])
        paths.push(path.join(base, file));
    }
  else if (MAC) {
    for (const name of ['Google Chrome', 'Chromium', 'Microsoft Edge'])
      for (const d of ['', home]) paths.push(d + '/Applications/' + name + '.app/Contents/MacOS/' + name);
  } else
    for (const base of ['/usr/bin', '/usr/local/bin', '/snap/bin', '/opt/google/chrome'])
      for (const name of names) paths.push(path.join(base, name));
  return first(paths);
}
export function findFfmpeg() {
  const list = own('FFMPEG')
    ? [own('FFMPEG')]
    : [
        'ffmpeg',
        ...(WIN
          ? [
              process.env.LOCALAPPDATA + '/Microsoft/WinGet/Links/ffmpeg.exe',
              'C:/ffmpeg/bin/ffmpeg.exe',
              os.homedir() + '/scoop/shims/ffmpeg.exe',
              'C:/ProgramData/chocolatey/bin/ffmpeg.exe',
            ]
          : ['/opt/homebrew/bin/ffmpeg', '/usr/local/bin/ffmpeg', '/usr/bin/ffmpeg', '/snap/bin/ffmpeg']),
      ];
  for (const c of list) {
    const v = runs(c, ['-hide_banner', '-version']);
    if (v) return { cmd: c, version: v.split('\n')[0].trim() };
  }
  return null;
}
export function findPython() {
  let bare = null;
  for (const c of own('PYTHON') ? [[own('PYTHON')]] : [['python3'], ['python'], ['py', '-3']]) {
    const v = runs(c[0], [
      ...c.slice(1),
      '-c',
      'import sys;print(sys.version_info[0],sys.version_info[1]);import numpy;print(numpy.__version__)',
    ]);
    if (v && +v.split(' ')[0] === 3)
      return {
        cmd: c,
        version:
          'Python ' + v.split('\n')[0].trim().replace(' ', '.') + ', numpy ' + v.trim().split('\n').pop().trim(),
      };
    if (!bare && /Python 3/.test(runs(c[0], [...c.slice(1), '--version']) || '')) bare = c.join(' ');
  }
  return { cmd: null, bare };
}
export const need = {
  browser: () => findBrowser() || die('no Chrome, Edge or Chromium found. Run: node short.mjs doctor'),
  ffmpeg: () => findFfmpeg()?.cmd || die('ffmpeg not found. Run: node short.mjs doctor'),
  python: () => findPython().cmd || die('Python 3 with numpy not found. Run: node short.mjs doctor'),
};

// words.js (only with voice or captions) and timeline.js are plain scripts. The page loads them with <script>, this function runs them in Node:
// picture and sound therefore always read the same numbers.
export function loadTimeline(dir) {
  const tf = path.join(dir, 'timeline.js');
  if (!fs.existsSync(tf))
    die(`${tf} does not exist. Give the project folder, or make one with: node short.mjs new penny FOLDER`);
  const wf = path.join(dir, 'words.js'),
    code =
      (fs.existsSync(wf) ? fs.readFileSync(wf, 'utf8') + '\n;' : '') +
      fs.readFileSync(tf, 'utf8') +
      '\n;JSON.stringify(TIMELINE)';
  let T;
  try {
    T = JSON.parse(vm.runInNewContext(code, { console }, { filename: 'words.js+timeline.js' }));
  } catch (e) {
    die(
      'timeline.js does not run: ' +
        e.message +
        (/WORDS/.test(e.message) ? '  (words.js is missing: run "voice plan" first)' : ''),
    );
  }
  if (!(T.fps === 30 && T.dur > 0 && Number.isFinite(T.dur))) die('TIMELINE needs fps 30 and a positive duration');
  T.w ||= 1080;
  T.h ||= 1920;
  if (T.w !== 1080 || T.h !== 1920) die('Use 1080x1920');
  T.frames = Math.round(T.dur * T.fps);
  T.dur = T.frames / T.fps;
  T.cues = (T.cues || [])
    .map(([t, file, gain = 0, o = {}]) => ({ t, file, gain, ...o }))
    .sort((a, b) => a.t - b.t);
  T.beats ||= [];
  if (!T.frames) die('Empty film');
  for (const c of T.cues)
    if (!Number.isFinite(c.t) || c.t < 0 || c.t >= T.dur || !(c.rate === undefined || c.rate > 0))
      die('Invalid sound time or rate for ' + c.file);
  if (T.bed && (T.bed.rate ?? 1) <= 0) die('Bed rate must be positive');
  return T;
}
export function findSound(dir, name) {
  for (const d of [path.join(dir, 'sfx'), path.join(SKILL, 'assets', 'sfx')])
    for (const e of ['', '.wav', '.flac', '.ogg', '.mp3']) {
      const f = path.join(d, name + e);
      if (fs.existsSync(f) && fs.statSync(f).isFile()) return f;
    }
  return null;
}
