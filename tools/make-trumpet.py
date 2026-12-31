# Rechnet aus dem Trompetenklang der Sammlung Fluid R3 GM zwei Klang-Sätze (seit 0.85.0):
#   sounds/trumpet-mp3/     ausgeglichene Trompete (scharfe Töne an die anderen angepasst)
#   sounds/flugelhorn-mp3/  Flügelhorn-ähnlich: dazu dunkler und mit weicherem Anfang
# Aufruf (nur Windows, MP3 liest und schreibt Windows selbst):
#   python tools/make-trumpet.py <Ordner mit den 28 Original-MP3> <leerer Arbeitsordner>
# Originale: git show v0.84.2:sounds/trumpet-mp3/C4.mp3 usw. – nie die schon bearbeiteten Dateien noch einmal rechnen.
import array, math, os, subprocess, sys, wave

RATE = 44100
NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B']
# Anteil der Energie über 2 kHz in Prozent, gemessen an den Originalen (MIDI 52–79)
SHARP = [3, 4, 5, 4, 6, 6, 8, 8, 14, 14, 27, 27, 27, 46, 39, 10, 19, 17, 17, 20, 21, 19, 19, 17, 14, 27, 26, 22]
TARGET = 0.06

TRANSCODE = r'''
param($from, $to, $kind)
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null=[Windows.Media.Transcoding.MediaTranscoder,Windows.Media.Transcoding,ContentType=WindowsRuntime]
$null=[Windows.Media.MediaProperties.MediaEncodingProfile,Windows.Media.MediaProperties,ContentType=WindowsRuntime]
$null=[Windows.Media.MediaProperties.AudioEncodingProperties,Windows.Media.MediaProperties,ContentType=WindowsRuntime]
$null=[Windows.Storage.StorageFile,Windows.Storage,ContentType=WindowsRuntime]
$null=[Windows.Storage.StorageFolder,Windows.Storage,ContentType=WindowsRuntime]
$m=[System.WindowsRuntimeSystemExtensions].GetMethods() | ? { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 }
$op=($m | ? { $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' })[0]
$ap=($m | ? { $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncActionWithProgress`1' })[0]
function Get-Done($o,$t) { $k=$op.MakeGenericMethod($t).Invoke($null,@($o)); $null=$k.Wait(20000); $k.Result }
$dir=Get-Done ([Windows.Storage.StorageFolder]::GetFolderFromPathAsync($to)) ([Windows.Storage.StorageFolder])
$tr=New-Object Windows.Media.Transcoding.MediaTranscoder
foreach ($f in Get-ChildItem $from -File) {
  $src=Get-Done ([Windows.Storage.StorageFile]::GetFileFromPathAsync($f.FullName)) ([Windows.Storage.StorageFile])
  $q=[Windows.Media.MediaProperties.AudioEncodingQuality]::High
  if ($kind -eq 'wav') { $p=[Windows.Media.MediaProperties.MediaEncodingProfile]::CreateWav($q); $p.Audio=[Windows.Media.MediaProperties.AudioEncodingProperties]::CreatePcm(44100,1,16) }
  else { $p=[Windows.Media.MediaProperties.MediaEncodingProfile]::CreateMp3($q); $p.Audio=[Windows.Media.MediaProperties.AudioEncodingProperties]::CreateMp3(44100,1,80000) }
  $dst=Get-Done ($dir.CreateFileAsync($f.BaseName + '.' + $kind,[Windows.Storage.CreationCollisionOption]::ReplaceExisting)) ([Windows.Storage.StorageFile])
  $r=Get-Done ($tr.PrepareFileTranscodeAsync($src,$dst,$p)) ([Windows.Media.Transcoding.PrepareTranscodeResult])
  if (-not $r.CanTranscode) { Write-Error "$($f.Name): $($r.FailureReason)"; exit 1 }
  $null=$ap.MakeGenericMethod([double]).Invoke($null,@($r.TranscodeAsync())).Wait(20000)
}
'''


def transcode(src, dst, kind, work):
    ps = os.path.join(work, 'transcode.ps1')
    open(ps, 'w', encoding='utf-8-sig').write(TRANSCODE)
    os.makedirs(dst, exist_ok=True)
    subprocess.run(['powershell', '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', ps, os.path.abspath(src), os.path.abspath(dst), kind], check=True)


def biquad(x, b0, b1, b2, a0, a1, a2):
    b0, b1, b2, a1, a2 = b0 / a0, b1 / a0, b2 / a0, a1 / a0, a2 / a0
    out, x1, x2, y1, y2 = [], 0.0, 0.0, 0.0, 0.0
    for v in x:
        y = b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2
        x2, x1, y2, y1 = x1, v, y1, y
        out.append(y)
    return out


