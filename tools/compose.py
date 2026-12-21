"""Three small original nocturnes for OUR UNIVERSE, rendered locally.

This optional production tool needs Python 3.12, numpy, scipy, soundfile
(with MP3 support) and pyloudnorm. The web application uses only the final
recordings. No sampled instruments, internet calls or MIDI files are needed.

Run python tools/compose.py or supply one or more movement numbers.
"""

from pathlib import Path
import math
import sys

import numpy as np
import pyloudnorm as pyln
import soundfile as sf
from scipy import signal

RATE = 44100
TAU = math.tau
OUT = Path(__file__).resolve().parent.parent / "public" / "dedications"


def pitch(name):
    n = "C D EF G A B".index(name[0]) + 12 * (int(name[-1]) + 1)
    return 440 * 2 ** ((n + name.count("#") - name.count("b") - 69) / 12)


def smoothstep(x):
    x = x.clip(0, 1)
    return x * x * (3 - 2 * x)


def filt(x, cutoff, mode="lowpass", order=2):
    sos = signal.butter(order, cutoff, btype=mode, fs=RATE, output="sos")
    return signal.sosfilt(sos, x, axis=0).astype(np.float32)


def resonator(x, freq, q):
    b, a = signal.iirpeak(freq, q, fs=RATE)
    return signal.lfilter(b, a, x, axis=0).astype(np.float32)


