"""Local synthetic tests. No model, external services or recorded voices needed."""

import os
from pathlib import Path
import shutil
import sys
import tempfile
from types import SimpleNamespace
import unittest
from unittest.mock import Mock, patch
import wave

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "tools"))
from cues import timeline
from transcribe import decode_audio, finalize, propose, recognize


class LocalTimingTests(unittest.TestCase):
    def setUp(self):
        self.segments = [
            SimpleNamespace(words=[SimpleNamespace(word=" IŞIK,", start=0.2, end=0.5)]),
            SimpleNamespace(words=[SimpleNamespace(word="ışık!", start=1.2, end=1.5)]),
        ]
        self.draft = propose(self.segments, "tr")
        self.reviewed = [dict(row, estimated=False) for row in self.draft]
        self.actions = [dict(id="flash", word="ışık", occurrence=2)]

    def test_proposals_do_not_pass_as_reviewed(self):
        self.assertEqual([r["occurrence"] for r in self.draft], [1, 2])
        self.assertTrue(all(r["estimated"] is True for r in self.draft))
        with self.assertRaises(ValueError):
            timeline(self.draft, self.actions, 30, "tr")
        with self.assertRaises(ValueError):
            finalize(self.draft, "tr")
        del self.reviewed[1]["estimated"]
        with self.assertRaises(ValueError):
            finalize(self.reviewed, "tr")

    def test_corrections_and_repeat_index(self):
        self.assertNotIn("audio_sha256", finalize(self.reviewed, "tr")[0])
        self.reviewed[0]["audio_sha256"] = "ab" * 32
        self.reviewed[1]["start"] = 1.4
        words = finalize(self.reviewed, "tr")
        self.assertEqual(words[0]["audio_sha256"], "ab" * 32)
        self.assertTrue(all(row["estimated"] is False for row in words))
        self.assertEqual(words[1], dict(word="ışık!", start=1.4, end=1.5,
                                        occurrence=2, estimated=False))
        self.assertEqual(timeline(words, self.actions, 30, "tr")["cues"][0]["frame"], 42)
        self.reviewed[1]["occurrence"] = 1
        with self.assertRaisesRegex(ValueError, "occurrence 2"):
            finalize(self.reviewed, "tr")

    def test_incomplete_and_overlapping_times(self):
        with self.assertRaises(ValueError):
            propose([], "auto")
        with self.assertRaises(ValueError):
            propose([SimpleNamespace(words=None, text="Test")], "auto")
        for start in (None, 0.4, 1.5, float("nan")):
            self.reviewed[1]["start"] = start
            with self.assertRaises(ValueError):
                finalize(self.reviewed, "tr")

    @unittest.skipUnless(shutil.which("ffmpeg"), "FFmpeg required")
    def test_stereo_decodes_to_mono_16k_without_trimming(self):
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "stereo take.wav"
            stereo = np.zeros((48000, 2), dtype="<i2")
            stereo[24000:, 0] = 16384
            with wave.open(str(path), "wb") as output:
                output.setnchannels(2)
                output.setsampwidth(2)
                output.setframerate(48000)
                output.writeframes(stereo.tobytes())
            samples = decode_audio(path)
        self.assertEqual(samples.shape, (16000,))
        self.assertEqual(samples.dtype, np.float32)
        np.testing.assert_allclose(samples[:7900], 0, atol=1e-6)
        np.testing.assert_allclose(samples[8100:], 0.25, atol=1e-4)

    @patch("transcribe.subprocess.run")
    def test_bad_decode_never_reaches_model(self, run):
        for data in (b"", b"abc"):
            run.return_value = SimpleNamespace(returncode=0, stdout=data)
            with self.assertRaises(ValueError):
                decode_audio(Path("take.wav"))
        run.return_value = SimpleNamespace(returncode=1, stderr=b"Bad input")
        with self.assertRaisesRegex(ValueError, "Bad input"):
            decode_audio(Path("take.wav"))

    def test_local_model_contract_with_fakes(self):
        samples = np.zeros(32000, dtype=np.float32)
        factory = Mock()
        factory.return_value.transcribe.return_value = (iter(self.segments), None)
        module = SimpleNamespace(WhisperModel=factory)
        with patch.dict(sys.modules, {"faster_whisper": module}), patch.dict(os.environ), \
                patch.object(Path, "is_dir", return_value=True), \
                patch.object(Path, "is_file", return_value=True), \
                patch("transcribe.decode_audio", return_value=samples) as decode:
            result = recognize(Path("take.wav"), Path("model"), "tr")
            self.assertEqual(os.environ["HF_HUB_OFFLINE"], "1")
        self.assertEqual(result, self.draft)
        decode.assert_called_once_with(Path("take.wav"))
        self.assertIs(factory.return_value.transcribe.call_args.args[0], samples)
        self.assertTrue(factory.call_args.kwargs["local_files_only"])
        options = factory.return_value.transcribe.call_args.kwargs
        self.assertTrue(options["word_timestamps"])
        self.assertFalse(options["vad_filter"])
        self.assertEqual(options["language"], "tr")


if __name__ == "__main__":
    unittest.main()
