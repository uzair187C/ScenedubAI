"""Turn chosen takes from speak_lines.py into the site's mp3 files and measure them for web/sound.js.

Usage: python place_lines.py TAKES_DIR WEB_DIR en-0-1 en-1-0 ...   (language-line-take)
Needs ffmpeg with rubberband, numpy and soundfile. Lines not named keep their current recording.
"""
import json
import re
import subprocess
import sys
import tempfile

import numpy as np
import soundfile as sf

from lines import SLOT, WHO

RATE, FPS, BANDS = 32000, 20, 22
EDGES = np.geomspace(90, 8000, BANDS + 1)


def trim(x):
    loud = np.where(np.abs(x) > max(0.006, 0.02 * np.abs(x).max()))[0]
    return x[max(0, loud[0] - 400): loud[-1] + 1600]


def pitch(x):
    """Pitch in Hz every 50 ms, 0 where there is none."""
    n, step, low, high = 1600, RATE // FPS, RATE // 460, RATE // 62
    out = []
    for i in range(0, len(x), step):
        w = x[i:i + n]
        if len(w) < n or np.sqrt((w * w).mean()) < 0.02:
            out.append(0)
            continue
        a = np.fft.irfft(np.abs(np.fft.rfft((w - w.mean()) * np.hanning(n), 2 * n)) ** 2)[:n]
        j = low + a[low:high].argmax()
        out.append(RATE / j if a[j] > 0.4 * a[0] else 0)
    return np.array(out)


def bands(x):
    n, step = 1024, RATE // FPS
    x = np.pad(x, (n // 2, n))
    freq = np.fft.rfftfreq(n, 1 / RATE)
    rows = []
    for i in range(0, len(x) - n - n // 2, step):
        power = np.abs(np.fft.rfft(x[i:i + n] * np.hanning(n))) ** 2
        row = []
        for a, b in zip(EDGES, EDGES[1:]):
            inside = (freq >= a) & (freq < b)
            row.append(power[inside].mean() if inside.any() else power[np.argmin(abs(freq - a))])
        rows.append(row)
    level = 10 * np.log10(np.array(rows) + 1e-9)
    return np.clip((level + 8) / 42 * 99, 0, 99).astype(int)


if __name__ == "__main__":
    takes, web, names = sys.argv[1], sys.argv[2], sys.argv[3:]
    source = open(f"{web}/sound.js").read()
    head, body = source.split("window.SOUND = ")
    data = json.loads(body.rstrip().rstrip(";"))
    for name in names:
        lang, i, _ = re.fullmatch(r"(\w+)-(\d)-(\w+)", name).groups()
        i = int(i)
        x, rate = sf.read(f"{takes}/{name}.wav", dtype="float32")
        x = trim(x)
        tempo = max(1.0, len(x) / rate / SLOT[i][1])
        with tempfile.TemporaryDirectory() as tmp:
            sf.write(f"{tmp}/a.wav", x, rate)
            chain = f"rubberband=tempo={tempo:.3f},highpass=f=60,loudnorm=I=-16:TP=-1.5:LRA=7,aresample={RATE},afade=t=in:d=0.01"
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f"{tmp}/a.wav", "-af", chain, "-ac", "1", f"{tmp}/b.wav"], check=True)
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f"{tmp}/b.wav", "-c:a", "libmp3lame", "-b:a", "80k", f"{web}/audio/{lang}-{i}.mp3"], check=True)
            x, _ = sf.read(f"{tmp}/b.wav", dtype="float32")
        p = pitch(x)
        middle = float(np.median(p[p > 0]))
        step = RATE // FPS
        data["voice"][lang][i] = {
            "who": WHO[i], "at": SLOT[i][0], "dur": round(len(x) / RATE, 2), "hz": round(middle),
            "env": [int(min(99, np.sqrt((x[k:k + step] ** 2).mean()) / 0.32 * 99)) for k in range(0, len(x), step)],
            "pitch": [int(v) if middle * 0.55 < v < middle * 1.8 else 0 for v in p],
            "b": bands(x).ravel().tolist(),
        }
        print(name, data["voice"][lang][i]["dur"], "s", round(middle), "Hz", "tempo", round(tempo, 2))
    open(f"{web}/sound.js", "w").write(head + "window.SOUND = " + json.dumps(data, separators=(",", ":")) + ";\n")