class Studio:
    def __init__(self, number, durations, tail):
        self.number = number
        self.rng = np.random.default_rng(27901 + number)
        self.bars = np.r_[0.23, 0.23 + np.cumsum(durations)]
        self.length = round((self.bars[-1] + tail) * RATE)
        self.time = np.arange(self.length, dtype=np.float32) / RATE
        self.tracks = {name: np.zeros((self.length, 2), dtype=np.float32)
                       for name in ("felt", "lute", "harp", "strings", "taps")}

    def mix(self, key, mono, start, pan):
        i = max(0, round(RATE * start))
        n = min(len(mono), self.length - i)
        pan = np.clip(pan, -.93, .93)
        angle = (pan + 1) * TAU / 8
        self.tracks[key][i:i+n, 0] += math.cos(angle) * mono[:n]
        self.tracks[key][i:i+n, 1] += math.sin(angle) * mono[:n]

    def struck(self, key, note, start, dur, level, pan=0, bend=0):
        # The piano has coupled detuned strings, a felt hammer and a
        # slightly inharmonic overtone series. The lute has paired courses.
        freq = pitch(note)
        if key == "felt":
            stiffness = .000095 + .00009 * (freq / 700) ** 2
            release, attack, tau = .29, .008, 1.34 * (290 / freq)**.49
            amplitudes = [.96, .55, .32, .20, .088, .043, .023, .009, .009, .004]
            level *= np.clip((380 / freq) ** .18, .72, 1.3)
            pairs = [(-.00087, .53), (.00102, .47)]
        elif key == "lute":
            stiffness, release, attack, tau = .000032, .105, .0015, .48 * (320 / freq)**.28
            amplitudes = [.78, .70, .48, .25, .12, .092, .066, .052, .040, .027, .018]
            pairs = [(-.0015, .56), (.0017, .44)]
        else:
            stiffness, release, attack, tau = .000048, .445, .0038, .99 * (390 / freq)**.37
            amplitudes = [1, .38, .15, .043, .07, .04, .018, .008]
            pairs = [(0, 1)]
        t = self.time[:round(RATE * (dur + release))]
        phase = freq * (t + .00034 * (1 - np.exp(-t * 28)))
        if bend:
            phase += freq * (2**(bend / 12) - 1) * .042 * (1 - np.exp(-t / .042))
        if key == "lute":
            phase += freq * .00015 * np.sin(TAU * 5.4 * t) * smoothstep((t - .13) * 5)
        y = np.zeros_like(t)
        for k, amp in enumerate(amplitudes, 1):
            partial = k * math.sqrt(1 + stiffness * k**2)
            if partial * freq > 12000:
                break
            wave = np.zeros_like(t)
            for offset, gain in pairs:
                init = self.rng.uniform(-.24, .24) + k * .08
                wave += gain * np.sin((TAU * partial * (1 + offset)) * phase + init)
            decay = tau / (1 + .16 * (k - 1)**1.33)
            env = .44 * np.exp(-t / decay) + .56 * np.exp(-t * 2.3 / decay)
            y += amp * self.rng.uniform(.92, 1.08) * env * wave
        # A short filtered-noise transient, quieter than the pitched attack.
        strike = self.rng.standard_normal(round(RATE * .12), dtype=np.float32)
        hit = 760 if key == "felt" else 3200
        strike = filt(strike, (220, hit), "bandpass")
        y[:len(strike)] += .29 * strike * np.exp(-t[:len(strike)] * 95)
        envelope = smoothstep(t / attack) * (1 - smoothstep((t - dur) / release))
        self.mix(key, level * envelope * y, start, pan)

    def bow(self, note, start, dur, level, pan=0, solo=False):
        """Several players with different intonation, bow envelopes and vibrato."""
        f = pitch(note)
        attack = min(dur * .4, .21 if solo else .63)
        release = .38 if solo else .72
        size = 2 if solo else 4
        for n in range(size):
            offset = (n / (size - 1) - .5)
            base = f * 2**((offset * 8 + self.rng.uniform(-2, 2)) / 1200)
            speed = self.rng.uniform(4.53, 5.6)
            start_s = start + self.rng.uniform(-.027, .04)
            t = self.time[:round(RATE * (dur + release))]
            w = TAU * base
            phase = w * t + self.rng.uniform(0, TAU)
            phase += base * (.0038 / speed) * np.sin(TAU * speed * t + .3 * np.sin(7 * t) + n)
            phase += base * .00045 * np.sin(t * 4 + n)
            y = np.zeros_like(t)
            for i, a in enumerate((1, .47, .32, .19, .12, .08, .062, .043, .031), 1):
                y += a * np.sin(i * phase + self.rng.uniform(-.3, .3))
            y += .032 * self.rng.standard_normal(len(t), dtype=np.float32)
            envelope = smoothstep(t / attack) * (1 - smoothstep((t - dur) / release))
            swell = .75 + .23 * np.sin(math.pi * t / dur) + .055 * np.sin(t * 8.5 + n)
            self.mix("strings", (level / math.sqrt(size)) * envelope * y * swell,
                     start_s, pan + offset * (.23 if solo else .76))

    def chord(self, i, notes, volume):
        if not notes:
            return
        start, end = self.bars[i:i+2]
        for n, name in enumerate(notes.split()):
            self.bow(name, start - .12, end - start - .04, volume, [-.25, .19, .05][n])

    def line(self, i, voice, steps, events, volume, pan=0, legato=1):
        """Onsets are written in eighth notes. A slash is a grace slide."""
        start, end = self.bars[i:i+2]
        beat = (end - start) / steps
        seq = [(float(b), n) for b, n in (word.split(":") for word in events.split())]
        for j, (step, name) in enumerate(seq):
            length = ((seq[j + 1][0] if j + 1 < len(seq) else steps) - step) * beat
            slide = -1 if "/" in name else 0
            accent = 1.13 if "!" in name else .69 if "?" in name else 1
            name = name.strip("/!?")
            onset = start + step * beat + self.rng.uniform(-.013, .014)
            gain = volume * accent * self.rng.uniform(.93, 1.04)
            if voice == "strings":
                self.bow(name, onset - .05, length * legato, gain, pan, True)
            else:
                self.struck(voice, name, onset, length * legato, gain, pan, slide)

    def plucks(self, i, voice, notes, volume, spread, release):
        start, end = self.bars[i:i+2]
        seq = notes.split()
        for j, name in enumerate(seq):
            if name == "-":
                continue
            at = start + (end - start) * j / len(seq) + self.rng.uniform(-.009, .011)
            level = volume * (1.35 if j == 0 else 1.05 if j == len(seq)//2 else .84)
            pos = spread * np.clip(math.log2(pitch(name) / 260), -.85, .95)
            self.struck(voice, name, at, min(end - at + .14, release),
                        self.rng.uniform(.88, 1.09) * level, pos)

    def tap(self, start, low, level):
        t = self.time[:int(.42 * RATE)]
        f = 92 if low else 221
        tone = np.sin(TAU * f * (t + .003 * (1 - np.exp(-t * 70))))
        noise = filt(self.rng.standard_normal(len(t), dtype=np.float32), (340, 3200), "bandpass")
        out = (tone * np.exp(-t * 18) + (1 if low else 2) * noise * np.exp(-t * 45))
        self.mix("taps", level * out * smoothstep(t / .002), start, -.25 if low else .3)

    def finish(self, reverb):
        dry = np.zeros((self.length, 2), dtype=np.float32)
        sends = np.zeros_like(dry)
        settings = {
            "felt": (5700, .48, [(175, .22), (280, .25), (1330, .16)]),
            "lute": (6300, .36, [(152, .50), (410, .44), (1120, .26)]),
            "harp": (8400, .64, [(242, .32), (680, .28), (2000, .21)]),
            "strings": (2900, .89, [(295, .37), (520, .22), (940, .16)]),
            "taps": (3700, .24, []),
        }
        for key, raw in self.tracks.items():
            if not raw.any():
                continue
            hi, wet, body = settings[key]
            sound = filt(raw, hi)
            for hz, weight in body:
                sound += resonator(raw, hz, 4.2) * weight
            dry += sound
            sends += wet * sound
        # A stereo hall with distinct early reflections and a diffuse tail.
        for ch in range(2):
            t = self.time[:round((reverb + .35) * RATE)]
            noise = self.rng.standard_normal(len(t), dtype=np.float32)
            response = filt(noise, (130, 4700), "bandpass")
            response *= np.exp(-6.91 * t / reverb) * smoothstep((t - .018) / .075)
            response *= .68 / np.sqrt(np.sum(response**2))
            for early, gain in ((.021, .17), (.046, .125), (.064, .12), (.099, -.09)):
                response[round((early + self.rng.uniform(-.004, .004)) * RATE)] += gain
            feed = .78 * sends[:, ch] + .22 * sends[:, 1 - ch]
            dry[:, ch] += signal.fftconvolve(feed, response)[:self.length]
        result = filt(dry, 43, "highpass")
        result /= np.quantile(np.abs(result), .998) * 1.75
        result = np.tanh(result)
        fade = int(1.95 * RATE)
        result[-fade:] *= smoothstep(np.linspace(1, 0, fade))[:, None]
        meter = pyln.Meter(RATE)
        gain = min(10**((-18.2 - meter.integrated_loudness(result)) / 20),
                   .81 / np.max(np.abs(result)))
        result *= gain
        OUT.mkdir(exist_ok=True, parents=True)
        path = OUT / f"music-{self.number}.mp3"
        sf.write(path, result, RATE, subtype="MPEG_LAYER_III", bitrate_mode="CONSTANT",
                 compression_level=.49)
        check, rate = sf.read(path, dtype="float32")
        true_peak = 20 * np.log10(np.max(np.abs(signal.resample_poly(check, 4, 1, axis=0))))
        loudness = meter.integrated_loudness(check)
        print(f"{path.name}: {len(check)/rate:.2f} s, {loudness:.1f} LUFS, "
              f"{true_peak:.2f} dBTP, {path.stat().st_size} bytes", flush=True)
        assert rate == RATE and true_peak < -.45 and -21 < loudness < -16


def heartbeat():
    # F major, 6/8. The answer to the opening phrase comes back an octave up.
    s = Studio(1, [2.47, 2.44, 2.53, 2.68, 2.49, 2.47, 2.46, 2.62, 2.56,
                   2.59, 2.94, 3.24], 2.35)
    score = [
        ("F2 C3 A3 C4 A3 -",    "1.5:G4? 2:A4 3.5:C5! 5:A4", "", .73),
        ("E2 C3 G3 D4 G3 C4",   "0:G4 2.5:E4? 3:D4 4.5:E4?", "", .64),
        ("D2 A2 F3 C4 A3 F3",   "0:F4! 2:A4 3:C5 4.5:D5!", "D3 A3", .82),
        ("Bb2 F3 A3 D4 F3 -",   "0:C5 1:Bb4 2.5:A4 4:F4?", "Bb2 F3", .63),
        ("G2 D3 Bb3 F4 D4 Bb3", "0:G4 1.5:A4 2:Bb4 3:D5! 5:C5", "G3 D4", .82),
        ("A2 E3 C4 G4 E4 C4",   "0:Bb4? 1:A4 2:C5 4:G4", "A3 E4", .72),
        ("Bb2 F3 A3 C4 F4 D4",  "0:A4 1.5:C5 2:D5 3:F5! 5:E5?", "F3 Bb3 D4", .9),
        ("C3 G3 Bb3 D4 G3 -",   "0:D5 2:Bb4 3:G4 4.5:E4?", "E3 G3 C4", .71),
        ("A2 F3 C4 F4 C4 A3",   "0:A4 1.5:C5 2:F5! 3.5:C5 5:A4?", "F3 C4", .83),
        ("G2 D3 Bb3 F4 Bb3 D4", "0:G4 1.5:Bb4 3:A4 4.5:G4", "D3 G3 Bb3", .7),
        ("C2 G2 C3 G3 E4 Bb3",  "0:F4 1.5:G4 2:E4 3.5:D4 5:C4?", "G3 Bb3", .61),
        ("F2 C3 A3 C4 G4 -",    "0:F4! 2.5:A4? 3.15:C5? 3.9:F5?", "F3 A3", .52),
    ]
    for i, (notes, melody, strings, strength) in enumerate(score):
        s.plucks(i, "felt", notes, .44 * strength, .37, 2.1)
        s.line(i, "felt", 6, melody, strength, .08, 1.75)
        s.chord(i, strings, .137 * strength)
    s.finish(2.84)


def meeting():
    # D minor, 4/4. A lyrical lute answers the bowed bass.
    s = Studio(2, [3.63, 3.56, 3.62, 3.85, 3.57, 3.51, 3.56, 3.98, 3.93], 2.0)
    score = [
        ("D2 - A2 D3 - A2 F3 -", "0:D4 1:A3? 2.5:C#4? 3:D4! 5:E4 6:F4 7:G4?", "D3 A3", .72),
        ("C3 - F3 - A3 E3 F3 -", "0:A4/! 2:G4 2.6:F4? 3:G4 4:F4 5:E4? 6:C4", "C3 F3", .8),
        ("G2 - D3 Bb3 - D3 G3 -", "0:D4 1.5:G4 2.5:A4? 3:Bb4/! 5:A4 5.5:G4? 6:D4 7:E4?", "G2 D3 Bb3", .83),
        ("A2 - E3 - A3 E3 C#4 -", "0:F4 1:E4 2:D4 2.5:E4? 3:C#4 5:A3 7:C#4?", "A2 E3", .67),
        ("D2 A2 F3 E4 - A3 F3 -", "0:D4! 1.5:F4 2:G4? 3:A4 4.4:D5! 6:C5 7:A4?", "D3 F3 A3", .89),
        ("Bb2 - F3 - D4 F3 A3 -", "0:Bb4 1:A4 1.5:G4? 2:F4 3:D4 5:F4 6:G4 7:A4?", "Bb2 F3", .71),
        ("G2 D3 G3 Bb3 - D3 F3 -", "0:Bb4/ 1.5:D5 3:C5 4:Bb4 5:A4 5.5:Bb4? 6:G4", "G2 D3 Bb3", .81),
        ("A2 - E3 A3 Bb3 - C#4 -", "0:F4 1:E4? 2:D4 3.5:C#4 5:Bb3 6:A3 7:C#4?", "E3 A3", .66),
        ("D2 A2 D3 F3 - A3 - -", "0:D4! 2.8:A3? 3.5:D4? 4:A4? 4.4:D5?", "D3 F3 A3", .56),
    ]
    for i, (notes, melody, strings, strength) in enumerate(score):
        s.plucks(i, "harp", notes, strength * .52, .38, 1.83)
        s.line(i, "lute", 8, melody, strength * .95, .12, 1.02)
        s.chord(i, strings, .145 * strength)
        if 0 < i < 8:
            t = s.bars[i]
            eighth = (s.bars[i+1] - t) / 8
            for offset, vol in [(0, .144), (3, .055), (4, .093), (6.5, .049)]:
                s.tap(t + offset * eighth, offset in (0, 4), vol)
    s.finish(2.35)


def stardance():
    # D major, 3/4. Harp bell figures and floating bowed counterpoint.
    s = Studio(3, [2.61, 2.59, 2.56, 2.71, 2.55, 2.53, 2.66, 2.77, 2.66,
                   2.78, 3.1, 3.25], 2.96)
    score = [
        ("D2 A2 D3 F#3 A3 D4", "0:F#4 2:A4 3:D5 4:E5?", "", .76),
        ("F#2 C#3 A3 C#4 F#4 A3", "0:C#5! 1:A4? 2:F#4 4:E4", "", .69),
        ("B2 F#3 B3 D4 F#4 B3", "0:D4 2:F#4 4:B4", "0:D4 3:F#4", .79),
        ("G2 D3 B3 D4 A4 G4", "0:A4 1:G4? 2:D4 4:B3", "0:G4 2:F#4 4:D4", .7),
        ("E2 B2 E3 G3 D4 F#4", "0:G4! 2:B4 4:E5", "0:E4 2:G4 4:B4", .82),
        ("A2 E3 G3 D4 C#4 E4", "0:D5 1:C#5 2:A4 3:G4? 4:E4", "0:A4 3:E4", .72),
        ("F#2 C#3 A3 C#4 E4 F#4", "0:F#4 2:C#5 4:E5", "0:F#4 2:A4 4:C#5", .81),
        ("B2 F#3 B3 D4 F#4 A4", "0:D5! 1:B4? 2:F#4 4:D4", "0:D5 2:B4 4:F#4", .87),
        ("G2 D3 B3 G4 D4 B3", "0:G4 1:B4 2:D5 3:A5! 5:G5?", "0:G4 3:A4", .86),
        ("E2 B2 G3 D4 B3 G3", "0:F#5 1:E5 2:B4 4:G4", "0:B4 2:G4 4:E4", .77),
        ("A2 E3 A3 G4 E4 C#4", "0:D5 1.5:C#5 3:E5 4:A4", "0:D4 2:C#4 4:E4", .64),
        ("D2 A2 D3 F#3 A3 -", "0:D4! 1:F#4 2:A4 2.8:D5? 3.5:E5? 4.2:F#5?", "0:D4", .59),
    ]
    for i, (notes, harp, counter, strength) in enumerate(score):
        s.plucks(i, "felt", notes, strength * .48, .34, 1.85)
        s.line(i, "harp", 6, harp, strength * .92, .18, 1.67)
        if counter:
            s.line(i, "strings", 6, counter, .19 * strength, -.22, .92)
            s.chord(i, " ".join(notes.split()[0:2]), .117 * strength)
    s.finish(3.38)


if __name__ == "__main__":
    for which in sys.argv[1:] or ["1", "2", "3"]:
        {"1": heartbeat, "2": meeting, "3": stardance}[which]()
