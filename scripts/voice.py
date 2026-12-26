"""voice.py plan|fit - makes words.js, the clock of a film with captions or a voice. MIT, Argonova. Called by "short.mjs voice".

plan DIR --rate 3.1 --gap 0.25    voice/lines.json (a list of sentences) -> words.js with estimated times, no sound needed
fit  DIR FILE [--words W.json]    recorded voice of the same text -> voice/vo.wav + words.js with measured times
     --gap 0.2  or  --gap 0,0.4,0 extra silence after each line (one number, or one per line), to give a picture more time
     --words    a list of ["word", start, end] from any speech-to-text tool: more exact than the built-in pause method
"""
import argparse, difflib, json, os, re, subprocess, sys, wave
import numpy as np
A = argparse.ArgumentParser(); A.add_argument('mode'); A.add_argument('dir'); A.add_argument('file', nargs='?'); A.add_argument('--rate', type=float, default=3.1); A.add_argument('--gap', default='0'); A.add_argument('--words'); A.add_argument('--ffmpeg', default='ffmpeg')
a = A.parse_args(); src = os.path.join(a.dir, 'voice', 'lines.json')
if not os.path.exists(src): sys.exit(f'ERROR: {src} is missing. Write the script there: ["First sentence.", "Second sentence."]')
L = [x['text'] if isinstance(x, dict) else x for x in json.load(open(src, encoding='utf-8'))]; TOK = [t.split() for t in L]
weight = lambda w: len(re.sub(r'\W', '', w)) + 1.5                      # long words take longer; 1.5 stands for the start of a word
def write(words, starts, dur, **more):
    d = {'words': [[w, round(s, 3), round(e, 3), k] for w, s, e, k in words], 'starts': [round(x, 3) for x in starts], 'dur': round(dur, 3), **more}
    open(os.path.join(a.dir, 'words.js'), 'w', encoding='utf-8').write('// made by "short.mjs voice", do not edit by hand: [word, start, end, line]\nvar WORDS = ' + json.dumps(d, ensure_ascii=False).replace('], ["', '],\n["') + ';\n')
    for k in range(len(L)): print(k, ' '.join(f'{w}@{s:.2f}' for w, s, e, n in words if n == k))
    print(f'words.js: {len(words)} words, {len(words) / dur:.2f} per second, {dur:.2f} s, times {more["source"]}')

if a.mode == 'plan':
    gap = float(a.gap); n = sum(map(len, TOK)); per = max(.05, (n / a.rate - gap * len(L)) / sum(weight(w) for t in TOK for w in t)); t = .1; W, starts = [], []
    for k, tok in enumerate(TOK):
        starts.append(t)
        for w in tok: d = weight(w) * per; W.append((w, t, t + d * .92, k)); t += d
        t += gap
    write(W, starts, t, source='estimated', voice=None); sys.exit()

if a.mode != 'fit' or not a.file: sys.exit(__doc__)
SR = 48000; r = subprocess.run([a.ffmpeg, '-hide_banner', '-nostdin', '-v', 'error', '-i', a.file, '-ar', str(SR), '-ac', '1', '-f', 'f32le', '-'], capture_output=True)
if r.returncode: sys.exit('ERROR: cannot read the voice file: ' + r.stderr.decode('utf-8', 'replace')[-400:])
x = np.frombuffer(r.stdout, 'f4').astype(float); H = SR // 100; e = 20 * np.log10(np.sqrt(np.mean(x[:len(x) // H * H].reshape(-1, H) ** 2, 1)) + 1e-9); T = len(e) * .01
flat = [(w, k) for k, t in enumerate(TOK) for w in t]; norm = lambda s: re.sub(r"[^\w']", '', s.lower())
loud = e > max(np.percentile(e, 95) - 32, np.percentile(e, 3) + 6)      # speech or silence, in steps of 10 ms
if a.words:
    G = [(q['word'], q['start'], q['end']) if isinstance(q, dict) else q[:3] for q in json.load(open(a.words, encoding='utf-8'))]; X, Y = [norm(q[0]) for q in G], [norm(w) for w, _ in flat]; tm = [None] * len(Y)
    for op, i1, i2, j1, j2 in difflib.SequenceMatcher(None, X, Y, autojunk=False).get_opcodes():
        if op == 'equal':
            for n in range(i2 - i1): tm[j1 + n] = (G[i1 + n][1], G[i1 + n][2])
        else:
            print('CHECK:', op, 'heard', X[i1:i2], 'script', Y[j1:j2])
            if op == 'replace':
                for n in range(j2 - j1): s0, s1 = G[i1][1], G[i2 - 1][2]; tm[j1 + n] = (s0 + (s1 - s0) * n / (j2 - j1), s0 + (s1 - s0) * (n + 1) / (j2 - j1))
    if not all(tm): sys.exit('ERROR: the voice does not say every word of voice/lines.json: ' + ' '.join(w for (w, _), t in zip(flat, tm) if not t))
    how = 'measured (speech-to-text)'
