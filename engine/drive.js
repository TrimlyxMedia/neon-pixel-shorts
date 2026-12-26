// Frame numbers are absolute even in a partial render.
import { R } from './lens.js';
import { cl as clamp } from './core.js';
import { canvas as mk } from './px.js';
export async function drive(render, T) {
  const W = 1080,
    H = 1920,
    F = Math.round(T.dur * T.fps),
    c = R.domElement,
    gl = R.getContext();
  const q = new URLSearchParams(location.search),
    mode = q.get('mode');
  const post = async (path, body = '') => {
    let res;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        res = await fetch(path, { method: 'POST', body });
        break;
      } catch (e) {
        if (attempt === 2) throw e;
      }
    }
    if (!res.ok) throw Error('Capture failed at ' + path + ' (' + res.status + ')');
  };
  const blob = (canvas, type = 'image/png') =>
    new Promise((resolve, reject) =>
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(Error('Canvas is too large. Shorten the sheet.'))),
        type,
        0.94,
      ),
    );
  const fr = (i) => {
    render(i / T.fps, i);
    if (gl.isContextLost()) throw Error('WebGL context lost. Try --workers 1 or --cpu.');
    const err = gl.getError();
    if (err !== gl.NO_ERROR) throw Error('WebGL error ' + err + ' at frame ' + i);
  };
  if (mode) {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    await post('/device', ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
  }
  if (mode === 'still') {
    let k = 0;
    for (const s of q.get('t').split(',')) {
      const i = clamp(Math.round(+s * T.fps), 0, F - 1);
      fr(i);
      await post(`/still?n=${String(k++).padStart(2, '0')}_${(i / T.fps).toFixed(2)}s`, await blob(c));
    }
    return post('/done?w=s');
  }
  if (mode === 'sheet') {
    const ts = q.get('t').split(',').map(Number),
      n = Math.min(+q.get('cols') || 8, ts.length),
      w = +q.get('width') || 240,
      h = Math.round((w * H) / W),
      s = mk(n * w, Math.ceil(ts.length / n) * (h + 26)),
      sg = s.getContext('2d');
    sg.fillStyle = '#000';
    sg.fillRect(0, 0, s.width, s.height);
    sg.imageSmoothingQuality = 'high';
    for (const [k, t] of ts.entries()) {
      const i = clamp(Math.round(t * T.fps), 0, F - 1),
        x = (k % n) * w,
        y = Math.floor(k / n) * (h + 26);
      fr(i);
      sg.drawImage(c, x, y, w, h);
      sg.fillStyle = '#fff';
      sg.font = '16px sans-serif';
      sg.fillText(`${(i / T.fps).toFixed(2)} s  (frame ${i})`, x + 5, y + h + 19);
      if ((k + 1) % n === 0) await post('/progress');
    }
    await post('/still?n=sheet', await blob(s, 'image/jpeg'));
    return post('/done?w=s');
  }
  if (mode === 'frames') {
    const w = q.get('w'),
      buf = new Uint8Array(W * H * 4);
    for (let i = +q.get('from'); i < +q.get('to'); i++) {
      fr(i);
      R.setRenderTarget(null);
      gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, buf);
      await post('/frame?w=' + w + '&i=' + i, buf);
    }
    return post('/done?w=' + w);
  }
  // no mode: preview with a slider and a play button (no sound)
  document.body.style.cssText = 'margin:0;background:#16131f;color:#fff;font:15px sans-serif;text-align:center';
  c.style.cssText = 'height:90vh;display:block;margin:0 auto';
  const r = document.createElement('input'),
    b = document.createElement('button'),
    l = document.createElement('span');
  r.type = 'range';
  r.max = F - 1;
  r.value = 0;
  r.style.width = '60vw';
  b.textContent = 'play';
  const show = () => {
    fr(+r.value);
    l.textContent = ` ${(r.value / T.fps).toFixed(2)} s`;
  };
  let on = 0,
    s0 = 0;
  const loop = (n) => {
    if (!on) return;
    if (!s0) s0 = n - (r.value / T.fps) * 1000;
    const i = Math.floor(((n - s0) / 1000) * T.fps);
    if (i >= F) {
      s0 = n;
      r.value = 0;
    } else r.value = i;
    show();
    requestAnimationFrame(loop);
  };
  b.onclick = () => {
    on = !on;
    s0 = 0;
    b.textContent = on ? 'pause' : 'play';
    requestAnimationFrame(loop);
  };
  r.oninput = () => {
    on = 0;
    b.textContent = 'play';
    show();
  };
  document.body.append(c, b, r, l);
  show();
}
