"""Makes the app's sounds from nothing, so they're ours. Run: python3 scripts/sounds.py

They share one idea: a knock on wood, then notes going up. The same thing the logo does, broken then fixed.
"""
import wave
from pathlib import Path

import numpy as np

RATE = 44100
OUT = Path(__file__).parent.parent / "assets" / "sounds"
NOTE = {"E4": 329.63, "G4": 392.0, "B4": 493.88, "D5": 587.33, "E5": 659.26, "G5": 783.99, "B5": 987.77, "D6": 1174.66, "E6": 1318.51}
rng = np.random.default_rng(7)


def bar(freq, long=0.5, soft=1.0):
    """A wooden bar hit with a mallet: the note, and two higher ones that die quickly."""
    t = np.arange(int(long * RATE)) / RATE
    tone = np.sin(2 * np.pi * freq * t) * np.exp(-t * 7 / soft)
    tone += 0.28 * np.sin(2 * np.pi * freq * 3.93 * t) * np.exp(-t * 26)
    tone += 0.09 * np.sin(2 * np.pi * freq * 9.2 * t) * np.exp(-t * 60)
    return tone * np.minimum(1, t / 0.002)


def knock(freq=420, long=0.11):
    """A knuckle on a table."""
    t = np.arange(int(long * RATE)) / RATE
    body = np.sin(2 * np.pi * freq * t * (1 - t * 1.4)) * np.exp(-t * 62)
    body += 0.5 * np.sin(2 * np.pi * freq * 2.6 * t) * np.exp(-t * 95)
    tap = rng.normal(0, 1, t.size) * np.exp(-t * 420) * 0.35
    return (body + tap) * np.minimum(1, t / 0.0008)


def hum(freq, long):
    """The soft tone you hear while their phone rings."""
    t = np.arange(int(long * RATE)) / RATE
    edge = np.minimum(1, np.minimum(t / 0.05, (long - t) / 0.14))
    return (np.sin(2 * np.pi * freq * t) + 0.22 * np.sin(2 * np.pi * freq * 2 * t)) * edge * (0.9 + 0.1 * np.sin(2 * np.pi * 5 * t))


def save(name, long, parts, peak):
    """Each part is (when it starts, how loud, the sound)."""
    out = np.zeros(int(long * RATE))
    for at, loud, sound in parts:
        i = int(at * RATE)
        part = sound[: out.size - i]
        out[i : i + part.size] += part * loud
    out *= peak / np.abs(out).max()
    tail = int(0.012 * RATE)
    out[-tail:] *= np.linspace(1, 0, tail)
    with wave.open(str(OUT / f"{name}.wav"), "wb") as f:
        f.setnchannels(1)
        f.setsampwidth(2)
        f.setframerate(RATE)
        f.writeframes((out * 32767).astype("<i2").tobytes())


n = NOTE
OUT.mkdir(exist_ok=True)
# On the phone's own screen: knock knock, then up. Android wants only a-z, 0-9 and _ in this name.
save("unifix_notify", 1.15, [(0, 0.9, knock()), (0.13, 1, knock(470)), (0.3, 0.75, bar(n["E5"], 0.6)), (0.43, 0.95, bar(n["B5"], 0.7, 1.3))], 0.85)
# Inside the app: one knock and one note, short enough to hear seven times in a row.
save("offer", 0.55, [(0, 0.6, knock(520, 0.07)), (0.05, 0.8, bar(n["D6"], 0.5)), (0.05, 0.3, bar(n["G5"], 0.5))], 0.55)
save("good", 0.4, [(0, 0.6, bar(n["G5"], 0.3)), (0.07, 0.7, bar(n["D6"], 0.33))], 0.3)
save("wrong", 0.36, [(0, 1, knock(230, 0.14)), (0.12, 1, knock(190, 0.18))], 0.5)
# Someone's calling you. It goes round until you answer.
riff = [(0, "E5"), (0.16, "B5"), (0.32, "G5"), (0.48, "D6"), (0.8, "E5"), (0.96, "B5"), (1.12, "E6")]
save("ring", 2.8, [(0, 0.5, knock()), (0.8, 0.5, knock(470))] + [(at, 0.9, bar(n[k], 0.9, 1.5)) for at, k in riff], 0.9)
# You're calling them: first it's being put through, then their phone rings.
save("calling", 1.3, [(0, 1, hum(n["D5"], 0.13)), (0.2, 0.6, hum(n["D5"], 0.1))], 0.16)
save("ringing", 3.0, [(0, 0.8, hum(n["G4"], 0.5)), (0.56, 0.8, hum(n["B4"], 0.7))], 0.3)
save("answered", 0.5, [(0, 0.7, bar(n["G4"], 0.3)), (0.1, 0.9, bar(n["D5"], 0.38))], 0.45)
save("ended", 0.85, [(0, 0.9, bar(n["D5"], 0.4)), (0.15, 0.85, bar(n["B4"], 0.4)), (0.3, 0.9, bar(n["E4"], 0.55, 1.3))], 0.5)
# Someone wrote back. Softer than the rest, because it comes often.
save("said", 0.3, [(0, 0.5, knock(610, 0.05)), (0.03, 0.55, bar(n["B5"], 0.25, 0.8))], 0.26)
