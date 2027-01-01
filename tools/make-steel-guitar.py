# Erzeugt sounds/acoustic_guitar_steel-mp3/ (seit 0.87.0): Stahlsaiten-Klang der Western-Gitarre.
# Ganz gerechnet, ohne fremde Aufnahmen – deshalb hängt keine fremde Lizenz daran (Ziel App Store).
# Verfahren: Saiten-Modell nach Karplus und Strong. Ein kurzer Anschlag läuft in einer Schleife um, die genau so lang
# ist wie eine Schwingung, und verliert bei jedem Umlauf etwas Höhe. Dazu Anschlagstelle, zwei leicht verschiedene
# Schwingungsrichtungen (lebendiges Ausklingen) und drei Resonanzen des Korpus.
# Aufruf (nur Windows, MP3 schreibt Windows selbst):  python tools/make-steel-guitar.py <leerer Arbeitsordner> [nur-wav]
import array, math, os, random, sys, wave

RATE = 44100
NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B']
LOW, HIGH = 40, 79     # klingend E2 – G5 wie beim Nylon-Klang
SECONDS = 3.2


def hz(m):
    return 440 * 2 ** ((m - 69) / 12)


def string(f, t60, damp, seed, n):
    """Eine Saite: f = Tonhöhe, t60 = Sekunden bis fast still, damp = Höhenverlust je Umlauf (0 … 0,5)"""
    w = 2 * math.pi * f / RATE
    # Verzögerung des Tiefpasses y = (1-damp)·x + damp·x[-1] beim Grundton herausrechnen, sonst klingt der Ton zu tief
    lag = math.atan2(damp * math.sin(w), (1 - damp) + damp * math.cos(w)) / w
    gain = math.sqrt((1 - damp) ** 2 + damp ** 2 + 2 * damp * (1 - damp) * math.cos(w))
    period = RATE / f - lag
    size = int(period - 0.3)
    frac = period - size
    ap = math.sin((1 - frac) * w / 2) / math.sin((1 + frac) * w / 2)   # Allpass für den Bruchteil, beim Grundton genau
    rho = 10 ** (-3 / (f * t60)) / gain
    rnd = random.Random(seed)
    # Plektrum: kurzer Knick in der Saite (Dreieck) und etwas Rauschen vom Anreißen
    burst, last = [], 0.0
    for i in range(size):
        last += 0.55 * (rnd.uniform(-1, 1) - last)
        burst.append(last)
    mean = sum(burst) / size
    burst = [v - mean for v in burst]
    pick = max(1, round(size * 0.16))   # Anschlagstelle: ein Sechstel der Saite, nahe am Schallloch
    line = [burst[i] - 0.9 * burst[i - pick] for i in range(size)]
    saw = [(1 - 2 * i / size) for i in range(size)]
    line = [0.62 * a + 0.5 * (b - saw[i - pick]) for i, (a, b) in enumerate(zip(line, saw))]
    out = [0.0] * n
    k, x1, ax1, ay1 = 0, 0.0, 0.0, 0.0
    for i in range(n):
        v = line[k]
        out[i] = v
        lp = ((1 - damp) * v + damp * x1) * rho
        x1 = v
        y = ap * lp + ax1 - ap * ay1
        ax1, ay1 = lp, y
        line[k] = y
        k += 1
        if k == size:
            k = 0
    return out


def peak(x, f, q, gain):
    """Resonanz des Korpus: Bandpass bei f, mit gain dazugemischt"""
    w = 2 * math.pi * f / RATE
    al = math.sin(w) / (2 * q)
    b0, a0, a1, a2 = al, 1 + al, -2 * math.cos(w), 1 - al
    b0, a1, a2 = b0 / a0, a1 / a0, a2 / a0
    x1 = x2 = y1 = y2 = 0.0
    out = []
    for v in x:
        y = b0 * (v - x2) - a1 * y1 - a2 * y2
        x2, x1, y2, y1 = x1, v, y1, y
        out.append(v + gain * y)
    return out


def tone(m):
    f, n = hz(m), int(RATE * SECONDS)
    t60 = 7.5 * 2 ** (-(m - 40) / 22)          # tiefe Saiten klingen länger
    damp = 0.16 + 0.10 * (79 - m) / 39         # umsponnene tiefe Saiten etwas dunkler je Umlauf
    a = string(f * 2 ** (0.6 / 1200), t60, damp, 100 + m, n)
    b = string(f * 2 ** (-0.8 / 1200), t60 * 0.45, damp + 0.06, 300 + m, n)
    x = [0.68 * p + 0.32 * q for p, q in zip(a, b)]
    for fr, q, g in ((105, 9, 1.1), (205, 11, 0.9), (410, 7, 0.5)):
        x = peak(x, fr, q, g)
    # oberste Schärfe weg, erste Millisekunde weich einblenden, am Ende ausblenden
    last, al = 0.0, 1 - math.exp(-2 * math.pi * 6500 / RATE)
    end = int(0.25 * RATE)
    for i in range(n):
        last += al * (x[i] - last)
        x[i] = last * min(1, i / 60) * min(1, (n - i) / end)
    loud = math.sqrt(sum(v * v for v in x[2000:24000]) / 22000)
    # so laut wie der Nylon-Klang: abcjs verstärkt dreifach, ein Akkord aus sechs Saiten darf nicht übersteuern
    g = min((0.034 - 0.012 * (m - 40) / 39) / loud, 0.14 / max(abs(v) for v in x))
    return [v * g for v in x]


def main(work, only_wav):
    wavs = os.path.join(work, 'wav')
    os.makedirs(wavs, exist_ok=True)
    for m in range(LOW, HIGH + 1):
        x = tone(m)
        with wave.open(os.path.join(wavs, f'{NAMES[m % 12]}{m // 12 - 1}.wav'), 'w') as w:
            w.setnchannels(1); w.setsampwidth(2); w.setframerate(RATE)
            w.writeframes(array.array('h', [round(v * 32767) for v in x]).tobytes())
    if only_wav:
        return
    here = os.path.dirname(os.path.abspath(__file__))
    src = open(os.path.join(here, 'make-trumpet.py'), encoding='utf-8').read().replace('\nmain(sys.argv[1], sys.argv[2])', '')
    mp3 = {}
    exec(compile(src, 'make-trumpet.py', 'exec'), mp3)   # Helfer zum MP3-Schreiben (transcode, gapless)
    dst = os.path.join(here, '..', 'sounds', 'acoustic_guitar_steel-mp3')
    mp3['transcode'](wavs, dst, 'mp3', work)
    for name in os.listdir(wavs):
        with wave.open(os.path.join(wavs, name)) as w:
            mp3['gapless'](os.path.join(dst, name.replace('.wav', '.mp3')), w.getnframes())


main(sys.argv[1], len(sys.argv) > 2)
