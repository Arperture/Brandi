"""Generate a light backing track + sound design for the Brandi launch film.
Output: 48kHz stereo WAVs (music.wav, sfx.wav) via numpy only."""
import numpy as np, wave, sys, os
SR = 48000
DUR = 15.0
N = int(SR*DUR)
t = np.arange(N)/SR
out_dir = sys.argv[1]

def env(n, a, d, s, r, hold):
    """ADSR in samples."""
    e = np.zeros(n)
    i = 0
    a = int(a); d = int(d); r = int(r); hold = int(hold)
    e[:a] = np.linspace(0, 1, a)
    e[a:a+d] = np.linspace(1, s, d)
    e[a+d:a+d+hold] = s
    e[a+d+hold:a+d+hold+r] = np.linspace(s, 0, r)
    return e[:n]

def place(buf, sig, start_s, gain=1.0, pan=0.0):
    i = int(start_s*SR)
    n = min(len(sig), N-i)
    if n <= 0: return
    l = (1-pan)/2+0.5 if pan<0 else (1-pan)/2+0.5
    lg = np.sqrt(0.5*(1-pan)); rg = np.sqrt(0.5*(1+pan))
    buf[i:i+n,0] += sig[:n]*gain*lg*1.414
    buf[i:i+n,1] += sig[:n]*gain*rg*1.414

def lowpass(x, cutoff):
    # simple one-pole
    rc = 1/(2*np.pi*cutoff); dt = 1/SR; a = dt/(rc+dt)
    y = np.zeros_like(x); acc = 0.0
    # vectorised via lfilter-like recursion
    from functools import reduce
    y[0] = a*x[0]
    for k in range(1, len(x)):
        y[k] = y[k-1] + a*(x[k]-y[k-1])
    return y

def soft_tone(freq, dur, a=0.02, r=0.4, detune=0.4, harm=(1.0,0.35,0.12)):
    n = int(dur*SR); tt = np.arange(n)/SR
    sig = np.zeros(n)
    for k, g in enumerate(harm, start=1):
        sig += g*np.sin(2*np.pi*freq*k*tt)
        sig += g*0.6*np.sin(2*np.pi*(freq*k+detune)*tt)
    e = env(n, a*SR, 0.08*SR, 0.75, r*SR, n-(a+0.08+r)*SR)
    return sig*e/np.max(np.abs(sig)+1e-9)

# ---------- MUSIC: light, airy pad + pulse, D major, 100 BPM ----------
# The film cuts every 1.8 s (3 beats) from 1.6 s on, so chords change on the cuts.
music = np.zeros((N,2))
BPM = 100; beat = 60/BPM
chords = [
    (0.0,  [146.83, 220.0, 293.66, 369.99]),          # D    archive
    (1.6,  [123.47, 185.0, 246.94, 293.66]),          # Bm   nobody sees
    (3.4,  [98.0,   146.83, 196.0, 246.94]),          # G    share of voice
    (5.2,  [110.0,  164.81, 220.0, 277.18]),          # A    dashboard
    (7.0,  [123.47, 185.0, 246.94, 293.66]),          # Bm   write for people
    (8.8,  [98.0,   146.83, 196.0, 293.66]),          # G    structure for AI
    (10.6, [110.0,  164.81, 220.0, 329.63]),          # A    coil (lift)
    (12.4, [146.83, 220.0, 293.66, 369.99, 440.0]),   # D    lockup
]
END = 14.3
for idx, (st, notes) in enumerate(chords):
    nxt = chords[idx+1][0] if idx+1 < len(chords) else END
    dur = nxt - st + 0.5
    for j, f in enumerate(notes):
        pad = soft_tone(f, dur, a=0.3, r=0.8, detune=0.6, harm=(1.0, 0.25, 0.08))
        place(music, pad, st, gain=0.10, pan=(-0.35 + 0.2*j))
    sub = soft_tone(notes[0]/2, nxt-st+0.25, a=0.08, r=0.4, detune=0.0, harm=(1.0,))
    place(music, sub, st, gain=0.15, pan=0.0)
# soft plucked 8th-note pulse; grid offset 0.1 s so it lands on every cut
k = 0; tcur = 0.1
while tcur < 13.9:
    ch = [c for c in chords if c[0] <= tcur + 1e-6][-1][1]
    tones = [ch[1]*2, ch[2]*2, ch[3]*2, ch[2]*2]
    g = 0.03 + 0.02*min(1, tcur/7.0)
    if 10.6 <= tcur < 12.4: g = 0.03 + 0.03*(tcur-10.6)/1.8
    if tcur >= 12.4: g = 0.035
    pl = soft_tone(tones[k % 4], 0.34, a=0.004, r=0.24, detune=0.0, harm=(1.0, 0.2))
    place(music, pl, tcur, gain=g, pan=0.3*np.sin(k*1.7))
    k += 1; tcur += beat/2
fade_in = np.minimum(1, t/0.5); fade_out = np.clip((14.9 - t)/0.9, 0, 1)
music *= (fade_in*fade_out)[:,None]

# ---------- SFX ----------
sfx = np.zeros((N,2))
def whoosh(dur=0.35, f0=400, f1=1800, gain=1.0):
    n = int(dur*SR); tt = np.arange(n)/SR
    noise = np.random.default_rng(1).standard_normal(n)
    # band-ish: sweep via lowpass approximations: mix of filtered noise
    y = lowpass(noise, f1) - lowpass(noise, f0)
    e = np.sin(np.pi*tt/dur)**2
    return y*e/np.max(np.abs(y)+1e-9)*gain
