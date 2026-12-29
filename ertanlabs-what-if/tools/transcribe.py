"""Propose word timings from local audio or validate a reviewed copy.

Copy proposed.json to checked.json. Listen to the recording, compare each
word with the waveform, correct the text and times, and change estimated to
false for each checked entry. Check occurrence numbers after text edits.
Run with --finalize on checked.json to create a separate words.json.
"""

import argparse
from collections import Counter
import json
import os
from pathlib import Path
import subprocess

import numpy as np

from cues import entries, key, seconds


def propose(segments, lang):
    rows, counts = [], Counter()
    for segment in segments:
        if not segment.words and getattr(segment, "text", "").strip():
            raise ValueError("A nonempty segment has no word timings")
        for item in segment.words or ():
            word = item.word.strip()
            if not any(c.isalnum() for c in word):
                continue
            token = key(word, lang)
            counts[token] += 1
            rows.append(dict(word=word, start=item.start, end=item.end,
                             occurrence=counts[token], estimated=True))
    if not rows:
        raise ValueError("No spoken words found")
    return rows


def finalize(data, lang):
    rows, counts = [], Counter()
    previous = 0
    for i, item in entries(data, "words"):
        if item.get("estimated") is not False:
            raise ValueError(f"Review words[{i}] against the recording first")
        token = key(item.get("word"), lang)
        counts[token] += 1
        if type(item.get("occurrence")) is not int or item["occurrence"] != counts[token]:
            raise ValueError(f"Check words[{i}] for {token!r}. Expected occurrence {counts[token]}")
        start = seconds(item.get("start"), f"words[{i}].start")
        end = seconds(item.get("end"), f"words[{i}].end")
        if start < previous or end <= start:
            raise ValueError(f"Check duration, order or overlap at words[{i}]")
        previous = end
        row = dict(word=item["word"].strip(), start=item["start"], end=item["end"],
                   occurrence=item["occurrence"], estimated=False)
        if i == 0 and "audio_sha256" in item:
            row["audio_sha256"] = item["audio_sha256"]
        rows.append(row)
    return rows


def decode_audio(audio):
    """Preserve leading silence and pass samples directly to Whisper, bypassing PyAV."""
    command = [
        "ffmpeg", "-nostdin", "-v", "error", "-xerror",
        "-protocol_whitelist", "file", "-i", str(audio.resolve()),
        "-map", "0:a:0", "-ac", "1", "-ar", "16000",
        "-c:a", "pcm_s16le", "-f", "s16le", "pipe:1",
    ]
    result = subprocess.run(command, capture_output=True)
    if result.returncode:
        reason = result.stderr.decode("utf-8", errors="replace").strip()
        raise ValueError(f"FFmpeg could not decode the recording: {reason}")
    if not result.stdout or len(result.stdout) % 2:
        raise ValueError("FFmpeg returned empty or incomplete audio samples")
    # Match Whisper's signed 16-bit PCM normalization and mono downmix.
    samples = np.frombuffer(result.stdout, dtype="<i2").astype(np.float32)
    samples /= 32768.0
    return samples


def recognize(audio, folder, lang):
    if not folder.is_dir() or not all((folder / f).is_file() for f in
                                      ("model.bin", "config.json", "tokenizer.json")):
        raise ValueError("Use a local model directory containing model.bin, config.json and tokenizer.json")
    os.environ["HF_HUB_OFFLINE"] = "1"
    try:
        from faster_whisper import WhisperModel
    except ImportError as error:
        raise ValueError("Recognition requires the optional faster-whisper package") from error
    samples = decode_audio(audio)
    model = WhisperModel(str(folder.resolve()), device="cpu", compute_type="int8",
                         local_files_only=True)
    segments, _ = model.transcribe(samples, language=None if lang == "auto" else lang,
                                   word_timestamps=True, vad_filter=False)
    return propose(segments, lang)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path, help="Local audio or a reviewed JSON copy")
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--model-dir", type=Path, help="Existing local model directory")
    mode.add_argument("--finalize", action="store_true", help="Validate a reviewed JSON copy")
    parser.add_argument("--lang", default="auto", help="Language code. Use tr for Turkish in both steps")
    parser.add_argument("--out", required=True, type=Path, help="New JSON file")
    args = parser.parse_args()
    try:
        for path in (args.source, args.model_dir, args.out):
            if path and path.as_posix().startswith("//"):
                raise ValueError("Only local paths are supported")
        if not args.source.is_file():
            raise ValueError("Choose a local input file")
        if args.out.exists():
            raise ValueError("Choose a new output file to preserve existing work")
        lang = args.lang.lower()
        if args.finalize:
            data = json.loads(args.source.read_text(encoding="utf-8-sig"))
            rows = finalize(data, lang)
        else:
            rows = recognize(args.source, args.model_dir, lang)
        result = json.dumps(rows, ensure_ascii=False, allow_nan=False, indent=2)
        with args.out.open("x", encoding="utf-8") as output:
            output.write(result + "\n")
        print("Reviewed entries validated." if args.finalize else
              "Estimates only. Review a copy against the recording before finalizing.")
    except (OSError, ValueError, RuntimeError) as error:
        parser.error(str(error))


if __name__ == "__main__":
    main()
