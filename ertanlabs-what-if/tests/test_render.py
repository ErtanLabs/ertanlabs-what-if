"""Test the renderer with small generated fixtures in a disposable directory."""
import hashlib
import json
import shutil
import subprocess
import sys
import tempfile
import unittest
import wave
from pathlib import Path
from types import SimpleNamespace

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "tools"))
import render


class RenderTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        base = Path(temp.name)
        self.a = SimpleNamespace(scene=base/"scene.json", audio=base/"take.wav",
            words=base/"words.json", cues=base/"cues.json", out=base/"movie.mp4",
            aspect="wide", quality="hd", fps=30, lang="auto", no_brand=False)
        a = self.a
        with wave.open(str(a.audio), "wb") as wav:
            wav.setnchannels(1)
            wav.setsampwidth(2)
            wav.setframerate(48000)
            wav.writeframes(bytes(2*12000))
        a.words.write_text(json.dumps([dict(word="click", start=0.10, end=0.19,
            estimated=False, audio_sha256=hashlib.sha256(a.audio.read_bytes()).hexdigest())]))
        a.cues.write_text(json.dumps([dict(word="click", id="pin")]))
        self.tile = dict(kind="box", id="test", x=100, y=100, w=30, h=30,
                         keys=[{"at":{"cue":"pin","offset":-1},"x":100},{"at":"pin","x":400}])
        panel = dict(layers=[self.tile, dict(id="mark",kind="sign",x=500,y=500,w=240,h=50)])
        a.scene.write_text(json.dumps(dict(layouts=dict(wide=panel,vertical=panel))))

    def test_pose_changes_on_contact(self):
        r = render.prepare(dict(layers=[self.tile]), {"pin":3}, 8, 1, self.a.scene.parent)
        self.assertEqual(render.at(r[0][3],2)["x"],100)
        self.assertEqual(render.at(r[0][3],3)["x"],400)

    def test_refuse_unknown_layout_or_changed_audio(self):
        self.a.aspect="square"
        with self.assertRaisesRegex(ValueError,"layout"):
            render.run(self.a)
        self.a.aspect="wide"
        with self.a.audio.open("ab") as f:
            f.write(b"X")
        with self.assertRaisesRegex(ValueError,"recording changed"):
            render.run(self.a)

    def test_reject_unreviewed_input(self):
        self.a.words.write_text('[{"word":"test","estimated":true}]')
        with self.assertRaisesRegex(ValueError,"confirm"):
            render.run(self.a)

    def test_profiles(self):
        for preset,dim in [("preview",(1280,720)),("hd",(1920,1080)),("4k",(3840,2160))]:
            self.assertEqual(render.dimensions(preset,"wide"),dim)
            self.assertEqual(render.dimensions(preset,"vertical"),dim[::-1])
        cmd=render.command("film.mp4","take.wav",30,(3840,2160),"4k")
        for k,v in [("-b:v","10M"),("-maxrate:v","12M"),("-bufsize:v","24M")]:
            self.assertEqual(cmd[cmd.index(k)+1],v)

    @unittest.skipUnless(shutil.which("ffmpeg") and shutil.which("ffprobe"), "Requires FFmpeg")
    def test_video_headers(self):
        a=self.a
        for aspect,preset in [("wide","4k"), ("vertical","hd"), ("vertical","4k"), ("wide","preview")]:
            a.aspect, a.quality=aspect,preset
            a.out=a.scene.with_name(aspect+preset+".mp4")
            render.run(a)
            meta=json.loads(subprocess.check_output(["ffprobe","-v","error","-show_streams",
                                                      "-of","json",str(a.out)]))
            video,audio=meta["streams"]
            self.assertEqual((video["width"],video["height"]), render.dimensions(preset,aspect))
            self.assertEqual(video["avg_frame_rate"], "30/1")
            self.assertEqual(int(video["nb_frames"]),8)
            self.assertEqual(audio["codec_name"],"aac")
            self.assertAlmostEqual(float(audio["duration"]),.25,delta=1/30)

if __name__=="__main__":
    unittest.main()