else:
    # no speech-to-text: find the pauses, match the best row of pauses to the sentence ends, spread the words over the spoken time in between
    on = np.flatnonzero(loud); lo, hi = on[0], on[-1] + 1; P = []; i = lo
    while i < hi:
        if not loud[i]:
            j = i
            while not loud[j]: j += 1
            if j - i >= 9: P.append((i, j))
            i = j
        else: i += 1
    quiet = np.zeros(len(e), bool)
    for i, j in P: quiet[i:j] = True
    spoken = np.concatenate([[0], np.cumsum(~quiet)]); say = lambda i, j: spoken[j] - spoken[i]
    S, cur = [], []
    for n, (w, k) in enumerate(flat):
        cur.append(n)
        if re.search(r'[.!?]["\')]*$', w) or n + 1 == len(flat) or flat[n + 1][1] != k: S.append(cur); cur = []
    wt = [sum(weight(flat[n][0]) for n in s) for s in S]; rate = say(lo, hi) / sum(wt); K = len(S); cut = None
    if len(P) >= K - 1:
        M = [(lo, lo)] + P + [(hi, hi)]; INF = 1e9; C = np.full((K + 1, len(M)), INF); F = np.zeros((K + 1, len(M)), int); C[0, 0] = 0
        for s in range(1, K + 1):
            for m in (range(s, len(M) - 1) if s < K else [len(M) - 1]):
                for q in range(s - 1, m):
                    if C[s - 1, q] >= INF: continue
                    want = wt[s - 1] * rate; miss = (say(M[q][1], M[m][0]) - want) / (.25 * want + 15)   # spoken time against the length of the sentence
                    c = C[s - 1, q] + miss ** 2 - (3 * min(M[m][1] - M[m][0], 60) / 60 if s < K else 0)  # a long pause is a likely sentence end
                    if c < C[s, m]: C[s, m], F[s, m] = c, q
        m = len(M) - 1; cut = [m]
        for s in range(K, 0, -1): m = F[s, m]; cut.append(m)
        cut = [M[m] for m in cut[::-1]]
    else: print(f'CHECK: only {len(P)} pauses for {K} sentences, word times are rough')
    tm = [None] * len(flat); c0 = lo; tot = 0
    for s, idx in enumerate(S):
        i, j = (cut[s][1], cut[s + 1][0]) if cut else (lo, hi); steps = np.flatnonzero(~quiet[i:j]) + i; q = 0; ws = wt[s]
        if not cut: steps = np.flatnonzero(~quiet[lo:hi]) + lo; q, ws = tot, sum(wt); tot += wt[s]
        for n in idx: w = weight(flat[n][0]); u, v = [steps[min(len(steps) - 1, int(z / ws * len(steps)))] for z in (q, q + w)]; tm[n] = (u * .01, max(v, u + 3) * .01); q += w
    how = 'measured (pauses, words inside a sentence are estimated)'
# cut between the lines at the quietest place, put the lines one after the other with the wished gaps
ends = [i for i in range(len(flat) - 1) if flat[i][1] != flat[i + 1][1]]; g = [float(v) for v in a.gap.split(',')]; g = g * len(L) if len(g) == 1 else g
if len(g) != len(L): sys.exit(f'ERROR: --gap needs one number or {len(L)} numbers')
cuts = [max(0, tm[0][0] - .06)]
for i in ends: u, v = int(max(0, tm[i][1] - .1) * 100), int((tm[i + 1][0] + .1) * 100); cuts.append((u + int(np.argmin(np.convolve(e[u:max(v, u + 1)], np.ones(3) / 3, 'same')))) * .01 + .005)
cuts.append(min(len(x) / SR, tm[-1][1] + .4)); out, W, starts, pos, f = [], [], [], 0., int(.008 * SR)
for k in range(len(L)):
    s = x[int(cuts[k] * SR):int(cuts[k + 1] * SR)].copy(); s[:f] *= np.linspace(0, 1, f); s[-f:] *= np.linspace(1, 0, f); s = np.concatenate([s, np.zeros(int(g[k] * SR))]); starts.append(pos)
    W += [(w, t0 - cuts[k] + pos, t1 - cuts[k] + pos, k) for (w, n), (t0, t1) in zip(flat, tm) if n == k]; out.append(s); pos += len(s) / SR
y = np.concatenate(out); v = wave.open(os.path.join(a.dir, 'voice', 'vo.wav'), 'wb'); v.setparams((1, 2, SR, 0, 'NONE', '')); v.writeframes((np.clip(y, -1, 1) * 32767).astype('<i2').tobytes()); v.close()
write(W, starts, pos, source=how, voice='voice/vo.wav')
