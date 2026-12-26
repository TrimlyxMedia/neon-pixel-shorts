"""mix.py JOB.json - puts every sound on its moment, voice in front, loudness and true peak under control. MIT, Argonova.
Called by "short.mjs mix". Needs numpy and ffmpeg only."""
import json, re, subprocess, sys
import numpy as np
SR = 48000
J = json.load(open(sys.argv[1], encoding='utf-8')); FF = J['ffmpeg']; N = int(round(J['dur'] * SR))
SFX, VOICE = -19., -17.                      # reference levels in dB: an effect with gain 0, the voice
db = lambda x: 10 ** (x / 20)
def ff(args, data=None):
    r = subprocess.run([FF, '-hide_banner', '-nostdin'] + args if data is None else [FF, '-hide_banner'] + args, input=data, capture_output=True)
    if r.returncode: sys.exit('ERROR: ffmpeg: ' + r.stderr.decode('utf-8', 'replace')[-600:])
    return r
def load(p, ss=0, af=None):
    y = ff(['-v', 'error'] + (['-ss', str(ss)] if ss else []) + ['-i', p] + (['-af', af] if af else []) + ['-ar', str(SR), '-ac', '2', '-f', 'f32le', '-']).stdout
    y = np.frombuffer(y, 'f4').reshape(-1, 2).astype(float)
    if not len(y): sys.exit('ERROR: no sound in ' + p)
    return y
RAW = ['-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-']
def measure(y):                              # integrated loudness and true peak, by ffmpeg's EBU R128 meter
    s = ff(RAW + ['-af', 'ebur128=peak=true', '-f', 'null', '-'], y.astype('<f4').tobytes()).stderr.decode('utf-8', 'replace'); s = s[s.rfind('Summary'):]
    g = lambda k: float(re.search(k + r':\s+(-?[\d.]+|-inf)', s).group(1)); return max(g('I'), -70.), g('Peak')
def loudest(y):                              # loudest 50 ms, so that a click and a long whoosh can share one scale
    n = int(.05 * SR); m = (y ** 2).mean(1)
    if len(m) <= n: return np.sqrt(m.mean() + 1e-12)
    c = np.cumsum(np.pad(m, (1, 0))); return np.sqrt(np.max((c[n:] - c[:-n]) / n) + 1e-12)
# true-peak envelope: 4x oversampling with a windowed sinc, highest value around each sample
_k = np.arange(-32, 32); _FIR = [np.sinc(_k + p / 4) * np.hanning(66)[1:-1] for p in (1, 2, 3)]
def peaks(y):
    e = np.abs(y).max(1)
    for h in _FIR:
        for c in (0, 1): e = np.maximum(e, np.abs(np.convolve(y[:, c], h, 'same')))
    return np.maximum(e, np.maximum(np.roll(e, 1), np.roll(e, -1)))
def slide_min(a, w):                         # smallest value in a centred window of odd width w
    r = w // 2; b = np.pad(a, (r, r + (-(len(a) + 2 * r)) % w), mode='edge').reshape(-1, w)
    left = np.minimum.accumulate(b, 1).ravel(); right = np.minimum.accumulate(b[:, ::-1], 1)[:, ::-1].ravel(); return np.minimum(right[:len(a)], left[w - 1:w - 1 + len(a)])
def limit(y, env, k):                        # gain k, then look-ahead limiting (4 ms) so that no true peak passes the ceiling
    g = np.minimum(1, db(J['ceiling']) / np.maximum(env * k, 1e-9)); w = int(.004 * SR); m = slide_min(g, 2 * w + 1); h = np.hanning(2 * w + 1); h /= h.sum()
    return y * k * np.convolve(np.pad(m, (w, w), mode='edge'), h, 'valid')[:, None]

