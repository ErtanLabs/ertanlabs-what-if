"""Compare a PCM narration take with the first audio track of its rendered film.

Requires NumPy, FFmpeg and ffprobe. Each third needs a distinct audible excerpt.
Positive lag means the film audio is late. This checks audio timing only.
Inspect the actual picture and waveform together to confirm each visual contact.
"""

import argparse
from fractions import Fraction
import json
from pathlib import Path
import subprocess
import wave

import numpy as np

from cues import RATES


HZ = 12000  # Exactly divisible by every supported frame rate.
SEARCH = HZ // 2
WINDOW = HZ
REVIEW = ("Audio timing only. A person must check each visual contact against "
          "the final waveform.")


def capture(args):
    proc = subprocess.run(args, stdin=subprocess.DEVNULL, capture_output=True,
                          creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))
    if proc.returncode:
        raise ValueError(proc.stderr.decode("utf-8", "replace").strip() or "Decoder failed")
    return proc.stdout


def decode(path, origin=0.0):
    # Preserve stream offsets. Decoding raw samples alone can hide an MP4 edit delay.
    filters = f"asetpts=PTS-({origin})/TB,aresample={HZ}:async=1:first_pts=0"
    raw = capture(["ffmpeg", "-nostdin", "-v", "error", "-xerror", "-copyts",
                   "-i", str(path.resolve()), "-map", "0:a:0", "-af", filters,
                   "-ac", "1", "-f", "f32le", "pipe:1"])
    return np.frombuffer(raw, dtype="<f4")


def excerpt(signal, part):
    """Prefer active speech near the start, middle and end of the take."""
    left, right = part * len(signal) // 3, (part + 1) * len(signal) // 3
    starts = list(range(left, right - WINDOW + 1, HZ // 4))
    starts.append(right - WINDOW)
    target = [left, (left + right - WINDOW) // 2, right - WINDOW][part]
    levels = [float(signal[i:i + WINDOW].std()) for i in starts]
    floor = max(0.001, 0.3 * max(levels))
    active = [i for i, level in zip(starts, levels) if level >= floor]
    if not active:
        raise ValueError("No clear audio in this third")
    return min(active, key=lambda i: abs(i - target))


def match(take, film, start):
    """Compute zero-mean normalized cross-correlation at every candidate lag."""
    ref = take[start:start + WINDOW].astype(np.float64)
    ref -= ref.mean()
    left = start - SEARCH
    right = start + WINDOW + SEARCH
    part = film[max(0, left):right].astype(np.float64)
    part = np.pad(part, (max(0, -left), max(0, right - len(film))))
    size = 1 << (len(part) + WINDOW - 2).bit_length()
    spectrum = np.fft.rfft(part, size) * np.fft.rfft(ref[::-1], size)
    dots = np.fft.irfft(spectrum, size)[WINDOW - 1:len(part)]

    def sums(x):
        accum = np.r_[0.0, np.cumsum(x)]
        return accum[WINDOW:] - accum[:-WINDOW]

    energy = sums(part * part) - sums(part) ** 2 / WINDOW
    denom = np.sqrt(np.maximum(0.0, energy) * np.sum(ref * ref))
    scores = np.divide(dots, denom, out=np.zeros_like(dots), where=energy >= WINDOW * 1e-6)
    peak = int(scores.argmax())
    # Competing alignments outside the same 2 ms peak make the result unreliable.
    other = scores[np.abs(np.arange(len(scores)) - peak) > HZ // 500].max()
    if scores[peak] < 0.75 or scores[peak] - other < 0.07:
        raise ValueError("Weak or ambiguous match")
    return peak - SEARCH, float(scores[peak])


def measure(take, film, fps):
    if fps not in RATES:
        raise ValueError("Unsupported frame rate")
    if min(len(take), len(film)) < 3 * HZ:
        raise ValueError("Need at least three seconds of audio in both files")
    if not np.isfinite(take).all() or not np.isfinite(film).all():
        raise ValueError("Invalid audio samples")
    if len(take) - len(film) > HZ // fps:
        raise ValueError("Film audio is shorter than the take by more than one frame")
    results = []
    for part, label in enumerate(("start", "middle", "end")):
        try:
            start = excerpt(take, part)
            lag, score = match(take, film, start)
        except ValueError as exc:
            raise ValueError(f"{label} - {exc}") from exc
        results.append((label, start / HZ, lag, score))
    return results


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("take", type=Path)
    parser.add_argument("film", type=Path)
    parser.add_argument("--fps", type=int, required=True, choices=RATES)
    args = parser.parse_args()
    print(REVIEW)
    try:
        with wave.open(str(args.take), "rb") as wav:
            if wav.getcomptype() != "NONE":
                raise ValueError("Use an uncompressed PCM WAV")
        data = capture(["ffprobe", "-v", "error", "-select_streams", "v:0",
                        "-show_entries", "stream=start_time,avg_frame_rate",
                        "-of", "json", str(args.film.resolve())])
        video = json.loads(data)["streams"]
        if not video or Fraction(video[0]["avg_frame_rate"]) != args.fps:
            raise ValueError("Missing video or frame rate differs from --fps")
        origin = float(video[0]["start_time"])
        results = measure(decode(args.take), decode(args.film, origin), args.fps)
    except (OSError, EOFError, ValueError, wave.Error, KeyError, ZeroDivisionError) as exc:
        parser.error(f"Cannot verify audio timing - {exc}")
    passed = True
    for label, when, lag, score in results:
        passed &= abs(lag) * args.fps <= HZ
        print(f"{label:6} at {when:.3f} s   {1000 * lag / HZ:+.3f} ms   "
              f"{lag * args.fps / HZ:+.3f} frames   correlation {score:.3f}")
    print("PASS within one frame" if passed else "FAIL audio offset exceeds one frame")
    return 0 if passed else 1


if __name__ == "__main__":
    raise SystemExit(main())
