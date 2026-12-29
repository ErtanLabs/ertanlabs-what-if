"""Synthetic signals only. The end-to-end tests create temporary clips locally."""

from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest
import wave

import numpy as np

TOOLS = Path(__file__).resolve().parents[1] / "tools"
sys.path.insert(0, str(TOOLS))
from check_audio import HZ, measure


class TimingTests(unittest.TestCase):
    def setUp(self):
        self.signal = np.random.default_rng(7).normal(0, 0.1, HZ * 6)

    def test_gain_and_both_delay_signs(self):
        for fps in (24, 25, 30, 50, 60):
            for delay in (HZ // fps, -HZ // fps):
                film = np.roll(self.signal * 0.4, delay)
                rows = measure(self.signal, film, fps)
                self.assertEqual([r[2] for r in rows], [delay] * 3)

    def test_edit_in_middle(self):
        film = self.signal.copy()
        film[2 * HZ:4 * HZ] = np.roll(film[2 * HZ:4 * HZ], 1000)
        rows = measure(self.signal, film, 30)
        self.assertEqual([r[2] for r in rows], [0, 1000, 0])

    def test_reject_inconclusive_audio(self):
        tone = 0.25 * np.sin(2 * np.pi * 440 * np.arange(6 * HZ) / HZ)
        empty = np.zeros_like(self.signal)
        gap = self.signal.copy()
        gap[2 * HZ:4 * HZ] = 0
        short = self.signal[:2 * HZ]
        for take, film in [(tone, tone), (short, short), (gap, gap), (empty, empty),
                           (self.signal, empty), (self.signal, self.signal[::-1]),
                           (self.signal, self.signal[:-HZ])]:
            with self.assertRaises(ValueError):
                measure(take, film, 30)


@unittest.skipUnless(shutil.which("ffmpeg") and shutil.which("ffprobe"),
                     "FFmpeg and ffprobe required for integration tests")
class ContainerTests(unittest.TestCase):
    def test_aac_with_and_without_container_delay(self):
        flags = getattr(subprocess, "CREATE_NO_WINDOW", 0)
        with tempfile.TemporaryDirectory() as td:
            wav = Path(td) / "test take.wav"
            samples = np.random.default_rng(42).normal(0, 2000, 48000 * 4)
            with wave.open(str(wav), "wb") as out:
                out.setparams((1, 2, 48000, 0, "NONE", ""))
                out.writeframes(samples.astype("<i2").tobytes())
            for offset, expected in ((0, 0), (0.12, 1)):
                mp4 = Path(td) / f"test {offset}.mp4"
                subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-n", "-f", "lavfi",
                                "-i", "color=s=64x64:r=30:d=4.2", "-itsoffset", str(offset),
                                "-i", str(wav), "-c:v", "mpeg4", "-c:a", "aac", "-b:a",
                                "192k", str(mp4)], creationflags=flags, check=True)
                command = [sys.executable, "-B", str(TOOLS / "check_audio.py"),
                           str(wav), str(mp4), "--fps", "30"]
                result = subprocess.run(command, creationflags=flags, capture_output=True,
                                        text=True)
                self.assertEqual(result.returncode, expected, result.stdout + result.stderr)
                self.assertIn("visual contact", result.stdout)
                self.assertEqual(result.stdout.count("correlation"), 3)
                wrong_fps = subprocess.run(command[:-1] + ["25"], creationflags=flags,
                                           capture_output=True, text=True)
                self.assertEqual(wrong_fps.returncode, 2)
                self.assertIn("frame rate differs", wrong_fps.stderr)


if __name__ == "__main__":
    unittest.main()