# Formeln wie BiquadFilterNode im Browser
def highshelf(x, hz, db):
    A, w = 10 ** (db / 40), 2 * math.pi * hz / RATE
    c, s = math.cos(w), 2 * math.sqrt(A) * math.sin(w) / 2 * math.sqrt(2)
    return biquad(x, A * ((A + 1) + (A - 1) * c + s), -2 * A * ((A - 1) + (A + 1) * c), A * ((A + 1) + (A - 1) * c - s),
                  (A + 1) - (A - 1) * c + s, 2 * ((A - 1) - (A + 1) * c), (A + 1) - (A - 1) * c - s)


def lowpass(x, hz, qdb):
    w = 2 * math.pi * hz / RATE
    c, al = math.cos(w), math.sin(w) / (2 * 10 ** (qdb / 20))
    return biquad(x, (1 - c) / 2, 1 - c, (1 - c) / 2, 1 + al, -2 * c, 1 - al)


def loud(x):
    part = x[8000:40000]
    return math.sqrt(sum(v * v for v in part) / len(part))


def crc16(data):
    c = 0
    for b in data:
        c ^= b
        for _ in range(8):
            c = (c >> 1) ^ 0xA001 if c & 1 else c >> 1
    return c


def gapless(path, samples):
    """MP3 beginnt immer mit rund 25 ms Leerlauf. Ein Info-Rahmen (wie von LAME) nennt ihn, dann überspringt ihn der Browser."""
    d = open(path, 'rb').read()
    if d[:3] == b'ID3':
        d = d[10 + ((d[6] << 21) | (d[7] << 14) | (d[8] << 7) | d[9]):]
    assert d[0] == 0xFF and d[1] & 0xE0 == 0xE0, path
    head, frames, i = d[:4], 0, 0
    while i + 4 <= len(d) and d[i] == 0xFF and d[i + 1] & 0xE0 == 0xE0:
        i += 144 * 80000 // RATE + (d[i + 2] >> 1 & 1)
        frames += 1
    d, size = d[:i], 144 * 80000 // RATE
    delay = 1158   # gemessen: so beginnen die Töne wie in den Originalen
    pad = max(0, min(4095, frames * 1152 - delay - samples))
    tag = bytes([head[0], head[1], head[2] & 0xFD, head[3]]) + bytes(17) + b'Info' + (15).to_bytes(4, 'big') + frames.to_bytes(4, 'big') + (len(d) + size).to_bytes(4, 'big')
    tag += bytes(k * 255 // 99 for k in range(100)) + (0).to_bytes(4, 'big') + b'LAME3.100' + bytes([1, 0]) + bytes(8) + bytes([0, 80])
    tag += ((delay << 12) | pad).to_bytes(3, 'big') + bytes(4) + (len(d) + size).to_bytes(4, 'big') + crc16(d).to_bytes(2, 'big')
    tag += crc16(tag).to_bytes(2, 'big')
    open(path, 'wb').write(tag + bytes(size - len(tag)) + d)


def main(orig, work):
    wavs = os.path.join(work, 'wav')
    transcode(orig, wavs, 'wav', work)
    for kind in ('trumpet', 'flugelhorn'):
        os.makedirs(os.path.join(work, kind), exist_ok=True)
    for m in range(52, 80):
        name = f'{NAMES[m % 12]}{m // 12 - 1}.wav'
        with wave.open(os.path.join(wavs, name)) as w:
            assert w.getnchannels() == 1 and w.getframerate() == RATE and w.getsampwidth() == 2, name
            x = [v / 32768 for v in array.array('h', w.readframes(w.getnframes()))]
        h = SHARP[m - 52] / 100
        db = max(-18, min(0, 10 * math.log10(TARGET * (1 - h) / ((1 - TARGET) * h))))
        even = highshelf(x, 1900, db)
        soft = lowpass(even, 1500, -3)
        n = int(0.045 * RATE)
        soft = [v * min(1, i / n) for i, v in enumerate(soft)]
        for kind, y in (('trumpet', even), ('flugelhorn', soft)):
            g = loud(x) / loud(y)   # gleich laut wie das Original
            g = min(g, 0.95 / max(abs(v) for v in y))
            with wave.open(os.path.join(work, kind, name), 'w') as w:
                w.setnchannels(1); w.setsampwidth(2); w.setframerate(RATE)
                w.writeframes(array.array('h', [round(v * g * 32767) for v in y]).tobytes())
    root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'sounds')
    for kind in ('trumpet', 'flugelhorn'):
        dst = os.path.join(root, kind + '-mp3')
        transcode(os.path.join(work, kind), dst, 'mp3', work)
        for name in os.listdir(os.path.join(work, kind)):
            with wave.open(os.path.join(work, kind, name)) as w:
                gapless(os.path.join(dst, name.replace('.wav', '.mp3')), w.getnframes())


main(sys.argv[1], sys.argv[2])
