"""Run with python -B -m unittest discover -s tests from the package folder."""

import json
import sys
import unittest
from decimal import Decimal
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "tools"))
import cues


def word(token, start, end):
    return {"word": token, "start": start, "end": end}


class CueTests(unittest.TestCase):
    def setUp(self):
        self.words = [word(" Tap,", 0.1, 0.3), word("tap!", 1.15, 1.5)]
        self.action = {"id": "hit", "word": "tap", "occurrence": 2}

    def test_repeat_and_silence(self):
        result = cues.timeline(self.words, [self.action], 30)
        self.assertTrue(result["manual_review_required"])
        self.assertEqual(result["cues"][0]["frame"], 35)
        self.assertAlmostEqual(result["cues"][0]["offset_ms"], 16.666667)

    def test_punctuation_and_turkish(self):
        words = [word("“IŞIK”", 0, 0.45), word("İZ.", 0.6, 0.9)]
        actions = [dict(id="b", word="iz"), dict(id="a", word="ışık")]
        output = cues.timeline(words, actions, 50, lang="tr")
        self.assertEqual([item["frame"] for item in output["cues"]], [0, 30])
        with self.assertRaises(ValueError):
            cues.timeline(words, [dict(id="c", word="ız")], 50, lang="tr")
        self.assertEqual(cues.key("don’t", "auto"), cues.key("DON'T!", "auto"))

    def test_no_guessing(self):
        for cue in [dict(id="x", word="tap"), dict(id="x", word="tip"),
                    dict(id="x", word="..."), dict(id="", word="tap", occurrence=1),
                    *[dict(self.action, occurrence=n) for n in (0, True, 1.1, 3)]]:
            with self.subTest(cue=cue), self.assertRaises(ValueError):
                cues.timeline(self.words, [cue], 30)
        with self.assertRaises(ValueError):
            cues.timeline(self.words, [self.action, self.action], 30)

    def test_bad_times_and_bounds(self):
        for patch_data in [dict(start=v) for v in
                           (-1, "0.4", None, True, float("nan"), float("inf"), 0.29, 1.5)]:
            with self.subTest(patch_data), self.assertRaises(ValueError):
                cues.timeline([self.words[0], dict(self.words[1], **patch_data)], [self.action], 30)
        with self.assertRaises(ValueError):
            cues.timeline(self.words, [self.action], 30, duration=1.4)
        with self.assertRaises(ValueError):
            cues.timeline([dict(self.words[0], estimated=True)], [self.action], 30)
        with self.assertRaises(ValueError):
            cues.timeline(self.words, [self.action], 29.97)

    def test_frame_rounding(self):
        for rate in cues.RATES:
            output = cues.timeline(self.words, [self.action], rate)
            self.assertLessEqual(abs(output["cues"][0]["offset_ms"]), 500 / rate + 1e-6)
        for t, frame in [("0.049999999", 1), ("0.05", 2), ("0.050000001", 2)]:
            data = cues.timeline([word("x", Decimal(t), 1)], [dict(id="a", word="x")], 30)
            self.assertEqual(data["cues"][0]["frame"], frame)

    def test_cli(self):
        args = ["cues.py", "words.json", "cues.json", "--fps", "30", "--out", "out.json"]
        inputs = [json.dumps(self.words), json.dumps([self.action])]
        with patch.object(sys, "argv", args), patch.object(Path, "read_text", side_effect=inputs), \
                patch.object(Path, "write_text") as write, patch("builtins.print"):
            cues.main()
        self.assertEqual(json.loads(write.call_args.args[0])["cues"][0]["frame"], 35)


if __name__ == "__main__":
    unittest.main()
