"""Write a 48 kHz stereo chiptune. The score is [start in seconds, BPM, MIDI root, energy].
A new section restarts the rhythm exactly on its cut. Energy 0 leaves room for a reaction.
"""
import json, sys, wave
import numpy as np
SR = 48000
job=json.load(open(sys.argv[1],encoding='utf8'))
score,D=job.get('score'),job['dur']
if not score or score[0][0]!=0:
    sys.exit("ERROR: TIMELINE.score must start at 0")
for j,(t,bpm,root,energy) in enumerate(score):
    if not (0 <= t < D and (not j or t>score[j-1][0]) and 40<=bpm<=240 and 24<=root<=60 and energy in range(4)):
        sys.exit("ERROR: check score row "+str(j+1))

N = int(round(D * SR))
L = np.zeros((N + SR * 3, 2))
B = np.zeros(N + SR * 3)
K = np.zeros(N + SR * 3)
rng = np.random.default_rng(7)
f = lambda m: 440 * 2 ** ((m - 69) / 12)

# Band-limit a pulse by adding only harmonics below 15 kHz.
def pulse(m, d, duty=0.5, vib=0, slide=0):
    n = int(d * SR)
    t = np.arange(n) / SR
    fr = f(m) * 2 ** ((slide * np.exp(-t * 40) + vib * np.sin(2 * np.pi * 6 * t) * np.clip(t * 6 - 0.6, 0, 1)) / 12)
    p = np.cumsum(fr) / SR
    y = np.zeros(n)
    fm = f(m + max(0, slide))
    h = 1
    while h * fm < 15000 and h < 40:
        y += np.sin(2 * np.pi * h * p) * np.sin(np.pi * h * duty) * 2 / (np.pi * h)
        h += 1
    return y

# Quantised triangle and a soft sine under it.
def tri(m, d, slide=0):
    n = int(d * SR)
    t = np.arange(n) / SR
    p = np.cumsum(f(m) * 2 ** (slide * np.exp(-t * 30) / 12)) / SR
    y = 4 * np.abs(p % 1 - 0.5) - 1
    return np.round(y * 7.5) / 7.5 * 0.8 + np.sin(2 * np.pi * p) * 0.5

def env(y, a=0.002, dc=0.12, s=0.0, r=0.02):
    n = len(y)
    t = np.arange(n) / SR
    e = np.minimum(1, t / a) * (s + (1 - s) * np.exp(-t / dc))
    k = min(n, int(r * SR))
    e[-k:] *= np.linspace(1, 0, k)
    return y * e

def put(b, t, y, g=1, pan=0):
    k = int(round(t * SR))
    if k < 0 or k >= len(b):
        return
    n = min(len(b) - k, len(y))
    if b.ndim == 1:
        b[k:k + n] += y[:n] * g
    else:
        b[k:k + n] += y[:n, None] * g * np.array([min(1, 1 - pan), min(1, 1 + pan)])