log, used, S = [], {}, np.zeros((N + 6 * SR, 2))
decoded = {}
for c in J['cues']:
    if c['path'] in used and not c.get('again'): sys.exit(f"ERROR: {c['file']} is used twice ({used[c['path']]:.2f} s and {c['t']:.2f} s). Take another recording, or write again: true with another rate.")
    used[c['path']] = c['t']
    key = (c['path'], c.get('ss', 0))
    if key not in decoded: decoded[key] = load(*key)
    y = decoded[key].copy(); a = np.abs(y).max(1); i = int(np.argmax(a > a.max() * .06)); y = y[max(0, i - int(.003 * SR)):]   # cut the silence in front, so the cue time is the sound time
    r = c.get('rate', 1)
    if r != 1: x = np.arange(0, len(y) - 1, r); y = np.stack([np.interp(x, np.arange(len(y)), y[:, k]) for k in (0, 1)], 1)
    if c.get('max'): y = y[:int(c['max'] * SR)]
    f = min(len(y), int(c.get('fade', .03) * SR)); y[len(y) - f:] *= np.linspace(1, 0, f)[:, None]
    if c.get('in'): f = min(len(y), int(c['in'] * SR)); y[:f] *= np.linspace(0, 1, f)[:, None]
    y = y * db(SFX + c['gain']) / max(loudest(y), 1e-5); y *= min(1, db(-3) / np.abs(y).max()); p = c.get('pan', 0); y = y * [min(1, 1 - p), min(1, 1 + p)]
    k = int(round(c['t'] * SR)); n = max(0, min(len(S) - k, len(y))); S[k:k + n] += y[:n]; log.append(f"{c['t']:7.2f} s {c['gain']:+5.1f} dB {n / SR:5.2f} s  {c['file']}" + (f" x{r:.2f}" if r != 1 else ''))
if J.get('bed'):                             # a quiet steady sound under everything, looped: without it the film falls into dead silence between two hits
    b = J['bed']; y = load(b['path']); r = b.get('rate', 1); x = np.arange(0, len(y) - 1, r); y = np.stack([np.interp(x, np.arange(len(y)), y[:, k]) for k in (0, 1)], 1); f = min(SR // 2, len(y) // 3); k = 0
    y = y * db(SFX + b.get('gain', -24)) / loudest(y); w = np.sin(np.linspace(0, np.pi / 2, f))[:, None]; y[:f] *= w; y[-f:] *= w[::-1]
    while k < N: n = min(len(S) - k, len(y)); S[k:k + n] += y[:n]; k += len(y) - f
    log.append(f"bed {b['file']} {b.get('gain', -24):+d} dB, looped")
S = S[:N]; V = np.zeros((N, 2)); B = np.zeros((N, 2)); fit = lambda y: np.pad(y, ((0, max(0, N - len(y))), (0, 0)))[:N]
if J.get('voice'):
    # clean-up chain for narration: rumble out, a little less mud, a little more presence, gentle compression
    V = fit(load(J['voice'], af='highpass=f=80,equalizer=f=3200:t=q:w=1.0:g=2.5,equalizer=f=250:t=q:w=1.0:g=-1.5,acompressor=threshold=0.125:ratio=3:attack=4:release=90:makeup=1.6')); V *= db(VOICE - measure(V)[0])
if J.get('music'):
    M = J['music']; y = load(M['path'], M.get('ss', 0))
    if len(y) < N: sys.exit(f"ERROR: the music is shorter than the film ({len(y) / SR:.1f} s)")
    y = y[:N]; y *= db(VOICE - M.get('under', 15) - measure(y)[0]); f = max(1,min(N, int(M.get("fade", 1.6) * SR))); y[-f:] *= np.linspace(1, 0, f)[:, None]
    if J.get('voice'): a = np.convolve(np.abs(V[:, 0])[::480], np.ones(24) / 24, 'same'); a = np.interp(np.arange(N), np.arange(len(a)) * 480, np.clip(a / max(np.percentile(a, 80), 1e-6), 0, 1)); y = y * db(-M.get('duck',3) * a)[:, None]   # 3 dB lower while somebody speaks
    B = y; log.append(f"music {M['file']}, {M.get('under', 15)} dB under the voice level")
Y = V + S + B
if np.abs(Y).max() < 1e-6: sys.exit('ERROR: nothing to mix: TIMELINE has no cues, no bed, no voice and no music')
E, g = peaks(Y), 0.
for _ in range(5): g = min(40., g + J['lufs'] - measure(limit(Y, E, db(g)))[0])      # louder until the target is reached, limiter included
Z = limit(Y, E, db(g)); f = int(.03 * SR); Z[-f:] *= np.linspace(1, 0, f)[:, None]
ff(['-v', 'error', '-y'] + RAW + ['-c:a', 'pcm_s24le', J['out']], Z.astype('<f4').tobytes()); I, TP = measure(Z)
if J.get('voice'): log.append(f"voice {measure(V)[0]:.1f} LUFS, effects {measure(S)[0]:.1f} LUFS")
log.append(f"mix: {I:.1f} LUFS, true peak {TP:.1f} dBTP, {len(Z) / SR:.3f} s, {len(J['cues'])} sounds, gain {g:+.1f} dB"); open(J['log'], 'w', encoding='utf-8').write('\n'.join(log) + '\n'); print('\n'.join(log[-2:]))
if abs(I - J['lufs']) > .7: print('CHECK: the target loudness was not reached. Few or very short sounds: raise the quiet ones, add a quiet bed, or accept it.')
