# A layered stage

The renderer reads JSON data and local artwork. It does not execute scene scripts. Use a separate production directory for the WAV, reviewed word list, cue list, scene and original art. Relative asset paths resolve inside the scene directory.

## Canvas and motion

A scene has a layouts object. The keys wide and vertical each specify a background color and an ordered layers array. Supply only the layouts you have composed. Missing layouts stop the render. All lengths use 1,000 units on the short side. The other side is approximately 1,777.78 units. Coordinates start at the top left. X moves right, Y moves down. Position refers to the center of each layer.

A layer needs a unique id, kind, x, y, w and h. Later layers paint over earlier ones. The optional in and out fields bound a visible interval, including the first frame and excluding the last. Reuse a file with a new layer ID for a separate shot.

| Kind | Appearance |
|---|---|
| image | Use file for a local transparent image. Match its native proportions in w and h. |
| box | Use fill and an optional corner radius. |
| oval | Use fill. Equal dimensions create a circle. |
| label | Use text, ink and optionally a local font file with the needed glyphs. |
| sign | A small ErtanLabs set piece. Choose fill and ink to match a signboard. Omit it with --no-brand. |

A keys list changes x, y, angle in clockwise degrees, scale and opacity. Values carry forward. The renderer uses a smooth transition between successive keys. The at field accepts a frame index, a cue ID or an object containing cue and a signed integer frame offset. Leave at least one key at the resting position before a contact. Recheck offsets and frame-number keys if you change the frame rate. Cues are matched to the selected rate on each run.

## Small data example

This diagram shows how one indicator can move at a word. Use an original composition for your film. The release cue must leave room for the earlier frame and the end of the motion.

```json
{
  "layouts": {
    "wide": {
      "background": "#0b1820",
      "layers": [
        {"id":"indicator","kind":"oval","x":920,"y":340,"w":48,"h":48,
         "keys":[{"at":{"cue":"release","offset":-1},"y":340},{"at":"release","y":352}]},
        {"id":"bench","kind":"sign","x":1260,"y":810,"w":180,"h":46}
      ]
    },
    "vertical": {
      "background": "#0b1820",
      "layers": [
        {"id":"indicator","kind":"oval","x":500,"y":630,"w":70,"h":70,
         "keys":[{"at":{"cue":"release","offset":-1},"y":630},{"at":"release","y":648}]}
      ]
    }
  }
}
```

Move a complete character with its layers consistently. Make the eyes, hands and props respond to the intent of the action. For a camera push, use coordinated scale and position changes with less travel in distant layers. Do not stretch a single flat picture to imitate a full performance.

## Export

```sh
python tools/render.py ../work/scene.json --audio ../work/take.wav --words ../work/words.json --cues ../work/cues.json --aspect wide --quality preview --fps 30 --out ../work/preview.mp4
python tools/render.py ../work/scene.json --audio ../work/take.wav --words ../work/words.json --cues ../work/cues.json --aspect wide --quality 4k --fps 30 --out ../work/film.mp4
```

| Quality | Wide | Vertical | Video target and cap |
|---|---|---|---|
| preview | 1280 × 720 | 720 × 1280 | 3 and 4 Mbps |
| hd | 1920 × 1080 | 1080 × 1920 | 6 and 8 Mbps |
| 4k | 3840 × 2160 | 2160 × 3840 | 10 and 12 Mbps |

Choose --aspect wide or --aspect vertical. Use --fps 24, 25, 30, 50 or 60. Compose at the chosen rate before generating the preview. The 4K encoder uses a 24 Mb VBV buffer. Audio is encoded separately as AAC at 256 kbps. A short or simple test will often use less than the video target.

Every marked word must have estimated set to false. HD and 4K also require the reviewed WAV fingerprint in the first word entry. The WAV length sets the film duration, rounded up to the next full video frame. Add any planned tail to the audio before marking it. Keep the resulting timing report private. Confirm resolution and frame count with FFprobe and check the encoded picture at full size.
