# Rechnet zwei Glocken-Klänge für das Weihnachts-Orchester (seit 0.107.0), ganz ohne fremde Aufnahmen:
#   sounds/glockenspiel-mp3/       Glöckchen, klingend C5–C8 (MIDI 72–108)
#   sounds/percussion-mp3/B5.mp3   Schlittenglocken (Ton 83 im Schlagzeug)
# Aufruf (nur Windows, MP3 schreibt Windows selbst): python tools/make-bells.py <leerer Arbeitsordner>
import array, math, os, random, sys, wave

RATE = 44100
NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B']
LOW, HIGH = 72, 108


def ring(out, start, hz, amp, t60, attack=0.0008, phase=0.0):
    """Ausklingender Sinuston (Zeiger-Drehung statt sin() je Messwert, das ist viel schneller)"""
    if hz > RATE * 0.45:
        return
    i0, n = int(start * RATE), min(len(out) - int(start * RATE), int(t60 * 1.15 * RATE))
    decay = 10 ** (-3 / (t60 * RATE))
    c, s = math.cos(2 * math.pi * hz / RATE) * decay, math.sin(2 * math.pi * hz / RATE) * decay
    x, y, rise = amp * math.cos(phase), amp * math.sin(phase), max(1, int(attack * RATE))
    for i in range(n):
        out[i0 + i] += y * (i / rise if i < rise else 1)
        x, y = x * c - y * s, x * s + y * c


def glock(m):
    """Glöckchen: Obertöne eines schwingenden Metallstabs (1 : 2,756 : 5,404 : 8,933), die hohen verklingen schnell"""
    f, out = 440 * 2 ** ((m - 69) / 12), [0.0] * int(2.4 * RATE)
    long = 2.2 * 2 ** (-(m - 72) / 30)
    for ratio, amp, t in ((1, 1, 1), (1.0015, 0.25, 0.9), (2.756, 0.32, 0.34), (5.404, 0.16, 0.13), (8.933, 0.07, 0.05)):
        ring(out, 0, f * ratio, amp, long * t)
    return level(out, 0.30)


def sleigh():
    """Ein Ruck am Schellenband: viele kleine Glöckchen, jedes etwas anders gestimmt, klirren kurz nacheinander"""
    rnd, out = random.Random(24), [0.0] * int(0.9 * RATE)
    bells = [rnd.uniform(2500, 4300) for _ in range(22)]
    for wave_at, strength in ((0, 1), (0.055, 0.35)):   # Ruck und leises Nachklirren
        for f in bells:
            at, a = wave_at + abs(rnd.gauss(0, 0.011)), strength * rnd.uniform(0.4, 1)
            for ratio, amp, t in ((1, 0.7, 0.42), (1.52, 0.8, 0.34), (2.31, 0.6, 0.24), (3.17, 0.35, 0.16)):
                ring(out, at, f * ratio * rnd.uniform(0.99, 1.01), a * amp, t * rnd.uniform(0.7, 1.1), phase=rnd.uniform(0, 6))
    return level(out, 0.30)


def level(x, peak):
    g, fade = peak / max(abs(v) for v in x), int(0.03 * RATE)
    return [v * g * min(1, (len(x) - i) / fade) for i, v in enumerate(x)]


def save(path, x):
    with wave.open(path, 'w') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(RATE)
        w.writeframes(array.array('h', [round(v * 32767) for v in x]).tobytes())


def helpers():
    here = os.path.dirname(os.path.abspath(__file__))
    src = open(os.path.join(here, 'make-trumpet.py'), encoding='utf-8').read().replace('\nmain(sys.argv[1], sys.argv[2])', '')
    mp3 = {}
    exec(compile(src, 'make-trumpet.py', 'exec'), mp3)   # Helfer zum MP3-Schreiben (transcode, gapless)
    return here, mp3


def main(work):
    here, mp3 = helpers()
    for folder, tones in (('glockenspiel', [(f'{NAMES[m % 12]}{m // 12 - 1}', lambda m=m: glock(m)) for m in range(LOW, HIGH + 1)]), ('percussion', [('B5', sleigh)])):
        wavs, dst = os.path.join(work, folder), os.path.join(here, '..', 'sounds', folder + '-mp3')
        os.makedirs(wavs, exist_ok=True)
        for name, make in tones:
            save(os.path.join(wavs, name + '.wav'), make())
        mp3['transcode'](wavs, dst, 'mp3', work)
        for name, _ in tones:
            with wave.open(os.path.join(wavs, name + '.wav')) as w:
                mp3['gapless'](os.path.join(dst, name + '.mp3'), w.getnframes())


if __name__ == '__main__':
    main(sys.argv[1])
