// capture.mjs - serves the project on 127.0.0.1, opens it in headless Chrome and receives the finished canvas pictures. MIT, Argonova.
// The page asks for nothing from the clock: frame i is drawn, posted, then frame i+1. A slow computer gives the same film, only later.
import os from 'node:os';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { SKILL, WIN, need } from './common.mjs';
// Probe the same browser backend and context type used to draw.
const PROBE = `<!doctype html><meta charset="utf-8"><link rel="icon" href="data:,"><script>
let result;
try{
 const g=document.createElement('canvas').getContext('webgl2',{powerPreference:'high-performance',preserveDrawingBuffer:true});
 if(!g)throw Error('WebGL2 unavailable');
 if(!g.getExtension('EXT_color_buffer_float')&&!g.getExtension('EXT_color_buffer_half_float'))throw Error('No half-float colour buffer');
 const e=g.getExtension('WEBGL_debug_renderer_info');
 result=e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):g.getParameter(g.RENDERER);
}catch(err){result='ERROR '+err.message;}
fetch('/device',{method:'POST',body:result});
</script>`;
export const deviceType = (s) =>
  /swiftshader|llvmpipe|softpipe|software|basic render|warp|lavapipe/i.test(s)
    ? 'CPU (processor)'
    : /^(?:WebKit WebGL|WebKit|unknown)$/i.test(s)
      ? 'renderer masked by browser'
      : 'GPU (graphics card)';
const MIME = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.wav': 'audio/wav',
};
const inside = (root, u) => {
  const f = path.resolve(root, '.' + u);
  return (f === root || f.startsWith(root + path.sep)) && fs.existsSync(f) && fs.statSync(f).isFile() ? f : null;
};

export function serve(dir, onPost, port = 0) {
  const srv = http.createServer((q, r) => {
    const host = '127.0.0.1:' + srv.address().port;
    if (q.headers.host !== host || (q.headers.origin && q.headers.origin !== 'http://' + host)) {
      r.statusCode = 403;
      return r.end();
    }
    r.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'unsafe-inline'; img-src 'self' data:; connect-src 'self'",
    );
    const u = new URL(q.url, 'http://' + host);
    if (q.method === 'POST') {
      const ch = [];
      q.on('data', (d) => ch.push(d));
      q.on('end', () => (onPost ? onPost(u, Buffer.concat(ch), r) : r.end()));
      return;
    }
    let p;
    try {
      p = decodeURIComponent(u.pathname);
    } catch {
      r.statusCode = 400;
      return r.end();
    }
    if (p === '/') p = '/film.html';
    if (p === '/probe.html') {
      r.setHeader('Content-Type', 'text/html');
      return r.end(PROBE);
    }
    const f =
      inside(path.resolve(dir), p) ||
      (p.startsWith('/engine/') ? inside(path.join(SKILL, 'engine'), p.slice(7)) : null); // a copy of engine/ in the project wins over the one of the skill
    if (!f || !MIME[path.extname(f).toLowerCase()]) {
      r.statusCode = 404;
      return r.end('not found');
    }
    r.setHeader('content-type', MIME[path.extname(f).toLowerCase()] || 'application/octet-stream');
    r.setHeader('cache-control', 'no-store');
    fs.createReadStream(f).pipe(r);
  });
  srv.keepAliveTimeout = 600000;
  return new Promise((ok, no) => {
    srv.on('error', no);
    srv.listen(port, '127.0.0.1', () => ok(srv));
  });
}
export async function preview(dir, port) {
  const s = await serve(dir, null, port);
  console.log(`preview: http://127.0.0.1:${s.address().port}/   (picture only, Ctrl+C stops)`);
}

const prefix = 'neon-pixel-shorts-';
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
function alive(pid) {
  try {
    process.kill(pid, 0);
    return true;
  } catch (err) {
    return err.code !== 'ESRCH';
  }
}

// Check the budget even inside large profiles. Unlink links without entering them.
function removeOnce(dir, deadline, owner) {
  const st = fs.lstatSync(dir, { throwIfNoEntry: false });
  if (!st) return;
  if (!st.isDirectory()) {
    if (owner) throw Error('Invalid profile directory');
    return fs.unlinkSync(dir);
  }
  for (const name of fs.readdirSync(dir)) {
    if (performance.now() >= deadline) throw Error('Cleanup timed out');
    if (owner && name === 'owner.pid') continue;
    removeOnce(path.join(dir, name), deadline);
  }
  if (!owner) return fs.rmdirSync(dir);
  const marker = path.join(dir, 'owner.pid');
  if (fs.lstatSync(marker, { throwIfNoEntry: false })) fs.unlinkSync(marker);
  try {
    fs.rmdirSync(dir);
  } catch (err) {
    // A lock or a new file can still prevent the final step.
    if (fs.lstatSync(dir).isDirectory()) fs.writeFileSync(marker, String(owner), { flag: 'wx' });
    throw err;
  }
}

