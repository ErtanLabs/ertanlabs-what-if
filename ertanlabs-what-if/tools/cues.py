"""Turn supplied word onsets into zero-based action frames.

Use the exact narration take used in the edit. Input times are seconds from
the start of that take, including any leading silence. The program cannot
determine whether a timestamp is authentic from the number alone.
"""

import argparse
import json
import math
import unicodedata
from decimal import Decimal, InvalidOperation
from fractions import Fraction
from pathlib import Path


RATES = (24, 25, 30, 50, 60)
REVIEW = ("Before release, listen to the final take and inspect each contact "
          "frame against its waveform. The offset measures frame rounding only.")


def key(word, lang):
    if not isinstance(word, str):
        raise ValueError("Expected a word as text")
    word = unicodedata.normalize("NFC", word.strip()).replace("’", "'")
    while word and unicodedata.category(word[0]).startswith("P"):
        word = word[1:]
    while word and unicodedata.category(word[-1]).startswith("P"):
        word = word[:-1]
    if not any(c.isalnum() for c in word) or any(c.isspace() for c in word):
        raise ValueError(f"Expected one spoken word, got {word!r}")
    if lang == "tr":
        word = word.translate(str.maketrans("Iİ", "ıi"))
    return word.casefold()


def seconds(value, field):
    if isinstance(value, bool) or not isinstance(value, (int, float, Decimal)):
        raise ValueError(f"{field} needs a numeric timestamp in seconds")
    number = Decimal(str(value))
    if not number.is_finite() or number < 0 or not math.isfinite(float(number)):
        raise ValueError(f"Invalid {field}. Use finite nonnegative seconds")
    if number and float(number) == 0:
        raise ValueError(f"Insufficient timestamp precision for {field}")
    return Fraction(number)


def entries(data, kind):
    if not isinstance(data, list) or not data:
        raise ValueError(f"Expected a nonempty list of {kind}")
    for i, item in enumerate(data):
        if not isinstance(item, dict):
            raise ValueError(f"Invalid entry at {kind}[{i}]")
        yield i, item


def timeline(words, cues, fps, lang="auto", duration=None):
    """Match exact normalized tokens. Ties go to the later frame."""
    if type(fps) is not int or fps not in RATES:
        raise ValueError(f"Choose an integer frame rate from {RATES}")
    if lang not in ("auto", "tr"):
        raise ValueError("Choose auto or tr for language")
    limit = seconds(duration, "duration") if duration is not None else None
    by_word = {}
    previous = 0
    for i, w in entries(words, "words"):
        if w.get("estimated"):
            raise ValueError(f"Replace estimated timestamps at words[{i}]")
        start = seconds(w.get("start"), f"words[{i}].start")
        end = seconds(w.get("end"), f"words[{i}].end")
        if start < previous or float(end) <= float(start):
            raise ValueError(f"Check duration, order or overlap at words[{i}]")
        if limit is not None and end > limit:
            raise ValueError(f"words[{i}] extends beyond the recording")
        token = key(w.get("word"), lang)
        by_word.setdefault(token, []).append((start, end))
        previous = end

    seen, actions = set(), []
    for i, cue in entries(cues, "cues"):
        if set(cue) - {"id", "word", "occurrence"}:
            raise ValueError(f"Unexpected field at cues[{i}]")
        cid = cue.get("id")
        if not isinstance(cid, str) or not cid.strip() or cid.strip() in seen:
            raise ValueError(f"Missing or duplicate id at cues[{i}]")
        cid = cid.strip()
        seen.add(cid)
        matches = by_word.get(key(cue.get("word"), lang), [])
        if not matches:
            raise ValueError(f"{cid} has no matching word. Check spelling and language")
        if len(matches) > 1 and "occurrence" not in cue:
            raise ValueError(f"{cid} matches {len(matches)} words. Set occurrence explicitly")
        n = cue.get("occurrence", 1)
        if type(n) is not int or not 1 <= n <= len(matches):
            raise ValueError(f"Set occurrence between 1 and {len(matches)} for {cid}")
        start, end = matches[n - 1]
        frame = math.floor(start * fps + Fraction(1, 2))
        if limit is not None and frame >= limit * fps:
            raise ValueError(f"{cid} rounds beyond the last frame. Check the edit tail")
        delta = Fraction(frame, fps) - start
        actions.append(dict(id=cid, word=cue["word"].strip(), occurrence=n,
                            start=float(start), end=float(end), frame=frame,
                            offset_ms=round(float(delta * 1000), 6)))

    return dict(fps=fps, manual_review_required=True, review_note=REVIEW,
                cues=sorted(actions, key=lambda action: action["start"]))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("words", type=Path, help="JSON list of word, start and end")
    parser.add_argument("cues", type=Path, help="JSON list of id, word and optional occurrence")
    parser.add_argument("--fps", type=int, choices=RATES, required=True)
    parser.add_argument("--lang", choices=("auto", "tr"), default="auto",
                        help="Choose tr for Turkish dotted and dotless I")
    parser.add_argument("--duration", help="Actual narration duration in seconds")
    parser.add_argument("--out", type=Path, required=True)
    args = parser.parse_args()
    try:
        if args.out.exists() and any(args.out.samefile(p) for p in (args.words, args.cues)):
            raise ValueError("Choose an output separate from both inputs")
        data = [json.loads(p.read_text(encoding="utf-8-sig"), parse_float=Decimal)
                for p in (args.words, args.cues)]
        duration = Decimal(args.duration) if args.duration is not None else None
        result = timeline(*data, args.fps, args.lang, duration)
        text = json.dumps(result, ensure_ascii=False, allow_nan=False, indent=2)
        args.out.write_text(text + "\n", encoding="utf-8")
        print(REVIEW)
    except (ValueError, InvalidOperation, OSError) as error:
        parser.error(str(error))


if __name__ == "__main__":
    main()