def tick(freq=2200, dur=0.06):
    n = int(dur*SR); tt = np.arange(n)/SR
    s = np.sin(2*np.pi*freq*tt)*np.exp(-tt*90)
    return s/np.max(np.abs(s))
def thud(freq=110, dur=0.25):
    n = int(dur*SR); tt = np.arange(n)/SR
    s = np.sin(2*np.pi*(freq*np.exp(-tt*6)+40)*tt)*np.exp(-tt*14)
    return s/np.max(np.abs(s))
def chime(freq, dur=0.6):
    return soft_tone(freq, dur, a=0.005, r=0.45, detune=0.3, harm=(1.0,0.5,0.2))

F = 1/30.0  # event times are film frames (see src/world.ts)
def rise(dur, f0, f1):
    n = int(dur*SR); tt = np.arange(n)/SR
    s = np.sin(2*np.pi*(f0*tt + (f1-f0)*tt*tt/(2*dur)))*np.sin(np.pi*tt/dur)**1.5
    return s/np.max(np.abs(s))

# thread enters (f8): soft rising whoosh from the left
place(sfx, whoosh(0.9, 300, 1500), 8*F, gain=0.22, pan=-0.5)
# headline cadence ticks on every cut
for fr in [6, 48, 102, 156, 210, 264]:
    place(sfx, tick(1800, 0.05), fr*F, gain=0.16)
# card 1: slow pass f58-85, lit + settle
place(sfx, rise(0.9, 500, 900), 58*F, gain=0.045)
place(sfx, thud(140), 83*F, gain=0.34); place(sfx, chime(880), 84*F, gain=0.11)
# whip to card 2 (f102-111), slow pass f111-138, ring draws f112-148
place(sfx, whoosh(0.34, 500, 2600), 101*F, gain=0.34, pan=0.3)
place(sfx, rise(1.2, 600, 1150), 112*F, gain=0.055)
place(sfx, thud(150), 136*F, gain=0.3); place(sfx, chime(987.77), 137*F, gain=0.1)
place(sfx, tick(2900, 0.07), 148*F, gain=0.16)
# pull-back + travel to the dashboard
place(sfx, whoosh(0.8, 250, 1300), 156*F, gain=0.2)
# three cards snap together (land f173/177/181)
for i, fr in enumerate([173, 177, 181]):
    place(sfx, thud(150+22*i, 0.2), fr*F, gain=0.3, pan=-0.3+0.3*i)
    place(sfx, tick(2500+220*i), fr*F, gain=0.12, pan=-0.3+0.3*i)
# bar fills to 72% (f176-200)
place(sfx, rise(0.8, 400, 720), 176*F, gain=0.05)
place(sfx, tick(3000, 0.06), 200*F, gain=0.14)
# thread runs the top edge and turns down (f206-220)
place(sfx, whoosh(0.5, 400, 2200), 205*F, gain=0.26, pan=0.2)
# relay dive: five cards light in sequence; rise: they click into a column
for i, fr in enumerate([226.5, 234.3, 242.0, 249.8, 257.6]):
    place(sfx, tick(1500+150*i, 0.07), fr*F, gain=0.22)
    place(sfx, chime(440*(2**(i*2/12))), fr*F, gain=0.065)
place(sfx, whoosh(0.25, 300, 1200), 262*F, gain=0.14)
for i, fr in enumerate([271.8, 278.4, 285.0, 291.6, 298.3]):
    place(sfx, tick(2300-140*i, 0.05), (fr+8)*F, gain=0.15)
    place(sfx, thud(190-12*i, 0.12), (fr+8)*F, gain=0.12)
# cards recede, thread accelerates to centre (f318-338) and coils (f338-350)
place(sfx, whoosh(0.95, 250, 2400), 316*F, gain=0.4, pan=0.2)
place(sfx, rise(0.4, 700, 1400), 338*F, gain=0.07)
# loop swells to full weight (f350), navy stroke draws down (f353-367), cyan dot pops (f366)
place(sfx, thud(90, 0.4), 350*F, gain=0.45); place(sfx, chime(587.33, 0.9), 350*F, gain=0.13)
place(sfx, whoosh(0.5, 180, 800), 353*F, gain=0.22)
place(sfx, tick(3200, 0.08), 366*F, gain=0.3); place(sfx, chime(1174.66, 0.5), 366*F, gain=0.08)
# lockup: slab settles (f372), letters 60 ms apart (f378..388), magenta i-dot lands last (f394)
place(sfx, thud(120, 0.3), 373*F, gain=0.25)
for i in range(6):
    place(sfx, tick(2000+110*i, 0.04), (378+2*i)*F, gain=0.15, pan=-0.1+0.08*i)
place(sfx, thud(200, 0.15), 396*F, gain=0.28); place(sfx, tick(3400, 0.06), 396*F, gain=0.2)
# CTA chip springs in (f406)
place(sfx, thud(170, 0.2), 407*F, gain=0.3); place(sfx, chime(739.99, 0.7), 407*F, gain=0.1)
place(sfx, chime(1174.66, 1.0), 420*F, gain=0.045)

def write(path, buf):
    peak = np.max(np.abs(buf)); buf = buf/peak*0.89 if peak > 0.89 else buf
    data = (np.clip(buf, -1, 1)*32767).astype('<i2')
    with wave.open(path, 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(data.tobytes())
    print(path, 'peak', round(float(peak),3))
write(os.path.join(out_dir, 'music.wav'), music)
write(os.path.join(out_dir, 'sfx.wav'), sfx)