async function removeProfile(dir) {
  const deadline = performance.now() + 60000;
  const notice = setTimeout(() => console.log('Cleaning up the temporary browser folder...'), 5000);
  try {
    while (performance.now() < deadline) {
      try {
        removeOnce(dir, deadline, process.pid);
        await pause(500);
        if (!fs.lstatSync(dir, { throwIfNoEntry: false })) return;
      } catch {
        await pause(Math.min(250, deadline - performance.now()));
      }
    }
    console.warn('The next run will remove the temporary browser folder at ' + dir + '.');
  } finally {
    clearTimeout(notice);
  }
}

export async function sweepProfiles() {
  const base = os.tmpdir(), cutoff = Date.now() - 600000, deadline = performance.now() + 2000;
  let names;
  try {
    names = fs.readdirSync(base);
  } catch {
    return;
  }
  for (const name of names) {
    if (performance.now() >= deadline) break;
    if (!name.startsWith(prefix) || !/^[A-Za-z0-9]{6}$/.test(name.slice(prefix.length))) continue;
    const dir = path.join(base, name);
    try {
      const st = fs.lstatSync(dir);
      if (!st.isDirectory() || st.mtimeMs >= cutoff) continue;
      const marker = path.join(dir, 'owner.pid');
      const file = fs.lstatSync(marker);
      if (!file.isFile() || file.size > 16) continue;
      const pid = fs.readFileSync(marker, 'utf8').trim();
      if (!/^[1-9]\d{0,9}$/.test(pid) || Number(pid) > 2147483647 || alive(Number(pid))) continue;
      const current = fs.lstatSync(dir);
      if (!current.isDirectory() || current.ino !== st.ino || current.mtimeMs !== st.mtimeMs) continue;
      removeOnce(dir, deadline, pid);
    } catch {
      // Unmarked directory or concurrent cleanup.
    }
  }
}

async function closeBrowsers(kids, tmp) {
  for (const k of kids) {
    if (!k.pid) continue;
    if (WIN) {
      if (k.exitCode === null && !k.signalCode) {
        const result = spawnSync('taskkill', ['/pid', String(k.pid), '/T', '/F'],
          { stdio: 'ignore', windowsHide: true, timeout: 5000 });
        if (result.status !== 0) k.kill();
      }
    } else {
      try { process.kill(-k.pid, 'SIGTERM'); } catch {}
    }
  }
  await removeProfile(tmp);
}