def noise(d, dc, band, hold=1):
    n = int(d * SR)
    x = np.repeat(rng.uniform(-1, 1, n // hold + 1), hold)[:n]
    taps = np.array([-1, 2, -1]) * 0.5 if band == 'hat' else np.r_[np.ones(4), np.zeros(2), -np.ones(4)] * 0.23
    return env(np.convolve(x, taps, 'same'), 0.001, dc)

def kick(d=0.28):
    n = int(d * SR)
    t = np.arange(n) / SR
    return np.sin(2 * np.pi * (46 * t + 150 / 38 * (1 - np.exp(-t * 38)))) * np.exp(-t * 13) * np.minimum(1, t / 0.0015)

def snare():
    x = noise(0.2, 0.06, 'snare', 2) * 1.1
    x[:int(0.1 * SR)] += env(tri(57, 0.1, 7), 0.001, 0.04) * 0.5
    return x
SIDE = np.ones(N + SR * 3)

# Briefly dip the other voices under the kick drum.
def dokick(t, g=1):
    put(K, t, kick(), g)
    k = int(t * SR)
    n = int(0.16 * SR)
    k2 = min(len(SIDE), k + n)
    if k >= 0:
        SIDE[k:k2] = np.minimum(SIDE[k:k2], (1 - 0.6 * g * np.exp(-np.arange(n) / SR / 0.055))[:k2 - k])
MIN = [0, 3, 7, 12]
MAJ = [0, 4, 7, 12]

# Sixteenth notes. Roll the chord left and right, then add bass, stabs and drums.
def section(t0, t1, bpm, root, prog, dr=1, arp=1, lead=None, bass=1, up=0, stab=0):
    b = 60 / bpm
    s = b / 4
    for q in range(int(np.ceil((t1 - t0) / s - 1e-06))):
        t = t0 + q * s
        r, ch = prog[q // 8 % len(prog)]
        r = root + r + up * (q // 16)
        c = MIN if ch == 'm' else MAJ
        if arp:
            o = [0, 1, 2, 3, 2, 1, 2, 3][q % 8]
            put(L, t, env(pulse(r + 24 + c[o], s * 0.95, 0.25 if arp < 2 else 0.125), 0.002, 0.07, 0.15), (0.13 if q % 4 else 0.19) * min(arp, 1.3), 0.35 if q % 2 else -0.35)
        if bass:
            pat = [1, 0, 0, 1, 0, 0, 1, 0] if bass == 1 else [1, 0, 1, 1, 0, 1, 1, 0] if bass == 2 else [1, 1, 1, 1, 1, 1, 1, 1]
            if pat[q % 8]:
                put(B, t, env(tri(r + (12 if bass > 1 and q % 8 in (3, 6) else 0), s * 1.7, 2), 0.002, 0.16, 0.35), 0.42)
        if stab and q % 16 in (0, 6, 12):
            for x, p in ((c[0], -0.2), (c[1], 0.2), (c[2], 0)):
                put(L, t, env(pulse(r + 12 + x, s * 1.6, 0.5), 0.002, 0.09, 0.1), 0.09 * stab, p)
        if dr:
            if q % 4 == 0 if dr >= 2 else q % 16 in (0, 10):
                dokick(t, 0.95)
            if q % 8 == 4:
                put(L, t, snare(), 0.3 if dr < 3 else 0.36, 0.05)
            if dr >= 2 and q % 2 == 0 or q % 4 == 2:
                put(L, t, noise(0.05, 0.018 if q % 4 else 0.035, 'hat'), 0.1 if q % 4 != 2 else 0.16, 0.25)
            if dr >= 3 and q % 16 >= 14:
                put(L, t, snare(), 0.18, -0.1)
    if lead:
        for st, ln, m in lead:
            t = t0 + st * s
            if t < t1 - 0.02:
                put(L, t, env(pulse(root + m, ln * s * 0.95, 0.5, 0.25, 1.5), 0.004, 0.35, 0.45, 0.03), 0.135, 0)
                put(L, t + s * 1.5, env(pulse(root + m, ln * s * 0.8, 0.25), 0.004, 0.2, 0.2, 0.03), 0.04, 0.6)
    return b

# Two answering phrases, then a higher reply. The final beat can stand alone.
phrases = [
    [(0, 2, 31), (3, 1, 27), (4, 3, 24), (8, 2, 26), (10, 2, 27)],
    [(0, 3, 24), (4, 2, 31), (7, 1, 34), (8, 3, 36)],
    [(0, 2, 36), (2, 1, 34), (4, 3, 31), (8, 3, 39), (12, 2, 36)]
]
for j,(start,bpm,root,energy) in enumerate(score):
    end=score[j+1][0] if j+1<len(score) else D
    if energy==0:
        put(B,start,env(tri(root,.31,4),.002,.09),.45)
        put(L,start,env(pulse(root+24,.24,.5,0,-4),.003,.075),.19)
        continue
    section(start,end,bpm,root,[(0,'m'),(-4,'M'),(3,'M'),(-2,'M')],
            dr=energy,arp=.7+energy*.2,lead=phrases[2 if energy==3 else j%2],
            bass=energy,stab=.8 if energy>1 else 0)

# A short stereo room, via FFT convolution, then soften the high end.
wet=np.exp(-np.arange(SR//2)/SR/.11)*rng.normal(size=SR//2)
wet=np.convolve(wet,np.ones(7)/7,'same')
wet/=np.linalg.norm(wet)
size=1 << (N+len(wet)-2).bit_length()
for c in (0,1):
    room=np.fft.irfft(np.fft.rfft(L[:N,c],size)*np.fft.rfft(np.roll(wet,611*c),size),size)
    L[:N,c]=np.convolve(L[:N,c]+.16*room[:N],[.18,.64,.18],'same')
Y=(L[:N]+.95*B[:N,None])*SIDE[:N,None]+.62*K[:N,None]
Y=np.tanh(Y*1.5)/1.5
k=min(N,int(.05*SR))
Y[-k:]*=np.linspace(1,0,k)[:,None]
with wave.open(job['out'],'wb') as out:
    out.setparams((2,2,SR,0,'NONE',''))
    out.writeframes(np.rint(Y*32767).astype('<i2').tobytes())
print(f"music.wav  {N/SR:.3f} s, 48 kHz stereo, peak {np.abs(Y).max():.3f}")
print("BPM  "+" -> ".join(f"{row[1]:.1f}" for row in score))