// job: { mode: 'still'|'sheet', query, save(name) } or { mode: 'video', T, out, workers, threads, crf, from, to }
export async function capture(dir, job) {
  const chrome = need.browser(),
    ff = job.mode === 'video' ? need.ffmpeg() : null;
  let device = null;
  const kids = [],
    segs = [];
  let last = performance.now(),
    end,
    ended = false;
  const over = new Promise((r) => (end = r)),
    stop = (err) => {
      if (!ended) {
        ended = true;
        end(err);
      }
    };
  const srv = await serve(dir, (u, b, r) => {
    last = performance.now();
    const w = u.searchParams.get('w');
    if (u.pathname === '/device') {
      device = b.toString().slice(0, 500);
      r.end();
      if (device.startsWith('ERROR')) return stop(device);
      console.log('WebGL2 ' + deviceType(device) + ' — ' + device);
      if (job.mode === 'probe') return stop(null);
      return;
    }
    if (u.pathname === '/log') {
      r.end();
      return stop('the page stopped: ' + b.toString().slice(0, 900));
    }
    if (u.pathname === '/still') {
      fs.writeFileSync(job.save(u.searchParams.get('n')), b);
      return r.end();
    }
    if (u.pathname === '/frame') {
      const s = segs[w];
      if (!s || b.length !== job.T.w * job.T.h * 4) {
        r.end();
        return stop('Invalid RGBA frame');
      }
      const index = Number(u.searchParams.get('i'));
      // A response may be lost after ffmpeg has accepted a frame.
      if (index === s.start + s.n - 1 && s.n > 0) return r.end();
      if (index !== s.start + s.n || s.n >= s.want) {
        r.statusCode = 409;
        r.end();
        return stop('Out-of-order frame ' + index);
      }
      if (ended || s.ff.stdin.destroyed) return r.end();
      s.n++;
      s.ff.stdin.write(b, (err) => {
        if (err) stop('ffmpeg input failed ' + err.message);
        r.end();
      });
      return;
    }
    if (u.pathname === '/done') {
      r.end();
      if (w === 's') return stop(null);
      segs[w].closed = true;
      segs[w].ff.stdin.end();
      return;
    }
    r.end();
  });
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  const marker = path.join(tmp, 'owner.pid');
  fs.writeFileSync(marker, String(process.pid));
  const base = `http://127.0.0.1:${srv.address().port}/`;
  const open = (q, i) => {
    const env = { ...process.env, TEMP: tmp, TMP: tmp, TMPDIR: tmp },
      flags = [
        '--headless=new',
        ...(job.cpu
          ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
          : ['--enable-gpu', ...(WIN ? ['--use-angle=d3d11'] : [])]),
        '--no-proxy-server',
        '--disable-domain-reliability',
        '--disable-default-apps',
        '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1',
        '--mute-audio',
        '--no-first-run',
        '--no-default-browser-check',
        '--disable-extensions',
        '--disable-sync',
        '--disable-background-networking',
        '--disable-component-update',
        '--disable-background-timer-throttling',
        '--disable-renderer-backgrounding',
        '--force-color-profile=srgb',
        '--window-size=600,400',
        '--user-data-dir=' + path.join(tmp, 'p' + i),
      ];
    if (process.platform === 'linux') flags.push('--disable-dev-shm-usage');
    const k = spawn(chrome, [...flags, base + (job.mode === 'probe' ? 'probe.html' : 'film.html?' + q)], {
      stdio: 'ignore',
      env,
      detached: !WIN,
      windowsHide: true,
    });
    k.on('error', (e) => stop('the browser did not start: ' + e.message));
    k.on('exit', (c) =>
      setTimeout(() => {
        if (!ended && !segs[i]?.closed) stop(`the browser closed early (code ${c})`);
      }, 2000).unref(),
    );
    kids.push(k);
  };
  const wait = job.wait || (job.mode === 'video' ? 600 : 180),
    t0 = performance.now();
  let show,
    told = 0; // a full processor can stop the browser for minutes, so do not give up early
  const watch = setInterval(() => {
    const q = Math.round((performance.now() - last) / 1000);
    if (q > wait)
      stop(
        `no picture from the browser for ${wait} s. Either the computer is too busy (close other heavy programs, then --workers 1 or --wait ${wait * 3}) or film.js never finishes a picture (an endless loop)`,
      );
    else if (q >= told + 60) {
      told = q;
      console.log(`waiting for the browser since ${q} s, the computer is busy (giving up after ${wait} s)`);
    } else if (q < 60) told = 0;
  }, 5000);
  if (job.mode !== 'video') open(`mode=${job.mode}&${job.query}`, 0);
  else {
    const { T, out, workers: N, threads, crf, from, to } = job;
    let left = N;
    for (let i = 0; i < N; i++) {
      const a = Math.round(from + ((to - from) * i) / N),
        b = Math.round(from + ((to - from) * (i + 1)) / N),
        file = path.join(tmp, `part${i}.mp4`);
      const p = spawn(
        ff,
        [
          '-v',
          'error',
          '-y',
          '-threads',
          threads,
          '-f',
          'rawvideo',
          '-pix_fmt',
          'rgba',
          '-s',
          `${T.w}x${T.h}`,
          '-r',
          String(T.fps),
          '-i',
          '-',
          '-vf',
          'vflip,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
          '-c:v',
          'libx264',
          '-threads',
          threads,
          '-preset',
          'medium',
          '-crf',
          crf,
          '-g',
          String(T.fps),
          '-colorspace',
          'bt709',
          '-color_primaries',
          'bt709',
          '-color_trc',
          'bt709',
          file,
        ],
        { stdio: ['pipe', 'inherit', 'inherit'], windowsHide: true },
      );
      segs[i] = { ff: p, start: a, n: 0, want: b - a };
      p.stdin.on('error', () => {});
      p.on('error', (e) => stop('ffmpeg did not start: ' + e.message));
      p.on('close', (c) => {
        if (ended) return;
        if (c || segs[i].n !== segs[i].want)
          return stop(`part ${i}: ffmpeg code ${c}, ${segs[i].n} of ${segs[i].want} frames`);
        if (--left) return;
        const list = path.join(tmp, 'list.txt');
        fs.writeFileSync(list, segs.map((_, k) => `file 'part${k}.mp4'`).join('\n'));
        const m = spawn(ff, ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', out], {
          stdio: ['ignore', 'inherit', 'inherit'],
          windowsHide: true,
        });
        m.on('close', (c) => stop(c ? 'joining the parts failed' : null));
      });
      open(`mode=frames&w=${i}&from=${a}&to=${b}`, i);
    }
    show = setInterval(
      () =>
        console.log(
          segs.map((s) => `${s.n}/${s.want}`).join('  '),
          `frames, ${((performance.now() - t0) / 1000).toFixed(0)} s`,
        ),
      15000,
    );
  }
  const sig = () => {
    stop('stopped by the user');
  };
  process.once('SIGINT', sig);
  process.once('SIGTERM', sig);
  const err = await over;
  clearInterval(watch);
  clearInterval(show);
  process.off('SIGINT', sig);
  process.off('SIGTERM', sig);
  for (const s of segs) if (s.ff.exitCode === null) s.ff.kill();
  srv.closeAllConnections?.();
  srv.close();
  await closeBrowsers(kids, tmp);
  if (err) throw Error(err + (job.cpu ? '' : ' Try --cpu for software WebGL.'));
  return job.mode === 'probe' ? device : (performance.now() - t0) / 1000;
}
